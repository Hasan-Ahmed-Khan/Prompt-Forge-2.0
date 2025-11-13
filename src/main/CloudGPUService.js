/**
 * CloudGPUService - Integration with cloud GPU providers (RunPod, Vast.ai)
 * Provides automatic fallback and cost estimation
 */

const axios = require('axios');
const EventEmitter = require('events');

class CloudGPUService extends EventEmitter {
  constructor() {
    super();
    this.providers = {
      runpod: {
        name: 'RunPod',
        enabled: false,
        apiKey: null,
        baseUrl: 'https://api.runpod.io/v2',
        endpoints: new Map(), // endpointId -> endpoint info
      },
      vastai: {
        name: 'Vast.ai',
        enabled: false,
        apiKey: null,
        baseUrl: 'https://console.vast.ai/api/v0',
        instances: new Map(), // instanceId -> instance info
      },
    };
    
    this.activeJobs = new Map(); // jobId -> job info
    this.costTracking = {
      totalSpent: 0,
      jobCosts: [],
    };
  }

  /**
   * Initialize cloud GPU service
   * @param {Object} config - Configuration object
   */
  initialize(config = {}) {
    // RunPod configuration
    if (config.runpod?.apiKey) {
      this.providers.runpod.enabled = true;
      this.providers.runpod.apiKey = config.runpod.apiKey;
      console.log('RunPod integration enabled');
    }

    // Vast.ai configuration
    if (config.vastai?.apiKey) {
      this.providers.vastai.enabled = true;
      this.providers.vastai.apiKey = config.vastai.apiKey;
      console.log('Vast.ai integration enabled');
    }

    return {
      initialized: true,
      providers: {
        runpod: this.providers.runpod.enabled,
        vastai: this.providers.vastai.enabled,
      },
    };
  }

  /**
   * Check if any cloud GPU provider is available
   */
  isAvailable() {
    return this.providers.runpod.enabled || this.providers.vastai.enabled;
  }

  /**
   * Get available providers
   */
  getAvailableProviders() {
    const available = [];
    
    if (this.providers.runpod.enabled) {
      available.push('runpod');
    }
    
    if (this.providers.vastai.enabled) {
      available.push('vastai');
    }
    
    return available;
  }

  /**
   * RunPod: Get available endpoints
   */
  async getRunPodEndpoints() {
    if (!this.providers.runpod.enabled) {
      throw new Error('RunPod is not configured');
    }

    try {
      const response = await axios.get(
        `${this.providers.runpod.baseUrl}/endpoints`,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.runpod.apiKey}`,
          },
        }
      );

      const endpoints = response.data.endpoints || [];
      
      // Cache endpoints
      endpoints.forEach(endpoint => {
        this.providers.runpod.endpoints.set(endpoint.id, endpoint);
      });

      return endpoints;
    } catch (error) {
      console.error('Failed to get RunPod endpoints:', error.message);
      throw new Error(`RunPod API error: ${error.message}`);
    }
  }

  /**
   * RunPod: Execute workflow on endpoint
   */
  async executeOnRunPod(endpointId, workflow, options = {}) {
    if (!this.providers.runpod.enabled) {
      throw new Error('RunPod is not configured');
    }

    const jobId = `runpod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      const response = await axios.post(
        `${this.providers.runpod.baseUrl}/${endpointId}/run`,
        {
          input: {
            workflow,
            options,
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.providers.runpod.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const job = {
        id: jobId,
        provider: 'runpod',
        runpodJobId: response.data.id,
        endpointId,
        status: 'running',
        startedAt: Date.now(),
        workflow,
        options,
      };

      this.activeJobs.set(jobId, job);

      this.emit('job-started', {
        jobId,
        provider: 'runpod',
        runpodJobId: response.data.id,
      });

      // Poll for results
      this.pollRunPodJob(jobId, response.data.id, endpointId);

      return {
        jobId,
        runpodJobId: response.data.id,
        status: 'running',
      };
    } catch (error) {
      console.error('Failed to execute on RunPod:', error.message);
      throw new Error(`RunPod execution error: ${error.message}`);
    }
  }

  /**
   * Poll RunPod job status
   */
  async pollRunPodJob(jobId, runpodJobId, endpointId) {
    const maxAttempts = 600; // 10 minutes with 1s interval
    let attempts = 0;

    const poll = async () => {
      if (attempts >= maxAttempts) {
        this.failJob(jobId, new Error('Job timeout'));
        return;
      }

      try {
        const response = await axios.get(
          `${this.providers.runpod.baseUrl}/${endpointId}/status/${runpodJobId}`,
          {
            headers: {
              'Authorization': `Bearer ${this.providers.runpod.apiKey}`,
            },
          }
        );

        const status = response.data.status;

        if (status === 'COMPLETED') {
          this.completeJob(jobId, response.data.output);
        } else if (status === 'FAILED') {
          this.failJob(jobId, new Error(response.data.error || 'Job failed'));
        } else {
          // Still running, poll again
          attempts++;
          setTimeout(poll, 1000);
        }
      } catch (error) {
        console.error('Failed to poll RunPod job:', error.message);
        this.failJob(jobId, error);
      }
    };

    poll();
  }

  /**
   * Vast.ai: Search for available instances
   */
  async searchVastAiInstances(requirements = {}) {
    if (!this.providers.vastai.enabled) {
      throw new Error('Vast.ai is not configured');
    }

    try {
      const params = {
        q: JSON.stringify({
          verified: { eq: true },
          external: { eq: false },
          rentable: { eq: true },
          gpu_ram: { gte: requirements.minVram || 8 },
          num_gpus: { gte: requirements.minGpus || 1 },
        }),
      };

      const response = await axios.get(
        `${this.providers.vastai.baseUrl}/bundles`,
        {
          params,
          headers: {
            'Authorization': `Bearer ${this.providers.vastai.apiKey}`,
          },
        }
      );

      const offers = response.data.offers || [];
      
      // Sort by price
      offers.sort((a, b) => a.dph_total - b.dph_total);

      return offers.slice(0, 10); // Return top 10 cheapest
    } catch (error) {
      console.error('Failed to search Vast.ai instances:', error.message);
      throw new Error(`Vast.ai API error: ${error.message}`);
    }
  }

  /**
   * Vast.ai: Rent and start instance
   */
  async rentVastAiInstance(offerId, image = 'pytorch/pytorch:latest') {
    if (!this.providers.vastai.enabled) {
      throw new Error('Vast.ai is not configured');
    }

    try {
      const response = await axios.put(
        `${this.providers.vastai.baseUrl}/asks/${offerId}`,
        {
          image,
          disk: 10,
          onstart: 'pip install diffusers transformers accelerate',
        },
        {
          headers: {
            'Authorization': `Bearer ${this.providers.vastai.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const instanceId = response.data.new_contract;

      this.providers.vastai.instances.set(instanceId, {
        id: instanceId,
        offerId,
        status: 'starting',
        startedAt: Date.now(),
      });

      return {
        instanceId,
        status: 'starting',
      };
    } catch (error) {
      console.error('Failed to rent Vast.ai instance:', error.message);
      throw new Error(`Vast.ai rental error: ${error.message}`);
    }
  }

  /**
   * Vast.ai: Execute workflow on instance
   */
  async executeOnVastAi(instanceId, workflow, options = {}) {
    if (!this.providers.vastai.enabled) {
      throw new Error('Vast.ai is not configured');
    }

    const jobId = `vastai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Note: This is a simplified implementation
    // In practice, you'd need to set up SSH connection and execute remotely
    const job = {
      id: jobId,
      provider: 'vastai',
      instanceId,
      status: 'running',
      startedAt: Date.now(),
      workflow,
      options,
    };

    this.activeJobs.set(jobId, job);

    this.emit('job-started', {
      jobId,
      provider: 'vastai',
      instanceId,
    });

    // Placeholder: In real implementation, execute via SSH
    console.warn('Vast.ai execution requires SSH setup - not fully implemented');

    return {
      jobId,
      instanceId,
      status: 'running',
    };
  }

  /**
   * Vast.ai: Stop instance
   */
  async stopVastAiInstance(instanceId) {
    if (!this.providers.vastai.enabled) {
      throw new Error('Vast.ai is not configured');
    }

    try {
      await axios.delete(
        `${this.providers.vastai.baseUrl}/instances/${instanceId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.providers.vastai.apiKey}`,
          },
        }
      );

      this.providers.vastai.instances.delete(instanceId);

      return { success: true };
    } catch (error) {
      console.error('Failed to stop Vast.ai instance:', error.message);
      throw new Error(`Vast.ai stop error: ${error.message}`);
    }
  }

  /**
   * Estimate cost for workflow execution
   */
  async estimateCost(workflow, provider = 'auto', requirements = {}) {
    if (provider === 'auto') {
      provider = this.selectBestProvider(requirements);
    }

    if (provider === 'runpod') {
      return this.estimateRunPodCost(workflow, requirements);
    } else if (provider === 'vastai') {
      return this.estimateVastAiCost(workflow, requirements);
    }

    throw new Error(`Unknown provider: ${provider}`);
  }

  /**
   * Estimate RunPod cost
   */
  async estimateRunPodCost(workflow, requirements = {}) {
    // Simplified cost estimation
    // In practice, you'd query RunPod pricing API
    const estimatedDuration = requirements.estimatedDuration || 60; // seconds
    const costPerSecond = 0.0005; // $0.0005/second for typical GPU
    
    return {
      provider: 'runpod',
      estimatedCost: estimatedDuration * costPerSecond,
      estimatedDuration,
      currency: 'USD',
    };
  }

  /**
   * Estimate Vast.ai cost
   */
  async estimateVastAiCost(workflow, requirements = {}) {
    try {
      const offers = await this.searchVastAiInstances(requirements);
      
      if (offers.length === 0) {
        throw new Error('No suitable instances found');
      }

      const cheapest = offers[0];
      const estimatedDuration = requirements.estimatedDuration || 60; // seconds
      const costPerHour = cheapest.dph_total;
      const costPerSecond = costPerHour / 3600;
      
      return {
        provider: 'vastai',
        estimatedCost: estimatedDuration * costPerSecond,
        estimatedDuration,
        costPerHour,
        currency: 'USD',
        instance: {
          gpu: cheapest.gpu_name,
          vram: cheapest.gpu_ram,
          price: costPerHour,
        },
      };
    } catch (error) {
      console.error('Failed to estimate Vast.ai cost:', error.message);
      throw error;
    }
  }

  /**
   * Select best provider based on requirements
   */
  selectBestProvider(requirements = {}) {
    const available = this.getAvailableProviders();
    
    if (available.length === 0) {
      throw new Error('No cloud GPU providers configured');
    }

    // Prefer RunPod for simplicity (has managed endpoints)
    if (available.includes('runpod')) {
      return 'runpod';
    }

    return available[0];
  }

  /**
   * Execute workflow with automatic provider selection
   */
  async executeWorkflow(workflow, options = {}) {
    const provider = options.provider || this.selectBestProvider(options.requirements);

    if (provider === 'runpod') {
      // Get first available endpoint
      const endpoints = await this.getRunPodEndpoints();
      if (endpoints.length === 0) {
        throw new Error('No RunPod endpoints available');
      }
      return this.executeOnRunPod(endpoints[0].id, workflow, options);
    } else if (provider === 'vastai') {
      // Search and rent instance
      const offers = await this.searchVastAiInstances(options.requirements);
      if (offers.length === 0) {
        throw new Error('No Vast.ai instances available');
      }
      const rental = await this.rentVastAiInstance(offers[0].id);
      return this.executeOnVastAi(rental.instanceId, workflow, options);
    }

    throw new Error(`Unknown provider: ${provider}`);
  }

  /**
   * Complete job
   */
  completeJob(jobId, results) {
    const job = this.activeJobs.get(jobId);
    if (!job) {
      return;
    }

    job.status = 'completed';
    job.completedAt = Date.now();
    job.results = results;
    job.duration = job.completedAt - job.startedAt;

    // Track cost
    const cost = this.calculateJobCost(job);
    this.costTracking.totalSpent += cost;
    this.costTracking.jobCosts.push({
      jobId,
      cost,
      duration: job.duration,
      provider: job.provider,
      timestamp: job.completedAt,
    });

    this.emit('job-completed', {
      jobId,
      results,
      duration: job.duration,
      cost,
    });

    this.activeJobs.delete(jobId);
  }

  /**
   * Fail job
   */
  failJob(jobId, error) {
    const job = this.activeJobs.get(jobId);
    if (!job) {
      return;
    }

    job.status = 'failed';
    job.completedAt = Date.now();
    job.error = error.message;
    job.duration = job.completedAt - job.startedAt;

    this.emit('job-failed', {
      jobId,
      error: error.message,
      duration: job.duration,
    });

    this.activeJobs.delete(jobId);
  }

  /**
   * Calculate job cost
   */
  calculateJobCost(job) {
    const durationSeconds = job.duration / 1000;
    const costPerSecond = 0.0005; // Simplified
    return durationSeconds * costPerSecond;
  }

  /**
   * Get job status
   */
  getJobStatus(jobId) {
    return this.activeJobs.get(jobId) || null;
  }

  /**
   * Get all active jobs
   */
  getActiveJobs() {
    return Array.from(this.activeJobs.values());
  }

  /**
   * Get cost tracking
   */
  getCostTracking() {
    return {
      ...this.costTracking,
      recentJobs: this.costTracking.jobCosts.slice(-10),
    };
  }

  /**
   * Cancel job
   */
  async cancelJob(jobId) {
    const job = this.activeJobs.get(jobId);
    if (!job) {
      return false;
    }

    // Provider-specific cancellation
    if (job.provider === 'runpod' && job.runpodJobId) {
      try {
        await axios.post(
          `${this.providers.runpod.baseUrl}/${job.endpointId}/cancel/${job.runpodJobId}`,
          {},
          {
            headers: {
              'Authorization': `Bearer ${this.providers.runpod.apiKey}`,
            },
          }
        );
      } catch (error) {
        console.error('Failed to cancel RunPod job:', error.message);
      }
    }

    this.failJob(jobId, new Error('Job cancelled by user'));
    return true;
  }
}

module.exports = CloudGPUService;

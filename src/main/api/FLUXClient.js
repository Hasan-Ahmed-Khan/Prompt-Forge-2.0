/**
 * FLUXClient - Black Forest Labs FLUX API integration
 * Supports FLUX.1 [pro/dev/turbo] models
 * Updated: January 2025
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class FLUXClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.bfl.ml/v1';
    this.timeout = options.timeout || 120000;
    this.defaultModel = options.defaultModel || 'flux-1-pro';
    
    // Cost tracking (per image)
    this.pricing = {
      'flux-1-pro': 0.055, // FLUX.1 Pro
      'flux-1-dev': 0.025, // FLUX.1 Dev
      'flux-1-schnell': 0.003 // FLUX.1 Turbo/Schnell (fast)
    };
    
    this.totalCost = 0;
    this.requestCount = 0;
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  getHeaders() {
    return {
      'X-Key': this.apiKey,
      'Content-Type': 'application/json'
    };
  }

  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('FLUX API key not set');
    }

    try {
      // Test with a minimal request
      const response = await axios.get(
        `${this.baseUrl}/get_result`,
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return { valid: true };
    } catch (error) {
      if (error.response?.status === 401) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * Generate image from text
   */
  async generateImage(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('FLUX API key not set');
    }

    const model = options.model || this.defaultModel;
    const width = options.width || 1024;
    const height = options.height || 1024;
    const steps = options.steps || 28;

    try {
      const requestBody = {
        prompt,
        width,
        height,
        steps,
        prompt_upsampling: options.promptUpsampling || false,
        seed: options.seed || Math.floor(Math.random() * 1000000),
        guidance: options.guidance || 3.5,
        safety_tolerance: options.safetyTolerance || 2
      };

      const response = await axios.post(
        `${this.baseUrl}/${model}`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const taskId = response.data.id;

      // Poll for result
      const result = await this.pollForResult(taskId);

      const cost = this.calculateCost(model);
      this.totalCost += cost;
      this.requestCount++;

      this.emit('image-generated', {
        model,
        cost
      });

      return {
        imageUrl: result.sample,
        seed: result.seed,
        cost,
        model
      };
    } catch (error) {
      console.error('[FLUXClient] Image generation failed:', error.message);
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  /**
   * Poll for generation result
   */
  async pollForResult(taskId, maxAttempts = 60) {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await axios.get(
          `${this.baseUrl}/get_result?id=${taskId}`,
          {
            headers: this.getHeaders(),
            timeout: 10000
          }
        );

        if (response.data.status === 'Ready') {
          return response.data.result;
        }

        if (response.data.status === 'Error') {
          throw new Error(response.data.error || 'Generation failed');
        }

        // Wait 2 seconds before next poll
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        if (i === maxAttempts - 1) {
          throw error;
        }
      }
    }

    throw new Error('Generation timeout');
  }

  calculateCost(model) {
    return this.pricing[model] || this.pricing['flux-1-pro'];
  }

  getUsageStats() {
    return {
      totalCost: this.totalCost,
      requestCount: this.requestCount,
      averageCostPerRequest: this.requestCount > 0 ? this.totalCost / this.requestCount : 0
    };
  }

  resetUsageStats() {
    this.totalCost = 0;
    this.requestCount = 0;
  }

  getPricing() {
    return { ...this.pricing };
  }
}

module.exports = FLUXClient;

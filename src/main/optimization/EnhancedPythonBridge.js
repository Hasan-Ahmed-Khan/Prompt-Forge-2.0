/**
 * Enhanced Python Bridge with Performance Optimizations
 * 
 * Features:
 * - Shared memory for large data transfers
 * - Connection pooling and process management
 * - Fallback mechanisms for failures
 * - IPC optimization
 */

const { spawn } = require('child_process');
const path = require('path');
const EventEmitter = require('events');
const fs = require('fs').promises;
const { SmartBuffer } = require('smart-buffer');
const crypto = require('crypto');

class EnhancedPythonBridge extends EventEmitter {
  constructor(options = {}) {
    super();
    this.poolSize = options.poolSize || 2;
    this.maxPoolSize = options.maxPoolSize || 4;
    this.processPool = [];
    this.availableProcesses = [];
    this.busyProcesses = new Set();
    this.pendingRequests = [];
    this.requestId = 0;
    this.sharedMemoryPath = options.sharedMemoryPath || path.join(require('os').tmpdir(), 'promptforge-shared');
    this.sharedMemoryThreshold = options.sharedMemoryThreshold || 1024 * 1024; // 1MB
    this.initialized = false;
    this.stats = {
      totalRequests: 0,
      sharedMemoryTransfers: 0,
      processRestarts: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      poolUtilization: 0
    };
  }

  /**
   * Initialize the enhanced Python bridge
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Create shared memory directory
      await fs.mkdir(this.sharedMemoryPath, { recursive: true });

      // Initialize process pool
      for (let i = 0; i < this.poolSize; i++) {
        await this.createWorkerProcess();
      }

      this.initialized = true;
      console.log(`[EnhancedPythonBridge] Initialized with ${this.poolSize} worker processes`);
      
      // Start monitoring
      this.startMonitoring();
    } catch (error) {
      console.error('[EnhancedPythonBridge] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Create a new worker process
   */
  async createWorkerProcess() {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(__dirname, '../python/runtime.py');
      const workerId = this.processPool.length;

      const process = spawn('python', [pythonScript, '--worker-id', workerId], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          ...process.env,
          SHARED_MEMORY_PATH: this.sharedMemoryPath
        }
      });

      const worker = {
        id: workerId,
        process,
        ready: false,
        busy: false,
        requests: 0,
        errors: 0,
        lastUsed: Date.now(),
        messageBuffer: '',
        pendingRequests: new Map()
      };

      let initBuffer = '';

      process.stdout.on('data', (data) => {
        const message = data.toString();

        // Handle initialization
        if (!worker.ready) {
          initBuffer += message;
          if (initBuffer.includes('READY')) {
            worker.ready = true;
            this.availableProcesses.push(worker);
            console.log(`[EnhancedPythonBridge] Worker ${workerId} ready`);
            resolve(worker);
          }
          return;
        }

        // Handle regular messages
        this.handleWorkerMessage(worker, message);
      });

      process.stderr.on('data', (data) => {
        console.error(`[Worker ${workerId}] Error:`, data.toString());
        worker.errors++;
        this.emit('worker-error', { workerId, error: data.toString() });
      });

      process.on('close', (code) => {
        console.log(`[Worker ${workerId}] Process exited with code ${code}`);
        this.handleWorkerCrash(worker);
      });

      process.on('error', (error) => {
        console.error(`[Worker ${workerId}] Failed to start:`, error);
        worker.errors++;
        reject(error);
      });

      this.processPool.push(worker);

      // Timeout for initialization
      setTimeout(() => {
        if (!worker.ready) {
          reject(new Error(`Worker ${workerId} initialization timeout`));
        }
      }, 30000);
    });
  }

  /**
   * Handle worker crash and restart
   */
  async handleWorkerCrash(worker) {
    console.log(`[EnhancedPythonBridge] Worker ${worker.id} crashed, restarting...`);
    
    // Remove from available processes
    const index = this.availableProcesses.indexOf(worker);
    if (index > -1) {
      this.availableProcesses.splice(index, 1);
    }
    this.busyProcesses.delete(worker);

    // Reject pending requests for this worker
    for (const [requestId, resolver] of worker.pendingRequests) {
      resolver.reject(new Error('Worker process crashed'));
    }
    worker.pendingRequests.clear();

    // Restart worker
    try {
      await this.createWorkerProcess();
      this.stats.processRestarts++;
    } catch (error) {
      console.error('[EnhancedPythonBridge] Failed to restart worker:', error);
    }
  }

  /**
   * Handle messages from worker process
   */
  handleWorkerMessage(worker, message) {
    try {
      worker.messageBuffer += message;
      const lines = worker.messageBuffer.split('\n');
      
      // Keep incomplete line in buffer
      worker.messageBuffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;

        const data = JSON.parse(line);

        if (data.type === 'response' && data.requestId) {
          const resolver = worker.pendingRequests.get(data.requestId);
          if (resolver) {
            if (data.error) {
              resolver.reject(new Error(data.error));
              this.stats.failedRequests++;
            } else {
              // Check if response uses shared memory
              if (data.sharedMemory) {
                this.loadFromSharedMemory(data.sharedMemory)
                  .then(result => resolver.resolve(result))
                  .catch(error => resolver.reject(error));
              } else {
                resolver.resolve(data.result);
              }
            }
            worker.pendingRequests.delete(data.requestId);
            
            // Mark worker as available
            worker.busy = false;
            worker.lastUsed = Date.now();
            this.busyProcesses.delete(worker);
            this.availableProcesses.push(worker);
            
            // Process next pending request
            this.processNextRequest();
          }
        } else if (data.type === 'progress') {
          this.emit('progress', data);
        } else if (data.type === 'log') {
          console.log(`[Worker ${worker.id}]:`, data.message);
        }
      }
    } catch (error) {
      console.error('[EnhancedPythonBridge] Failed to parse worker message:', error);
    }
  }

  /**
   * Get an available worker from the pool
   */
  async getAvailableWorker() {
    // Try to get an available worker
    if (this.availableProcesses.length > 0) {
      const worker = this.availableProcesses.shift();
      worker.busy = true;
      this.busyProcesses.add(worker);
      return worker;
    }

    // If pool is not at max size, create a new worker
    if (this.processPool.length < this.maxPoolSize) {
      const worker = await this.createWorkerProcess();
      worker.busy = true;
      this.busyProcesses.add(worker);
      return worker;
    }

    // Wait for a worker to become available
    return new Promise((resolve) => {
      this.pendingRequests.push(resolve);
    });
  }

  /**
   * Process next pending request
   */
  processNextRequest() {
    if (this.pendingRequests.length > 0 && this.availableProcesses.length > 0) {
      const resolver = this.pendingRequests.shift();
      const worker = this.availableProcesses.shift();
      worker.busy = true;
      this.busyProcesses.add(worker);
      resolver(worker);
    }
  }

  /**
   * Send command to worker with optimization
   */
  async sendCommand(command, params = {}) {
    if (!this.initialized) {
      throw new Error('Enhanced Python bridge not initialized');
    }

    const startTime = Date.now();
    this.stats.totalRequests++;

    try {
      const worker = await this.getAvailableWorker();
      const requestId = ++this.requestId;

      // Check if we should use shared memory
      const dataSize = JSON.stringify(params).length;
      let message;

      if (dataSize > this.sharedMemoryThreshold) {
        // Use shared memory for large data
        const sharedMemoryId = await this.saveToSharedMemory(params);
        message = {
          requestId,
          command,
          sharedMemory: sharedMemoryId
        };
        this.stats.sharedMemoryTransfers++;
      } else {
        // Use regular IPC
        message = {
          requestId,
          command,
          params
        };
      }

      return new Promise((resolve, reject) => {
        worker.pendingRequests.set(requestId, { resolve, reject });
        worker.requests++;

        const messageStr = JSON.stringify(message) + '\n';
        worker.process.stdin.write(messageStr);

        // Update stats
        const responseTime = Date.now() - startTime;
        this.updateAverageResponseTime(responseTime);

        // Timeout for request
        setTimeout(() => {
          if (worker.pendingRequests.has(requestId)) {
            worker.pendingRequests.delete(requestId);
            worker.busy = false;
            this.busyProcesses.delete(worker);
            this.availableProcesses.push(worker);
            reject(new Error('Request timeout'));
            this.stats.failedRequests++;
          }
        }, 300000); // 5 minutes
      });
    } catch (error) {
      this.stats.failedRequests++;
      throw error;
    }
  }

  /**
   * Save data to shared memory
   */
  async saveToSharedMemory(data) {
    const id = crypto.randomBytes(16).toString('hex');
    const filePath = path.join(this.sharedMemoryPath, `${id}.json`);

    try {
      await fs.writeFile(filePath, JSON.stringify(data), 'utf8');
      return id;
    } catch (error) {
      console.error('[EnhancedPythonBridge] Failed to save to shared memory:', error);
      throw error;
    }
  }

  /**
   * Load data from shared memory
   */
  async loadFromSharedMemory(id) {
    const filePath = path.join(this.sharedMemoryPath, `${id}.json`);

    try {
      const data = await fs.readFile(filePath, 'utf8');
      const result = JSON.parse(data);

      // Clean up shared memory file
      await fs.unlink(filePath).catch(() => {});

      return result;
    } catch (error) {
      console.error('[EnhancedPythonBridge] Failed to load from shared memory:', error);
      throw error;
    }
  }

  /**
   * Execute workflow
   */
  async executeWorkflow(workflow, options = {}) {
    return this.sendCommand('execute_workflow', { workflow, options });
  }

  /**
   * Load model
   */
  async loadModel(modelPath, backend = 'auto') {
    return this.sendCommand('load_model', { modelPath, backend });
  }

  /**
   * Unload model
   */
  async unloadModel(modelId) {
    return this.sendCommand('unload_model', { modelId });
  }

  /**
   * Get system info
   */
  async getSystemInfo() {
    return this.sendCommand('get_system_info');
  }

  /**
   * Update average response time
   */
  updateAverageResponseTime(responseTime) {
    const alpha = 0.1;
    this.stats.averageResponseTime = 
      alpha * responseTime + (1 - alpha) * this.stats.averageResponseTime;
  }

  /**
   * Start monitoring pool health
   */
  startMonitoring() {
    setInterval(() => {
      // Calculate pool utilization
      this.stats.poolUtilization = this.busyProcesses.size / this.processPool.length;

      // Emit stats
      this.emit('stats', this.getStats());

      // Auto-scale pool if needed
      if (this.stats.poolUtilization > 0.8 && this.processPool.length < this.maxPoolSize) {
        console.log('[EnhancedPythonBridge] High utilization, adding worker...');
        this.createWorkerProcess().catch(error => {
          console.error('[EnhancedPythonBridge] Failed to add worker:', error);
        });
      }

      // Clean up old shared memory files
      this.cleanupSharedMemory();
    }, 5000); // Every 5 seconds
  }

  /**
   * Clean up old shared memory files
   */
  async cleanupSharedMemory() {
    try {
      const files = await fs.readdir(this.sharedMemoryPath);
      const now = Date.now();
      const maxAge = 60 * 60 * 1000; // 1 hour

      for (const file of files) {
        const filePath = path.join(this.sharedMemoryPath, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtimeMs > maxAge) {
          await fs.unlink(filePath).catch(() => {});
        }
      }
    } catch (error) {
      // Ignore errors
    }
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      ...this.stats,
      poolSize: this.processPool.length,
      availableWorkers: this.availableProcesses.length,
      busyWorkers: this.busyProcesses.size,
      pendingRequests: this.pendingRequests.length,
      workers: this.processPool.map(w => ({
        id: w.id,
        ready: w.ready,
        busy: w.busy,
        requests: w.requests,
        errors: w.errors,
        lastUsed: w.lastUsed
      }))
    };
  }

  /**
   * Cleanup and terminate all processes
   */
  async cleanup() {
    console.log('[EnhancedPythonBridge] Cleaning up...');

    // Kill all worker processes
    for (const worker of this.processPool) {
      if (worker.process) {
        worker.process.kill();
      }
    }

    // Clean up shared memory
    try {
      const files = await fs.readdir(this.sharedMemoryPath);
      for (const file of files) {
        await fs.unlink(path.join(this.sharedMemoryPath, file)).catch(() => {});
      }
    } catch (error) {
      // Ignore errors
    }

    this.processPool = [];
    this.availableProcesses = [];
    this.busyProcesses.clear();
    this.initialized = false;
  }
}

module.exports = EnhancedPythonBridge;

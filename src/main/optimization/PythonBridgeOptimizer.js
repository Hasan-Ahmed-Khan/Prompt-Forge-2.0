/**
 * Python Bridge Performance Optimizer
 * Optimizes IPC communication between Node.js and Python
 */

const { EventEmitter } = require('events');

class PythonBridgeOptimizer extends EventEmitter {
  constructor(pythonBridge, options = {}) {
    super();
    this.pythonBridge = pythonBridge;
    this.batchSize = options.batchSize || 10;
    this.batchTimeout = options.batchTimeout || 100; // ms
    this.compressionThreshold = options.compressionThreshold || 1024; // bytes
    this.requestQueue = [];
    this.batchTimer = null;
    this.stats = {
      totalRequests: 0,
      batchedRequests: 0,
      compressedRequests: 0,
      totalDataSent: 0,
      totalDataReceived: 0,
      averageResponseTime: 0,
    };
  }

  /**
   * Execute request with optimization
   */
  async execute(method, params) {
    this.stats.totalRequests++;
    const startTime = Date.now();

    try {
      // Check if data should be compressed
      const dataSize = JSON.stringify(params).length;
      let optimizedParams = params;

      if (dataSize > this.compressionThreshold) {
        optimizedParams = this.compressData(params);
        this.stats.compressedRequests++;
      }

      this.stats.totalDataSent += dataSize;

      // Execute request
      const result = await this.pythonBridge[method](optimizedParams);

      // Track response time
      const responseTime = Date.now() - startTime;
      this.updateAverageResponseTime(responseTime);

      const resultSize = JSON.stringify(result).length;
      this.stats.totalDataReceived += resultSize;

      return result;
    } catch (error) {
      console.error('Python bridge execution error:', error);
      throw error;
    }
  }

  /**
   * Batch multiple requests
   */
  async executeBatch(requests) {
    this.stats.batchedRequests += requests.length;

    const batchRequest = {
      type: 'batch',
      requests: requests.map(req => ({
        method: req.method,
        params: req.params,
        id: req.id,
      })),
    };

    try {
      const results = await this.pythonBridge.executeBatch(batchRequest);
      return results;
    } catch (error) {
      console.error('Batch execution error:', error);
      throw error;
    }
  }

  /**
   * Queue request for batching
   */
  queueRequest(method, params) {
    return new Promise((resolve, reject) => {
      const request = {
        id: Date.now() + Math.random(),
        method,
        params,
        resolve,
        reject,
      };

      this.requestQueue.push(request);

      // Process batch if queue is full
      if (this.requestQueue.length >= this.batchSize) {
        this.processBatch();
      } else {
        // Set timer to process batch
        if (!this.batchTimer) {
          this.batchTimer = setTimeout(() => {
            this.processBatch();
          }, this.batchTimeout);
        }
      }
    });
  }

  /**
   * Process queued batch
   */
  async processBatch() {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    if (this.requestQueue.length === 0) {
      return;
    }

    const batch = this.requestQueue.splice(0, this.batchSize);

    try {
      const results = await this.executeBatch(batch);

      // Resolve individual promises
      batch.forEach((request, index) => {
        const result = results[index];
        if (result.error) {
          request.reject(new Error(result.error));
        } else {
          request.resolve(result.data);
        }
      });
    } catch (error) {
      // Reject all promises in batch
      batch.forEach(request => {
        request.reject(error);
      });
    }
  }

  /**
   * Compress data for transmission
   */
  compressData(data) {
    // Simple compression: remove whitespace from JSON
    const jsonString = JSON.stringify(data);
    
    // For large arrays, use more efficient encoding
    if (Array.isArray(data) && data.length > 100) {
      return {
        _compressed: true,
        _type: 'array',
        data: this.compressArray(data),
      };
    }

    return {
      _compressed: true,
      _type: 'json',
      data: jsonString,
    };
  }

  /**
   * Compress array data
   */
  compressArray(array) {
    // Use typed arrays for numeric data
    if (array.every(item => typeof item === 'number')) {
      return {
        type: 'float32',
        data: new Float32Array(array),
      };
    }

    return array;
  }

  /**
   * Decompress data
   */
  decompressData(compressed) {
    if (!compressed._compressed) {
      return compressed;
    }

    if (compressed._type === 'json') {
      return JSON.parse(compressed.data);
    }

    if (compressed._type === 'array') {
      return this.decompressArray(compressed.data);
    }

    return compressed;
  }

  /**
   * Decompress array data
   */
  decompressArray(data) {
    if (data.type === 'float32') {
      return Array.from(data.data);
    }

    return data;
  }

  /**
   * Update average response time
   */
  updateAverageResponseTime(responseTime) {
    const alpha = 0.1; // Smoothing factor
    this.stats.averageResponseTime = 
      alpha * responseTime + (1 - alpha) * this.stats.averageResponseTime;
  }

  /**
   * Get optimization statistics
   */
  getStats() {
    return {
      ...this.stats,
      batchEfficiency: this.stats.totalRequests > 0 
        ? this.stats.batchedRequests / this.stats.totalRequests 
        : 0,
      compressionRatio: this.stats.totalDataSent > 0
        ? this.stats.totalDataReceived / this.stats.totalDataSent
        : 1,
      queueSize: this.requestQueue.length,
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalRequests: 0,
      batchedRequests: 0,
      compressedRequests: 0,
      totalDataSent: 0,
      totalDataReceived: 0,
      averageResponseTime: 0,
    };
  }

  /**
   * Optimize connection pool
   */
  optimizeConnectionPool() {
    // Adjust batch size based on performance
    const stats = this.getStats();
    
    if (stats.averageResponseTime > 1000) {
      // Slow responses, reduce batch size
      this.batchSize = Math.max(5, this.batchSize - 1);
    } else if (stats.averageResponseTime < 100) {
      // Fast responses, increase batch size
      this.batchSize = Math.min(20, this.batchSize + 1);
    }

    this.emit('pool-optimized', {
      batchSize: this.batchSize,
      averageResponseTime: stats.averageResponseTime,
    });
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    // Process remaining requests
    if (this.requestQueue.length > 0) {
      this.processBatch();
    }
  }
}

module.exports = PythonBridgeOptimizer;

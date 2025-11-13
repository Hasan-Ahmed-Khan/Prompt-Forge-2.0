/**
 * Resource Monitor
 * Real-time resource usage tracking and visualization
 */

const EventEmitter = require('events');

class ResourceMonitor extends EventEmitter {
  constructor(hardwareUtils, options = {}) {
    super();
    this.hardwareUtils = hardwareUtils;
    this.interval = options.interval || 1000; // 1 second
    this.historySize = options.historySize || 300; // 5 minutes at 1s interval
    this.history = [];
    this.currentSnapshot = null;
    this.monitoring = false;
    this.monitorTimer = null;
    this.thresholds = {
      gpu: options.gpuThreshold || 90, // %
      memory: options.memoryThreshold || 85, // %
      cpu: options.cpuThreshold || 80, // %
    };
  }

  /**
   * Start monitoring
   */
  async start() {
    if (this.monitoring) return;

    this.monitoring = true;
    await this.collect();
    
    this.monitorTimer = setInterval(async () => {
      await this.collect();
    }, this.interval);

    this.emit('started');
  }

  /**
   * Stop monitoring
   */
  stop() {
    if (!this.monitoring) return;

    this.monitoring = false;
    
    if (this.monitorTimer) {
      clearInterval(this.monitorTimer);
      this.monitorTimer = null;
    }

    this.emit('stopped');
  }

  /**
   * Collect resource snapshot
   */
  async collect() {
    try {
      const snapshot = await this.collectSnapshot();
      this.currentSnapshot = snapshot;
      
      // Add to history
      this.history.push(snapshot);
      
      // Trim history
      if (this.history.length > this.historySize) {
        this.history.shift();
      }

      // Check thresholds
      this.checkThresholds(snapshot);

      // Emit update
      this.emit('update', snapshot);

      return snapshot;
    } catch (error) {
      this.emit('error', error);
      return null;
    }
  }

  /**
   * Collect resource snapshot
   */
  async collectSnapshot() {
    const timestamp = Date.now();
    
    // Get hardware info
    const hardwareInfo = await this.hardwareUtils.getHardwareInfo();
    
    // Get process memory
    const processMemory = process.memoryUsage();
    
    // Get CPU usage (approximate)
    const cpuUsage = process.cpuUsage();

    return {
      timestamp,
      gpu: {
        name: hardwareInfo.gpu.name,
        vram: {
          total: hardwareInfo.gpu.vram,
          used: hardwareInfo.gpu.vramUsed || 0,
          free: hardwareInfo.gpu.vram - (hardwareInfo.gpu.vramUsed || 0),
          percentage: hardwareInfo.gpu.vramUsed 
            ? (hardwareInfo.gpu.vramUsed / hardwareInfo.gpu.vram) * 100 
            : 0,
        },
        utilization: hardwareInfo.gpu.utilization || 0,
        temperature: hardwareInfo.gpu.temperature || 0,
      },
      memory: {
        total: hardwareInfo.memory.total,
        used: hardwareInfo.memory.used,
        free: hardwareInfo.memory.free,
        percentage: (hardwareInfo.memory.used / hardwareInfo.memory.total) * 100,
      },
      cpu: {
        model: hardwareInfo.cpu.model,
        cores: hardwareInfo.cpu.cores,
        usage: cpuUsage,
        percentage: 0, // Would need more complex calculation
      },
      process: {
        heapUsed: processMemory.heapUsed,
        heapTotal: processMemory.heapTotal,
        external: processMemory.external,
        rss: processMemory.rss,
      },
    };
  }

  /**
   * Check resource thresholds
   */
  checkThresholds(snapshot) {
    // GPU threshold
    if (snapshot.gpu.vram.percentage > this.thresholds.gpu) {
      this.emit('threshold-exceeded', {
        type: 'gpu',
        value: snapshot.gpu.vram.percentage,
        threshold: this.thresholds.gpu,
        snapshot,
      });
    }

    // Memory threshold
    if (snapshot.memory.percentage > this.thresholds.memory) {
      this.emit('threshold-exceeded', {
        type: 'memory',
        value: snapshot.memory.percentage,
        threshold: this.thresholds.memory,
        snapshot,
      });
    }

    // CPU threshold
    if (snapshot.cpu.percentage > this.thresholds.cpu) {
      this.emit('threshold-exceeded', {
        type: 'cpu',
        value: snapshot.cpu.percentage,
        threshold: this.thresholds.cpu,
        snapshot,
      });
    }
  }

  /**
   * Get current snapshot
   */
  getCurrentSnapshot() {
    return this.currentSnapshot;
  }

  /**
   * Get history
   */
  getHistory(limit = null) {
    if (limit) {
      return this.history.slice(-limit);
    }
    return [...this.history];
  }

  /**
   * Get history for specific resource
   */
  getResourceHistory(resourceType, metric, limit = null) {
    const history = this.getHistory(limit);
    
    return history.map(snapshot => ({
      timestamp: snapshot.timestamp,
      value: this.getMetricValue(snapshot, resourceType, metric),
    }));
  }

  /**
   * Get metric value from snapshot
   */
  getMetricValue(snapshot, resourceType, metric) {
    const parts = metric.split('.');
    let value = snapshot[resourceType];
    
    for (const part of parts) {
      if (value && typeof value === 'object') {
        value = value[part];
      } else {
        return null;
      }
    }
    
    return value;
  }

  /**
   * Get statistics for time range
   */
  getStatistics(startTime = null, endTime = null) {
    let history = this.history;
    
    if (startTime) {
      history = history.filter(s => s.timestamp >= startTime);
    }
    
    if (endTime) {
      history = history.filter(s => s.timestamp <= endTime);
    }

    if (history.length === 0) {
      return null;
    }

    const stats = {
      gpu: this.calculateResourceStats(history, 'gpu.vram.percentage'),
      memory: this.calculateResourceStats(history, 'memory.percentage'),
      cpu: this.calculateResourceStats(history, 'cpu.percentage'),
      duration: history[history.length - 1].timestamp - history[0].timestamp,
      samples: history.length,
    };

    return stats;
  }

  /**
   * Calculate statistics for a resource metric
   */
  calculateResourceStats(history, metric) {
    const values = history
      .map(s => this.getMetricValue(s, ...metric.split('.', 2)))
      .filter(v => v !== null && v !== undefined);

    if (values.length === 0) {
      return null;
    }

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    // Calculate standard deviation
    const variance = values.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    return {
      avg,
      min,
      max,
      stdDev,
      current: values[values.length - 1],
    };
  }

  /**
   * Get peak usage
   */
  getPeakUsage() {
    if (this.history.length === 0) {
      return null;
    }

    let peakGpu = { value: 0, timestamp: 0 };
    let peakMemory = { value: 0, timestamp: 0 };
    let peakCpu = { value: 0, timestamp: 0 };

    for (const snapshot of this.history) {
      if (snapshot.gpu.vram.percentage > peakGpu.value) {
        peakGpu = {
          value: snapshot.gpu.vram.percentage,
          timestamp: snapshot.timestamp,
        };
      }

      if (snapshot.memory.percentage > peakMemory.value) {
        peakMemory = {
          value: snapshot.memory.percentage,
          timestamp: snapshot.timestamp,
        };
      }

      if (snapshot.cpu.percentage > peakCpu.value) {
        peakCpu = {
          value: snapshot.cpu.percentage,
          timestamp: snapshot.timestamp,
        };
      }
    }

    return {
      gpu: peakGpu,
      memory: peakMemory,
      cpu: peakCpu,
    };
  }

  /**
   * Export monitoring data
   */
  exportData(format = 'json') {
    const data = {
      history: this.history,
      statistics: this.getStatistics(),
      peakUsage: this.getPeakUsage(),
      thresholds: this.thresholds,
      metadata: {
        interval: this.interval,
        historySize: this.historySize,
        exportTime: Date.now(),
      },
    };

    if (format === 'csv') {
      return this.convertToCSV(data.history);
    }

    return data;
  }

  /**
   * Convert history to CSV
   */
  convertToCSV(history) {
    if (history.length === 0) {
      return '';
    }

    const headers = [
      'timestamp',
      'gpu_vram_used',
      'gpu_vram_percentage',
      'gpu_utilization',
      'gpu_temperature',
      'memory_used',
      'memory_percentage',
      'cpu_percentage',
      'process_heap_used',
      'process_rss',
    ];

    const rows = history.map(snapshot => [
      snapshot.timestamp,
      snapshot.gpu.vram.used,
      snapshot.gpu.vram.percentage.toFixed(2),
      snapshot.gpu.utilization,
      snapshot.gpu.temperature,
      snapshot.memory.used,
      snapshot.memory.percentage.toFixed(2),
      snapshot.cpu.percentage.toFixed(2),
      snapshot.process.heapUsed,
      snapshot.process.rss,
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.history = [];
    this.emit('history-cleared');
  }

  /**
   * Set thresholds
   */
  setThresholds(thresholds) {
    this.thresholds = { ...this.thresholds, ...thresholds };
    this.emit('thresholds-updated', this.thresholds);
  }

  /**
   * Get thresholds
   */
  getThresholds() {
    return { ...this.thresholds };
  }
}

module.exports = ResourceMonitor;

const os = require('os');
const { performance } = require('perf_hooks');

/**
 * Performance monitoring and resource usage tracking
 */
class PerformanceMonitor {
  constructor(logger, options = {}) {
    this.logger = logger;
    this.enabled = options.enabled !== false;
    this.sampleInterval = options.sampleInterval || 5000; // 5 seconds
    this.maxSamples = options.maxSamples || 1000;
    this.samples = [];
    this.metrics = new Map();
    this.timers = new Map();
    this.monitoringInterval = null;
    
    if (this.enabled) {
      this.startMonitoring();
    }
  }

  /**
   * Start performance monitoring
   */
  startMonitoring() {
    if (this.monitoringInterval) {
      return;
    }

    this.monitoringInterval = setInterval(() => {
      this.collectSample();
    }, this.sampleInterval);

    this.logger.info('Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
      this.logger.info('Performance monitoring stopped');
    }
  }

  /**
   * Collect performance sample
   */
  collectSample() {
    const sample = {
      timestamp: Date.now(),
      cpu: this.getCPUUsage(),
      memory: this.getMemoryUsage(),
      process: this.getProcessMetrics(),
      eventLoop: this.getEventLoopMetrics()
    };

    this.samples.push(sample);

    // Keep only recent samples
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    // Check for performance issues
    this.checkPerformanceIssues(sample);
  }

  /**
   * Get CPU usage
   */
  getCPUUsage() {
    const cpus = os.cpus();
    let totalIdle = 0;
    let totalTick = 0;

    cpus.forEach(cpu => {
      for (const type in cpu.times) {
        totalTick += cpu.times[type];
      }
      totalIdle += cpu.times.idle;
    });

    const idle = totalIdle / cpus.length;
    const total = totalTick / cpus.length;
    const usage = 100 - ~~(100 * idle / total);

    return {
      usage: usage,
      cores: cpus.length,
      model: cpus[0].model,
      speed: cpus[0].speed
    };
  }

  /**
   * Get memory usage
   */
  getMemoryUsage() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;

    return {
      total: totalMem,
      free: freeMem,
      used: usedMem,
      usagePercent: (usedMem / totalMem) * 100,
      process: process.memoryUsage()
    };
  }

  /**
   * Get process metrics
   */
  getProcessMetrics() {
    return {
      uptime: process.uptime(),
      pid: process.pid,
      cpuUsage: process.cpuUsage(),
      resourceUsage: process.resourceUsage ? process.resourceUsage() : null
    };
  }

  /**
   * Get event loop metrics
   */
  getEventLoopMetrics() {
    const start = performance.now();
    setImmediate(() => {
      const lag = performance.now() - start;
      this.metrics.set('eventLoopLag', lag);
    });

    return {
      lag: this.metrics.get('eventLoopLag') || 0
    };
  }

  /**
   * Check for performance issues
   */
  checkPerformanceIssues(sample) {
    // High CPU usage
    if (sample.cpu.usage > 80) {
      this.logger.warn('High CPU usage detected', {
        usage: sample.cpu.usage,
        cores: sample.cpu.cores
      });
    }

    // High memory usage
    if (sample.memory.usagePercent > 90) {
      this.logger.warn('High memory usage detected', {
        usagePercent: sample.memory.usagePercent,
        used: sample.memory.used,
        total: sample.memory.total
      });
    }

    // Event loop lag
    if (sample.eventLoop.lag > 100) {
      this.logger.warn('Event loop lag detected', {
        lag: sample.eventLoop.lag
      });
    }
  }

  /**
   * Start timing an operation
   */
  startTimer(name) {
    this.timers.set(name, performance.now());
  }

  /**
   * End timing an operation
   */
  endTimer(name) {
    const startTime = this.timers.get(name);
    if (!startTime) {
      this.logger.warn(`Timer not found: ${name}`);
      return null;
    }

    const duration = performance.now() - startTime;
    this.timers.delete(name);

    // Record metric
    this.recordMetric(name, duration);

    return duration;
  }

  /**
   * Record a metric
   */
  recordMetric(name, value) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const values = this.metrics.get(name);
    values.push({
      value: value,
      timestamp: Date.now()
    });

    // Keep only recent metrics
    if (values.length > 100) {
      values.shift();
    }
  }

  /**
   * Get metric statistics
   */
  getMetricStats(name) {
    const values = this.metrics.get(name);
    if (!values || values.length === 0) {
      return null;
    }

    const nums = values.map(v => v.value);
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = sum / nums.length;
    const sorted = [...nums].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const median = sorted[Math.floor(sorted.length / 2)];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const p99 = sorted[Math.floor(sorted.length * 0.99)];

    return {
      count: nums.length,
      sum: sum,
      avg: avg,
      min: min,
      max: max,
      median: median,
      p95: p95,
      p99: p99
    };
  }

  /**
   * Get all metrics
   */
  getAllMetrics() {
    const result = {};
    for (const [name, values] of this.metrics.entries()) {
      result[name] = this.getMetricStats(name);
    }
    return result;
  }

  /**
   * Get recent samples
   */
  getRecentSamples(count = 10) {
    return this.samples.slice(-count);
  }

  /**
   * Get performance summary
   */
  getSummary() {
    if (this.samples.length === 0) {
      return null;
    }

    const recentSamples = this.getRecentSamples(10);
    
    const avgCPU = recentSamples.reduce((sum, s) => sum + s.cpu.usage, 0) / recentSamples.length;
    const avgMemory = recentSamples.reduce((sum, s) => sum + s.memory.usagePercent, 0) / recentSamples.length;
    const avgEventLoopLag = recentSamples.reduce((sum, s) => sum + s.eventLoop.lag, 0) / recentSamples.length;

    return {
      cpu: {
        current: recentSamples[recentSamples.length - 1].cpu.usage,
        average: avgCPU,
        cores: recentSamples[0].cpu.cores
      },
      memory: {
        current: recentSamples[recentSamples.length - 1].memory.usagePercent,
        average: avgMemory,
        total: recentSamples[0].memory.total,
        used: recentSamples[recentSamples.length - 1].memory.used
      },
      eventLoop: {
        current: recentSamples[recentSamples.length - 1].eventLoop.lag,
        average: avgEventLoopLag
      },
      process: {
        uptime: process.uptime(),
        pid: process.pid
      },
      metrics: this.getAllMetrics()
    };
  }

  /**
   * Clear all data
   */
  clear() {
    this.samples = [];
    this.metrics.clear();
    this.timers.clear();
    this.logger.info('Performance data cleared');
  }

  /**
   * Export performance data
   */
  export() {
    return {
      samples: this.samples,
      metrics: Object.fromEntries(this.metrics),
      summary: this.getSummary(),
      exportedAt: Date.now()
    };
  }
}

module.exports = PerformanceMonitor;

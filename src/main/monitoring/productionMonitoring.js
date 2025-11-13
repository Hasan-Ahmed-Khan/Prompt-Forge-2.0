/**
 * Production Monitoring
 * Monitors application health, performance, and errors
 */

import { app } from 'electron';
import log from 'electron-log';
import os from 'os';
import fs from 'fs';
import path from 'path';

export class ProductionMonitor {
  constructor() {
    this.metrics = {
      startTime: Date.now(),
      errors: [],
      warnings: [],
      performance: [],
      memory: [],
      crashes: []
    };

    this.metricsFile = path.join(app.getPath('userData'), 'metrics.json');
    this.maxMetricsAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    
    this.loadMetrics();
  }

  /**
   * Initialize monitoring
   */
  initialize() {
    log.info('Initializing production monitoring');

    // Setup error tracking
    this.setupErrorTracking();

    // Setup performance monitoring
    this.setupPerformanceMonitoring();

    // Setup health checks
    this.setupHealthChecks();

    // Start metrics collection
    this.startMetricsCollection();
  }

  /**
   * Setup error tracking
   */
  setupErrorTracking() {
    // Uncaught exceptions
    process.on('uncaughtException', (error) => {
      log.error('Uncaught Exception:', error);
      this.recordError('uncaughtException', error);
    });

    // Unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      log.error('Unhandled Rejection:', reason);
      this.recordError('unhandledRejection', reason);
    });

    // Warning events
    process.on('warning', (warning) => {
      log.warn('Process Warning:', warning);
      this.recordWarning(warning);
    });
  }

  /**
   * Setup performance monitoring
   */
  setupPerformanceMonitoring() {
    // Monitor event loop lag
    setInterval(() => {
      const start = Date.now();
      setImmediate(() => {
        const lag = Date.now() - start;
        if (lag > 100) {
          log.warn(`Event loop lag detected: ${lag}ms`);
          this.recordPerformanceMetric('eventLoopLag', lag);
        }
      });
    }, 5000);

    // Monitor memory usage
    setInterval(() => {
      const memoryUsage = process.memoryUsage();
      this.recordMemoryMetric(memoryUsage);

      // Alert if memory usage is high
      const heapUsedMB = memoryUsage.heapUsed / 1024 / 1024;
      if (heapUsedMB > 500) {
        log.warn(`High memory usage: ${heapUsedMB.toFixed(2)}MB`);
      }
    }, 60000); // Every minute
  }

  /**
   * Setup health checks
   */
  setupHealthChecks() {
    setInterval(() => {
      const health = this.getHealthStatus();
      
      if (health.status !== 'healthy') {
        log.warn('Health check failed:', health);
      }
    }, 300000); // Every 5 minutes
  }

  /**
   * Start metrics collection
   */
  startMetricsCollection() {
    // Save metrics periodically
    setInterval(() => {
      this.saveMetrics();
      this.cleanupOldMetrics();
    }, 600000); // Every 10 minutes
  }

  /**
   * Record error
   */
  recordError(type, error) {
    const errorRecord = {
      type,
      message: error.message || String(error),
      stack: error.stack,
      timestamp: new Date().toISOString(),
      version: app.getVersion(),
      platform: process.platform
    };

    this.metrics.errors.push(errorRecord);

    // Keep only last 100 errors in memory
    if (this.metrics.errors.length > 100) {
      this.metrics.errors.shift();
    }
  }

  /**
   * Record warning
   */
  recordWarning(warning) {
    const warningRecord = {
      name: warning.name,
      message: warning.message,
      timestamp: new Date().toISOString()
    };

    this.metrics.warnings.push(warningRecord);

    // Keep only last 100 warnings
    if (this.metrics.warnings.length > 100) {
      this.metrics.warnings.shift();
    }
  }

  /**
   * Record performance metric
   */
  recordPerformanceMetric(name, value) {
    const metric = {
      name,
      value,
      timestamp: new Date().toISOString()
    };

    this.metrics.performance.push(metric);

    // Keep only last 1000 metrics
    if (this.metrics.performance.length > 1000) {
      this.metrics.performance.shift();
    }
  }

  /**
   * Record memory metric
   */
  recordMemoryMetric(memoryUsage) {
    const metric = {
      heapUsed: memoryUsage.heapUsed,
      heapTotal: memoryUsage.heapTotal,
      external: memoryUsage.external,
      rss: memoryUsage.rss,
      timestamp: new Date().toISOString()
    };

    this.metrics.memory.push(metric);

    // Keep only last 1000 metrics
    if (this.metrics.memory.length > 1000) {
      this.metrics.memory.shift();
    }
  }

  /**
   * Get health status
   */
  getHealthStatus() {
    const uptime = Date.now() - this.metrics.startTime;
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    // Calculate error rate (errors per hour)
    const recentErrors = this.metrics.errors.filter(e => {
      const errorTime = new Date(e.timestamp).getTime();
      return Date.now() - errorTime < 3600000; // Last hour
    });
    const errorRate = recentErrors.length;

    // Determine health status
    let status = 'healthy';
    const issues = [];

    if (errorRate > 10) {
      status = 'degraded';
      issues.push(`High error rate: ${errorRate} errors/hour`);
    }

    if (memoryUsage.heapUsed > 500 * 1024 * 1024) {
      status = 'degraded';
      issues.push('High memory usage');
    }

    return {
      status,
      uptime,
      version: app.getVersion(),
      platform: process.platform,
      memory: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        rss: memoryUsage.rss
      },
      cpu: cpuUsage,
      errorRate,
      issues,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get system information
   */
  getSystemInfo() {
    return {
      platform: process.platform,
      arch: process.arch,
      version: app.getVersion(),
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      os: {
        type: os.type(),
        release: os.release(),
        totalMemory: os.totalmem(),
        freeMemory: os.freemem(),
        cpus: os.cpus().length
      }
    };
  }

  /**
   * Get metrics summary
   */
  getMetricsSummary() {
    const now = Date.now();
    const lastHour = now - 3600000;
    const last24Hours = now - 86400000;

    return {
      uptime: now - this.metrics.startTime,
      errors: {
        total: this.metrics.errors.length,
        lastHour: this.metrics.errors.filter(e => 
          new Date(e.timestamp).getTime() > lastHour
        ).length,
        last24Hours: this.metrics.errors.filter(e => 
          new Date(e.timestamp).getTime() > last24Hours
        ).length
      },
      warnings: {
        total: this.metrics.warnings.length,
        lastHour: this.metrics.warnings.filter(w => 
          new Date(w.timestamp).getTime() > lastHour
        ).length
      },
      memory: {
        current: process.memoryUsage(),
        average: this.calculateAverageMemory()
      },
      performance: {
        metrics: this.metrics.performance.length
      }
    };
  }

  /**
   * Calculate average memory usage
   */
  calculateAverageMemory() {
    if (this.metrics.memory.length === 0) {
      return null;
    }

    const sum = this.metrics.memory.reduce((acc, m) => ({
      heapUsed: acc.heapUsed + m.heapUsed,
      heapTotal: acc.heapTotal + m.heapTotal,
      rss: acc.rss + m.rss
    }), { heapUsed: 0, heapTotal: 0, rss: 0 });

    const count = this.metrics.memory.length;

    return {
      heapUsed: sum.heapUsed / count,
      heapTotal: sum.heapTotal / count,
      rss: sum.rss / count
    };
  }

  /**
   * Load metrics from disk
   */
  loadMetrics() {
    try {
      if (fs.existsSync(this.metricsFile)) {
        const data = fs.readFileSync(this.metricsFile, 'utf8');
        const savedMetrics = JSON.parse(data);
        
        // Merge with current metrics
        this.metrics.errors = [...savedMetrics.errors || [], ...this.metrics.errors];
        this.metrics.warnings = [...savedMetrics.warnings || [], ...this.metrics.warnings];
        this.metrics.crashes = [...savedMetrics.crashes || [], ...this.metrics.crashes];
        
        log.info('Metrics loaded from disk');
      }
    } catch (error) {
      log.error('Failed to load metrics:', error);
    }
  }

  /**
   * Save metrics to disk
   */
  saveMetrics() {
    try {
      const data = JSON.stringify(this.metrics, null, 2);
      fs.writeFileSync(this.metricsFile, data);
    } catch (error) {
      log.error('Failed to save metrics:', error);
    }
  }

  /**
   * Cleanup old metrics
   */
  cleanupOldMetrics() {
    const cutoff = Date.now() - this.maxMetricsAge;

    this.metrics.errors = this.metrics.errors.filter(e => 
      new Date(e.timestamp).getTime() > cutoff
    );

    this.metrics.warnings = this.metrics.warnings.filter(w => 
      new Date(w.timestamp).getTime() > cutoff
    );

    this.metrics.performance = this.metrics.performance.filter(p => 
      new Date(p.timestamp).getTime() > cutoff
    );

    this.metrics.memory = this.metrics.memory.filter(m => 
      new Date(m.timestamp).getTime() > cutoff
    );
  }

  /**
   * Generate monitoring report
   */
  generateReport() {
    return {
      timestamp: new Date().toISOString(),
      health: this.getHealthStatus(),
      system: this.getSystemInfo(),
      metrics: this.getMetricsSummary(),
      recentErrors: this.metrics.errors.slice(-10),
      recentWarnings: this.metrics.warnings.slice(-10)
    };
  }

  /**
   * Export metrics for analysis
   */
  exportMetrics() {
    const exportPath = path.join(
      app.getPath('userData'),
      `metrics-export-${Date.now()}.json`
    );

    const exportData = {
      ...this.generateReport(),
      fullMetrics: this.metrics
    };

    fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2));
    log.info(`Metrics exported to: ${exportPath}`);
    
    return exportPath;
  }
}

export default ProductionMonitor;

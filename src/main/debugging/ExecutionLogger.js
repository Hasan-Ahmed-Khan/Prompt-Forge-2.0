/**
 * Execution Logger
 * Comprehensive logging system for workflow execution
 */

const fs = require('fs');
const path = require('path');

class ExecutionLogger {
  constructor(options = {}) {
    this.logsDir = options.logsDir || path.join(process.cwd(), 'logs');
    this.maxLogSize = options.maxLogSize || 10 * 1024 * 1024; // 10MB
    this.maxLogFiles = options.maxLogFiles || 10;
    this.logLevel = options.logLevel || 'info';
    this.enableConsole = options.enableConsole !== false;
    this.currentLogFile = null;
    this.logBuffer = [];
    this.flushInterval = options.flushInterval || 5000; // 5 seconds
    
    this.ensureLogsDirectory();
    this.startFlushTimer();
  }

  /**
   * Ensure logs directory exists
   */
  ensureLogsDirectory() {
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
  }

  /**
   * Get current log file path
   */
  getCurrentLogFile() {
    if (!this.currentLogFile) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      this.currentLogFile = path.join(this.logsDir, `execution-${timestamp}.log`);
    }

    // Check if log file is too large
    if (fs.existsSync(this.currentLogFile)) {
      const stats = fs.statSync(this.currentLogFile);
      if (stats.size >= this.maxLogSize) {
        this.rotateLogFile();
      }
    }

    return this.currentLogFile;
  }

  /**
   * Rotate log file
   */
  rotateLogFile() {
    this.currentLogFile = null;
    this.cleanupOldLogs();
  }

  /**
   * Clean up old log files
   */
  cleanupOldLogs() {
    const files = fs.readdirSync(this.logsDir)
      .filter(f => f.startsWith('execution-') && f.endsWith('.log'))
      .map(f => ({
        name: f,
        path: path.join(this.logsDir, f),
        time: fs.statSync(path.join(this.logsDir, f)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    // Remove old files
    if (files.length > this.maxLogFiles) {
      files.slice(this.maxLogFiles).forEach(file => {
        try {
          fs.unlinkSync(file.path);
        } catch (error) {
          console.error('Failed to delete old log file:', error);
        }
      });
    }
  }

  /**
   * Log execution start
   */
  logExecutionStart(promptId, workflow, options = {}) {
    this.log('info', 'execution-start', {
      promptId,
      workflowNodeCount: Object.keys(workflow).length,
      options,
      timestamp: Date.now(),
    });
  }

  /**
   * Log node execution
   */
  logNodeExecution(promptId, nodeId, nodeType, inputs, outputs, duration) {
    this.log('debug', 'node-execution', {
      promptId,
      nodeId,
      nodeType,
      inputs: this.sanitizeData(inputs),
      outputs: this.sanitizeData(outputs),
      duration,
      timestamp: Date.now(),
    });
  }

  /**
   * Log node error
   */
  logNodeError(promptId, nodeId, nodeType, error) {
    this.log('error', 'node-error', {
      promptId,
      nodeId,
      nodeType,
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code,
      },
      timestamp: Date.now(),
    });
  }

  /**
   * Log execution complete
   */
  logExecutionComplete(promptId, results, duration) {
    this.log('info', 'execution-complete', {
      promptId,
      resultCount: results.length,
      duration,
      timestamp: Date.now(),
    });
  }

  /**
   * Log execution error
   */
  logExecutionError(promptId, error) {
    this.log('error', 'execution-error', {
      promptId,
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code,
      },
      timestamp: Date.now(),
    });
  }

  /**
   * Log resource usage
   */
  logResourceUsage(promptId, resources) {
    this.log('debug', 'resource-usage', {
      promptId,
      resources,
      timestamp: Date.now(),
    });
  }

  /**
   * Log model loading
   */
  logModelLoading(modelId, modelPath, duration) {
    this.log('info', 'model-loading', {
      modelId,
      modelPath,
      duration,
      timestamp: Date.now(),
    });
  }

  /**
   * Log model unloading
   */
  logModelUnloading(modelId, reason) {
    this.log('info', 'model-unloading', {
      modelId,
      reason,
      timestamp: Date.now(),
    });
  }

  /**
   * Log cache hit/miss
   */
  logCacheEvent(promptId, nodeId, hit, cacheKey) {
    this.log('debug', 'cache-event', {
      promptId,
      nodeId,
      hit,
      cacheKey,
      timestamp: Date.now(),
    });
  }

  /**
   * Generic log method
   */
  log(level, event, data) {
    if (!this.shouldLog(level)) {
      return;
    }

    const logEntry = {
      level,
      event,
      data,
      timestamp: new Date().toISOString(),
    };

    // Add to buffer
    this.logBuffer.push(logEntry);

    // Console output
    if (this.enableConsole) {
      const message = `[${logEntry.timestamp}] [${level.toUpperCase()}] ${event}`;
      switch (level) {
        case 'error':
          console.error(message, data);
          break;
        case 'warn':
          console.warn(message, data);
          break;
        case 'debug':
          console.debug(message, data);
          break;
        default:
          console.log(message, data);
      }
    }

    // Flush if buffer is large
    if (this.logBuffer.length >= 100) {
      this.flush();
    }
  }

  /**
   * Check if should log based on level
   */
  shouldLog(level) {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex >= currentLevelIndex;
  }

  /**
   * Flush log buffer to file
   */
  flush() {
    if (this.logBuffer.length === 0) {
      return;
    }

    try {
      const logFile = this.getCurrentLogFile();
      const logLines = this.logBuffer.map(entry => JSON.stringify(entry)).join('\n') + '\n';
      
      fs.appendFileSync(logFile, logLines);
      this.logBuffer = [];
    } catch (error) {
      console.error('Failed to flush logs:', error);
    }
  }

  /**
   * Start flush timer
   */
  startFlushTimer() {
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  /**
   * Stop flush timer
   */
  stopFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Sanitize data for logging (remove large binary data)
   */
  sanitizeData(data) {
    if (!data) return data;

    if (Buffer.isBuffer(data)) {
      return `<Buffer ${data.length} bytes>`;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeData(item));
    }

    if (typeof data === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(data)) {
        sanitized[key] = this.sanitizeData(value);
      }
      return sanitized;
    }

    return data;
  }

  /**
   * Get logs for a specific execution
   */
  getExecutionLogs(promptId, limit = 1000) {
    const logs = [];
    const files = fs.readdirSync(this.logsDir)
      .filter(f => f.startsWith('execution-') && f.endsWith('.log'))
      .map(f => path.join(this.logsDir, f))
      .sort((a, b) => {
        return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
      });

    for (const file of files) {
      try {
        const content = fs.readFileSync(file, 'utf8');
        const lines = content.split('\n').filter(line => line.trim());
        
        for (const line of lines) {
          try {
            const entry = JSON.parse(line);
            if (entry.data && entry.data.promptId === promptId) {
              logs.push(entry);
              if (logs.length >= limit) {
                return logs;
              }
            }
          } catch (error) {
            // Skip invalid JSON lines
          }
        }
      } catch (error) {
        console.error('Failed to read log file:', error);
      }
    }

    return logs;
  }

  /**
   * Get recent logs
   */
  getRecentLogs(limit = 100) {
    const logs = [];
    const files = fs.readdirSync(this.logsDir)
      .filter(f => f.startsWith('execution-') && f.endsWith('.log'))
      .map(f => path.join(this.logsDir, f))
      .sort((a, b) => {
        return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
      });

    for (const file of files) {
      try {
        const content = fs.readFileSync(file, 'utf8');
        const lines = content.split('\n').filter(line => line.trim());
        
        for (let i = lines.length - 1; i >= 0; i--) {
          try {
            const entry = JSON.parse(lines[i]);
            logs.unshift(entry);
            if (logs.length >= limit) {
              return logs;
            }
          } catch (error) {
            // Skip invalid JSON lines
          }
        }
      } catch (error) {
        console.error('Failed to read log file:', error);
      }
    }

    return logs;
  }

  /**
   * Search logs
   */
  searchLogs(query, options = {}) {
    const { level, event, startTime, endTime, limit = 1000 } = options;
    const logs = [];
    const files = fs.readdirSync(this.logsDir)
      .filter(f => f.startsWith('execution-') && f.endsWith('.log'))
      .map(f => path.join(this.logsDir, f))
      .sort((a, b) => {
        return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
      });

    for (const file of files) {
      try {
        const content = fs.readFileSync(file, 'utf8');
        const lines = content.split('\n').filter(line => line.trim());
        
        for (const line of lines) {
          try {
            const entry = JSON.parse(line);
            
            // Apply filters
            if (level && entry.level !== level) continue;
            if (event && entry.event !== event) continue;
            if (startTime && entry.data.timestamp < startTime) continue;
            if (endTime && entry.data.timestamp > endTime) continue;
            
            // Search in data
            const entryStr = JSON.stringify(entry).toLowerCase();
            if (query && !entryStr.includes(query.toLowerCase())) continue;
            
            logs.push(entry);
            if (logs.length >= limit) {
              return logs;
            }
          } catch (error) {
            // Skip invalid JSON lines
          }
        }
      } catch (error) {
        console.error('Failed to read log file:', error);
      }
    }

    return logs;
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    const files = fs.readdirSync(this.logsDir)
      .filter(f => f.startsWith('execution-') && f.endsWith('.log'));

    for (const file of files) {
      try {
        fs.unlinkSync(path.join(this.logsDir, file));
      } catch (error) {
        console.error('Failed to delete log file:', error);
      }
    }

    this.currentLogFile = null;
    this.logBuffer = [];
  }

  /**
   * Cleanup
   */
  cleanup() {
    this.stopFlushTimer();
    this.flush();
  }
}

module.exports = ExecutionLogger;

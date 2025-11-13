const fs = require('fs');
const path = require('path');
const { app } = require('electron');

/**
 * Centralized logging system with configurable log levels
 */
class Logger {
  constructor(options = {}) {
    this.logDir = options.logDir || path.join(app.getPath('userData'), 'logs');
    this.logLevel = options.logLevel || 'info';
    this.maxLogFiles = options.maxLogFiles || 10;
    this.maxLogSize = options.maxLogSize || 10 * 1024 * 1024; // 10MB
    this.enableConsole = options.enableConsole !== false;
    this.enableFile = options.enableFile !== false;
    
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3,
      trace: 4
    };

    this.currentLogFile = null;
    this.currentLogStream = null;
    
    this.ensureLogDirectory();
    this.initializeLogFile();
    this.cleanOldLogs();
  }

  /**
   * Ensure log directory exists
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  /**
   * Initialize log file
   */
  initializeLogFile() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.currentLogFile = path.join(this.logDir, `app-${timestamp}.log`);
    
    if (this.enableFile) {
      this.currentLogStream = fs.createWriteStream(this.currentLogFile, { flags: 'a' });
    }
  }

  /**
   * Clean old log files
   */
  cleanOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir)
        .filter(f => f.startsWith('app-') && f.endsWith('.log'))
        .map(f => ({
          name: f,
          path: path.join(this.logDir, f),
          time: fs.statSync(path.join(this.logDir, f)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      // Keep only the most recent files
      if (files.length > this.maxLogFiles) {
        const toDelete = files.slice(this.maxLogFiles);
        toDelete.forEach(file => {
          try {
            fs.unlinkSync(file.path);
          } catch (error) {
            console.error(`Failed to delete old log file: ${file.name}`, error);
          }
        });
      }
    } catch (error) {
      console.error('Failed to clean old logs:', error);
    }
  }

  /**
   * Check if log file needs rotation
   */
  checkLogRotation() {
    if (!this.currentLogFile || !fs.existsSync(this.currentLogFile)) {
      return;
    }

    const stats = fs.statSync(this.currentLogFile);
    if (stats.size >= this.maxLogSize) {
      this.rotateLog();
    }
  }

  /**
   * Rotate log file
   */
  rotateLog() {
    if (this.currentLogStream) {
      this.currentLogStream.end();
    }
    
    this.initializeLogFile();
    this.cleanOldLogs();
  }

  /**
   * Format log message
   */
  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  /**
   * Write log entry
   */
  writeLog(level, message, meta = {}) {
    // Check log level
    if (this.levels[level] > this.levels[this.logLevel]) {
      return;
    }

    const formattedMessage = this.formatMessage(level, message, meta);

    // Console output
    if (this.enableConsole) {
      const consoleMethod = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log';
      console[consoleMethod](formattedMessage);
    }

    // File output
    if (this.enableFile && this.currentLogStream) {
      this.checkLogRotation();
      this.currentLogStream.write(formattedMessage + '\n');
    }
  }

  /**
   * Log error
   */
  error(message, meta = {}) {
    if (meta instanceof Error) {
      meta = {
        error: meta.message,
        stack: meta.stack
      };
    }
    this.writeLog('error', message, meta);
  }

  /**
   * Log warning
   */
  warn(message, meta = {}) {
    this.writeLog('warn', message, meta);
  }

  /**
   * Log info
   */
  info(message, meta = {}) {
    this.writeLog('info', message, meta);
  }

  /**
   * Log debug
   */
  debug(message, meta = {}) {
    this.writeLog('debug', message, meta);
  }

  /**
   * Log trace
   */
  trace(message, meta = {}) {
    this.writeLog('trace', message, meta);
  }

  /**
   * Set log level
   */
  setLogLevel(level) {
    if (this.levels.hasOwnProperty(level)) {
      this.logLevel = level;
      this.info(`Log level changed to: ${level}`);
    } else {
      this.warn(`Invalid log level: ${level}`);
    }
  }

  /**
   * Get current log level
   */
  getLogLevel() {
    return this.logLevel;
  }

  /**
   * Get log files
   */
  getLogFiles() {
    try {
      return fs.readdirSync(this.logDir)
        .filter(f => f.startsWith('app-') && f.endsWith('.log'))
        .map(f => ({
          name: f,
          path: path.join(this.logDir, f),
          size: fs.statSync(path.join(this.logDir, f)).size,
          created: fs.statSync(path.join(this.logDir, f)).birthtime,
          modified: fs.statSync(path.join(this.logDir, f)).mtime
        }))
        .sort((a, b) => b.modified - a.modified);
    } catch (error) {
      this.error('Failed to get log files', error);
      return [];
    }
  }

  /**
   * Read log file
   */
  readLogFile(filename) {
    try {
      const filePath = path.join(this.logDir, filename);
      if (!fs.existsSync(filePath)) {
        throw new Error('Log file not found');
      }
      return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      this.error('Failed to read log file', error);
      throw error;
    }
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    try {
      const files = fs.readdirSync(this.logDir)
        .filter(f => f.startsWith('app-') && f.endsWith('.log'));
      
      files.forEach(f => {
        const filePath = path.join(this.logDir, f);
        if (filePath !== this.currentLogFile) {
          fs.unlinkSync(filePath);
        }
      });

      this.info('Logs cleared');
      return { success: true, cleared: files.length - 1 };
    } catch (error) {
      this.error('Failed to clear logs', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Close logger
   */
  close() {
    if (this.currentLogStream) {
      this.currentLogStream.end();
      this.currentLogStream = null;
    }
  }
}

// Create singleton instance
let loggerInstance = null;

function getLogger(options) {
  if (!loggerInstance) {
    loggerInstance = new Logger(options);
  }
  return loggerInstance;
}

module.exports = Logger;
module.exports.getLogger = getLogger;

const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * Error reporting and crash analytics with user consent
 */
class ErrorReporter {
  constructor(logger, options = {}) {
    this.logger = logger;
    this.crashDir = options.crashDir || path.join(app.getPath('userData'), 'crashes');
    this.enabled = options.enabled !== false;
    this.userConsent = options.userConsent || false;
    this.maxCrashReports = options.maxCrashReports || 20;
    this.errorQueue = [];
    this.crashHandlers = [];
    
    this.ensureCrashDirectory();
    this.setupCrashHandlers();
  }

  /**
   * Ensure crash directory exists
   */
  ensureCrashDirectory() {
    if (!fs.existsSync(this.crashDir)) {
      fs.mkdirSync(this.crashDir, { recursive: true });
    }
  }

  /**
   * Setup crash handlers
   */
  setupCrashHandlers() {
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      this.reportCrash('uncaughtException', error);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      this.reportCrash('unhandledRejection', reason);
    });

    // Handle renderer process crashes
    app.on('render-process-gone', (event, webContents, details) => {
      this.reportCrash('renderProcessGone', {
        reason: details.reason,
        exitCode: details.exitCode
      });
    });

    // Handle child process errors
    app.on('child-process-gone', (event, details) => {
      this.reportCrash('childProcessGone', {
        type: details.type,
        reason: details.reason,
        exitCode: details.exitCode,
        name: details.name
      });
    });
  }

  /**
   * Set user consent for error reporting
   */
  setUserConsent(consent) {
    this.userConsent = consent;
    this.logger.info(`Error reporting consent: ${consent}`);
  }

  /**
   * Get user consent status
   */
  getUserConsent() {
    return this.userConsent;
  }

  /**
   * Report error
   */
  reportError(error, context = {}) {
    if (!this.enabled || !this.userConsent) {
      return;
    }

    const errorReport = {
      timestamp: Date.now(),
      type: 'error',
      message: error.message || String(error),
      stack: error.stack || null,
      context: context,
      system: this.getSystemInfo()
    };

    this.errorQueue.push(errorReport);
    this.logger.error('Error reported', errorReport);

    // Save error report
    this.saveErrorReport(errorReport);
  }

  /**
   * Report crash
   */
  reportCrash(type, error) {
    const crashReport = {
      timestamp: Date.now(),
      type: 'crash',
      crashType: type,
      message: error.message || String(error),
      stack: error.stack || null,
      system: this.getSystemInfo(),
      app: this.getAppInfo()
    };

    this.logger.error(`Crash reported: ${type}`, crashReport);

    // Save crash report
    this.saveCrashReport(crashReport);

    // Notify crash handlers
    this.crashHandlers.forEach(handler => {
      try {
        handler(crashReport);
      } catch (err) {
        this.logger.error('Crash handler failed', err);
      }
    });
  }

  /**
   * Get system information
   */
  getSystemInfo() {
    return {
      platform: process.platform,
      arch: process.arch,
      version: os.release(),
      cpus: os.cpus().length,
      memory: os.totalmem(),
      freeMemory: os.freemem(),
      uptime: os.uptime(),
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome
    };
  }

  /**
   * Get app information
   */
  getAppInfo() {
    return {
      name: app.getName(),
      version: app.getVersion(),
      path: app.getAppPath(),
      locale: app.getLocale()
    };
  }

  /**
   * Save error report
   */
  saveErrorReport(report) {
    try {
      const filename = `error-${report.timestamp}.json`;
      const filepath = path.join(this.crashDir, filename);
      fs.writeFileSync(filepath, JSON.stringify(report, null, 2));
      this.cleanOldReports();
    } catch (error) {
      this.logger.error('Failed to save error report', error);
    }
  }

  /**
   * Save crash report
   */
  saveCrashReport(report) {
    try {
      const filename = `crash-${report.timestamp}.json`;
      const filepath = path.join(this.crashDir, filename);
      fs.writeFileSync(filepath, JSON.stringify(report, null, 2));
      this.cleanOldReports();
    } catch (error) {
      this.logger.error('Failed to save crash report', error);
    }
  }

  /**
   * Clean old reports
   */
  cleanOldReports() {
    try {
      const files = fs.readdirSync(this.crashDir)
        .filter(f => f.endsWith('.json'))
        .map(f => ({
          name: f,
          path: path.join(this.crashDir, f),
          time: fs.statSync(path.join(this.crashDir, f)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      if (files.length > this.maxCrashReports) {
        const toDelete = files.slice(this.maxCrashReports);
        toDelete.forEach(file => {
          try {
            fs.unlinkSync(file.path);
          } catch (error) {
            this.logger.error(`Failed to delete old report: ${file.name}`, error);
          }
        });
      }
    } catch (error) {
      this.logger.error('Failed to clean old reports', error);
    }
  }

  /**
   * Get crash reports
   */
  getCrashReports() {
    try {
      return fs.readdirSync(this.crashDir)
        .filter(f => f.startsWith('crash-') && f.endsWith('.json'))
        .map(f => ({
          name: f,
          path: path.join(this.crashDir, f),
          size: fs.statSync(path.join(this.crashDir, f)).size,
          created: fs.statSync(path.join(this.crashDir, f)).birthtime
        }))
        .sort((a, b) => b.created - a.created);
    } catch (error) {
      this.logger.error('Failed to get crash reports', error);
      return [];
    }
  }

  /**
   * Get error reports
   */
  getErrorReports() {
    try {
      return fs.readdirSync(this.crashDir)
        .filter(f => f.startsWith('error-') && f.endsWith('.json'))
        .map(f => ({
          name: f,
          path: path.join(this.crashDir, f),
          size: fs.statSync(path.join(this.crashDir, f)).size,
          created: fs.statSync(path.join(this.crashDir, f)).birthtime
        }))
        .sort((a, b) => b.created - a.created);
    } catch (error) {
      this.logger.error('Failed to get error reports', error);
      return [];
    }
  }

  /**
   * Read crash report
   */
  readCrashReport(filename) {
    try {
      const filepath = path.join(this.crashDir, filename);
      if (!fs.existsSync(filepath)) {
        throw new Error('Crash report not found');
      }
      return JSON.parse(fs.readFileSync(filepath, 'utf8'));
    } catch (error) {
      this.logger.error('Failed to read crash report', error);
      throw error;
    }
  }

  /**
   * Delete crash report
   */
  deleteCrashReport(filename) {
    try {
      const filepath = path.join(this.crashDir, filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error('Failed to delete crash report', error);
      return false;
    }
  }

  /**
   * Clear all reports
   */
  clearAllReports() {
    try {
      const files = fs.readdirSync(this.crashDir)
        .filter(f => f.endsWith('.json'));
      
      files.forEach(f => {
        fs.unlinkSync(path.join(this.crashDir, f));
      });

      this.logger.info('All crash reports cleared');
      return { success: true, cleared: files.length };
    } catch (error) {
      this.logger.error('Failed to clear reports', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Register crash handler
   */
  onCrash(handler) {
    this.crashHandlers.push(handler);
  }

  /**
   * Get statistics
   */
  getStatistics() {
    const crashReports = this.getCrashReports();
    const errorReports = this.getErrorReports();

    return {
      totalCrashes: crashReports.length,
      totalErrors: errorReports.length,
      recentCrashes: crashReports.slice(0, 5),
      recentErrors: errorReports.slice(0, 5),
      userConsent: this.userConsent,
      enabled: this.enabled
    };
  }
}

module.exports = ErrorReporter;

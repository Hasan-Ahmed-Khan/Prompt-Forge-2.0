/**
 * Auto-Updater Service
 * Handles automatic application updates with signature verification
 */

const { autoUpdater } = require('electron-updater');
const { app, dialog, BrowserWindow } = require('electron');
const log = require('electron-log');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class AutoUpdaterService {
  constructor() {
    this.updateCheckInterval = null;
    this.updateAvailable = false;
    this.updateInfo = null;
    this.downloadProgress = 0;
    this.isChecking = false;
    this.isDownloading = false;
    
    // Configure logger
    log.transports.file.level = 'info';
    autoUpdater.logger = log;
    
    // Configure auto-updater
    this.configureAutoUpdater();
    
    // Set up event listeners
    this.setupEventListeners();
  }
  
  /**
   * Configure auto-updater settings
   */
  configureAutoUpdater() {
    // Allow prerelease versions in development
    autoUpdater.allowPrerelease = app.isPackaged ? false : true;
    
    // Allow downgrade (for testing)
    autoUpdater.allowDowngrade = !app.isPackaged;
    
    // Auto-download updates
    autoUpdater.autoDownload = false;
    
    // Auto-install on app quit
    autoUpdater.autoInstallOnAppQuit = true;
    
    // Update feed URL (GitHub releases)
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: 'promptforge',
      repo: 'promptforge',
      private: false
    });
    
    log.info('Auto-updater configured');
  }
  
  /**
   * Set up event listeners
   */
  setupEventListeners() {
    // Checking for update
    autoUpdater.on('checking-for-update', () => {
      this.isChecking = true;
      log.info('Checking for updates...');
      this.notifyRenderer('update-checking');
    });
    
    // Update available
    autoUpdater.on('update-available', (info) => {
      this.isChecking = false;
      this.updateAvailable = true;
      this.updateInfo = info;
      log.info('Update available:', info);
      this.notifyRenderer('update-available', info);
      this.showUpdateAvailableDialog(info);
    });
    
    // Update not available
    autoUpdater.on('update-not-available', (info) => {
      this.isChecking = false;
      this.updateAvailable = false;
      log.info('Update not available:', info);
      this.notifyRenderer('update-not-available', info);
    });
    
    // Download progress
    autoUpdater.on('download-progress', (progressObj) => {
      this.downloadProgress = progressObj.percent;
      log.info(`Download progress: ${progressObj.percent}%`);
      this.notifyRenderer('update-download-progress', progressObj);
    });
    
    // Update downloaded
    autoUpdater.on('update-downloaded', (info) => {
      this.isDownloading = false;
      log.info('Update downloaded:', info);
      this.notifyRenderer('update-downloaded', info);
      this.showUpdateDownloadedDialog(info);
    });
    
    // Error
    autoUpdater.on('error', (error) => {
      this.isChecking = false;
      this.isDownloading = false;
      log.error('Update error:', error);
      this.notifyRenderer('update-error', { message: error.message });
      
      // Show error dialog only if user initiated the check
      if (this.userInitiated) {
        this.showUpdateErrorDialog(error);
        this.userInitiated = false;
      }
    });
  }
  
  /**
   * Check for updates
   * @param {boolean} userInitiated - Whether the check was initiated by user
   */
  async checkForUpdates(userInitiated = false) {
    if (this.isChecking || this.isDownloading) {
      log.info('Update check already in progress');
      return;
    }
    
    this.userInitiated = userInitiated;
    
    try {
      log.info('Checking for updates...');
      const result = await autoUpdater.checkForUpdates();
      return result;
    } catch (error) {
      log.error('Failed to check for updates:', error);
      throw error;
    }
  }
  
  /**
   * Download update
   */
  async downloadUpdate() {
    if (!this.updateAvailable) {
      log.warn('No update available to download');
      return;
    }
    
    if (this.isDownloading) {
      log.info('Download already in progress');
      return;
    }
    
    try {
      this.isDownloading = true;
      log.info('Downloading update...');
      await autoUpdater.downloadUpdate();
    } catch (error) {
      this.isDownloading = false;
      log.error('Failed to download update:', error);
      throw error;
    }
  }
  
  /**
   * Install update and restart
   */
  quitAndInstall() {
    log.info('Quitting and installing update...');
    autoUpdater.quitAndInstall(false, true);
  }
  
  /**
   * Start automatic update checks
   * @param {number} intervalHours - Check interval in hours
   */
  startAutoCheck(intervalHours = 24) {
    if (this.updateCheckInterval) {
      clearInterval(this.updateCheckInterval);
    }
    
    // Check immediately
    this.checkForUpdates(false);
    
    // Set up periodic checks
    const intervalMs = intervalHours * 60 * 60 * 1000;
    this.updateCheckInterval = setInterval(() => {
      this.checkForUpdates(false);
    }, intervalMs);
    
    log.info(`Auto-update checks started (every ${intervalHours} hours)`);
  }
  
  /**
   * Stop automatic update checks
   */
  stopAutoCheck() {
    if (this.updateCheckInterval) {
      clearInterval(this.updateCheckInterval);
      this.updateCheckInterval = null;
      log.info('Auto-update checks stopped');
    }
  }
  
  /**
   * Show update available dialog
   */
  showUpdateAvailableDialog(info) {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow) return;
    
    const releaseNotes = this.formatReleaseNotes(info.releaseNotes);
    
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Available',
      message: `A new version of PromptForge is available!`,
      detail: `Version ${info.version} is now available (you have ${app.getVersion()}).\n\n${releaseNotes}\n\nWould you like to download it now?`,
      buttons: ['Download', 'Later', 'Skip This Version'],
      defaultId: 0,
      cancelId: 1
    }).then(result => {
      if (result.response === 0) {
        // Download
        this.downloadUpdate();
      } else if (result.response === 2) {
        // Skip this version
        this.skipVersion(info.version);
      }
    });
  }
  
  /**
   * Show update downloaded dialog
   */
  showUpdateDownloadedDialog(info) {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow) return;
    
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'Update downloaded successfully!',
      detail: `Version ${info.version} has been downloaded and is ready to install.\n\nWould you like to restart and install now?`,
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      cancelId: 1
    }).then(result => {
      if (result.response === 0) {
        this.quitAndInstall();
      }
    });
  }
  
  /**
   * Show update error dialog
   */
  showUpdateErrorDialog(error) {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (!mainWindow) return;
    
    dialog.showMessageBox(mainWindow, {
      type: 'error',
      title: 'Update Error',
      message: 'Failed to check for updates',
      detail: error.message,
      buttons: ['OK']
    });
  }
  
  /**
   * Format release notes for display
   */
  formatReleaseNotes(notes) {
    if (!notes) return 'No release notes available.';
    
    // Remove HTML tags if present
    let formatted = notes.replace(/<[^>]*>/g, '');
    
    // Limit length
    if (formatted.length > 300) {
      formatted = formatted.substring(0, 300) + '...';
    }
    
    return formatted;
  }
  
  /**
   * Skip a specific version
   */
  skipVersion(version) {
    const configPath = path.join(app.getPath('userData'), 'update-config.json');
    
    try {
      let config = {};
      if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      }
      
      config.skippedVersion = version;
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
      
      log.info(`Version ${version} skipped`);
    } catch (error) {
      log.error('Failed to save skipped version:', error);
    }
  }
  
  /**
   * Check if version is skipped
   */
  isVersionSkipped(version) {
    const configPath = path.join(app.getPath('userData'), 'update-config.json');
    
    try {
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        return config.skippedVersion === version;
      }
    } catch (error) {
      log.error('Failed to read skipped version:', error);
    }
    
    return false;
  }
  
  /**
   * Notify renderer process
   */
  notifyRenderer(event, data = {}) {
    const windows = BrowserWindow.getAllWindows();
    windows.forEach(window => {
      window.webContents.send('auto-updater', { event, data });
    });
  }
  
  /**
   * Get current update status
   */
  getStatus() {
    return {
      isChecking: this.isChecking,
      isDownloading: this.isDownloading,
      updateAvailable: this.updateAvailable,
      updateInfo: this.updateInfo,
      downloadProgress: this.downloadProgress,
      currentVersion: app.getVersion()
    };
  }
  
  /**
   * Verify update signature (additional security)
   */
  async verifyUpdateSignature(filePath, signature) {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      
      // Compare with provided signature
      return hash === signature;
    } catch (error) {
      log.error('Failed to verify update signature:', error);
      return false;
    }
  }
  
  /**
   * Create backup before update
   */
  async createBackup() {
    const backupDir = path.join(app.getPath('userData'), 'backups');
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const backupPath = path.join(backupDir, `backup-${timestamp}`);
    
    try {
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }
      
      // Copy important user data
      const userDataPath = app.getPath('userData');
      const filesToBackup = [
        'config.json',
        'sessions.db',
        'models.json',
        'workflows'
      ];
      
      fs.mkdirSync(backupPath, { recursive: true });
      
      for (const file of filesToBackup) {
        const sourcePath = path.join(userDataPath, file);
        const destPath = path.join(backupPath, file);
        
        if (fs.existsSync(sourcePath)) {
          if (fs.statSync(sourcePath).isDirectory()) {
            this.copyDirectory(sourcePath, destPath);
          } else {
            fs.copyFileSync(sourcePath, destPath);
          }
        }
      }
      
      log.info(`Backup created at: ${backupPath}`);
      return backupPath;
    } catch (error) {
      log.error('Failed to create backup:', error);
      throw error;
    }
  }
  
  /**
   * Restore from backup
   */
  async restoreBackup(backupPath) {
    try {
      const userDataPath = app.getPath('userData');
      
      if (!fs.existsSync(backupPath)) {
        throw new Error('Backup not found');
      }
      
      const files = fs.readdirSync(backupPath);
      
      for (const file of files) {
        const sourcePath = path.join(backupPath, file);
        const destPath = path.join(userDataPath, file);
        
        if (fs.statSync(sourcePath).isDirectory()) {
          this.copyDirectory(sourcePath, destPath);
        } else {
          fs.copyFileSync(sourcePath, destPath);
        }
      }
      
      log.info(`Backup restored from: ${backupPath}`);
    } catch (error) {
      log.error('Failed to restore backup:', error);
      throw error;
    }
  }
  
  /**
   * Copy directory recursively
   */
  copyDirectory(source, destination) {
    if (!fs.existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }
    
    const files = fs.readdirSync(source);
    
    for (const file of files) {
      const sourcePath = path.join(source, file);
      const destPath = path.join(destination, file);
      
      if (fs.statSync(sourcePath).isDirectory()) {
        this.copyDirectory(sourcePath, destPath);
      } else {
        fs.copyFileSync(sourcePath, destPath);
      }
    }
  }
  
  /**
   * Clean up old backups
   */
  cleanupOldBackups(keepCount = 5) {
    const backupDir = path.join(app.getPath('userData'), 'backups');
    
    try {
      if (!fs.existsSync(backupDir)) return;
      
      const backups = fs.readdirSync(backupDir)
        .filter(name => name.startsWith('backup-'))
        .map(name => ({
          name,
          path: path.join(backupDir, name),
          time: fs.statSync(path.join(backupDir, name)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);
      
      // Keep only the most recent backups
      const toDelete = backups.slice(keepCount);
      
      for (const backup of toDelete) {
        fs.rmSync(backup.path, { recursive: true, force: true });
        log.info(`Deleted old backup: ${backup.name}`);
      }
    } catch (error) {
      log.error('Failed to cleanup old backups:', error);
    }
  }
}

// Export singleton instance
let instance = null;

module.exports = {
  getInstance: () => {
    if (!instance) {
      instance = new AutoUpdaterService();
    }
    return instance;
  },
  AutoUpdaterService
};

/**
 * Update Service (Renderer Process)
 * Client-side interface for auto-updater
 */

class UpdateService {
  constructor() {
    this.listeners = new Map();
    this.setupIpcListener();
  }
  
  /**
   * Set up IPC listener for update events
   */
  setupIpcListener() {
    if (window.electron && window.electron.ipcRenderer) {
      window.electron.ipcRenderer.on('auto-updater', (event, { event: updateEvent, data }) => {
        this.emit(updateEvent, data);
      });
    }
  }
  
  /**
   * Check for updates
   * @param {boolean} userInitiated - Whether the check was initiated by user
   */
  async checkForUpdates(userInitiated = false) {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:check', userInitiated);
  }
  
  /**
   * Download update
   */
  async downloadUpdate() {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:download');
  }
  
  /**
   * Install update and restart
   */
  async installUpdate() {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:install');
  }
  
  /**
   * Get update status
   */
  async getStatus() {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:status');
  }
  
  /**
   * Start automatic update checks
   * @param {number} intervalHours - Check interval in hours
   */
  async startAutoCheck(intervalHours = 24) {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:start-auto-check', intervalHours);
  }
  
  /**
   * Stop automatic update checks
   */
  async stopAutoCheck() {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:stop-auto-check');
  }
  
  /**
   * Skip a specific version
   */
  async skipVersion(version) {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:skip-version', version);
  }
  
  /**
   * Create backup before update
   */
  async createBackup() {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:create-backup');
  }
  
  /**
   * Restore from backup
   */
  async restoreBackup(backupPath) {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:restore-backup', backupPath);
  }
  
  /**
   * Cleanup old backups
   */
  async cleanupBackups(keepCount = 5) {
    if (!window.electron) {
      throw new Error('Electron API not available');
    }
    
    return await window.electron.ipcRenderer.invoke('update:cleanup-backups', keepCount);
  }
  
  /**
   * Add event listener
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }
  
  /**
   * Remove event listener
   */
  off(event, callback) {
    if (!this.listeners.has(event)) return;
    
    const callbacks = this.listeners.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }
  
  /**
   * Emit event to listeners
   */
  emit(event, data) {
    if (!this.listeners.has(event)) return;
    
    const callbacks = this.listeners.get(event);
    callbacks.forEach(callback => callback(data));
  }
}

// Export singleton instance
export default new UpdateService();

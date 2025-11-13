/**
 * IPC Handlers for Auto-Updater
 */

const { ipcMain } = require('electron');
const { getInstance: getAutoUpdater } = require('../services/autoUpdater');

/**
 * Register update-related IPC handlers
 */
function registerUpdateHandlers() {
  const autoUpdater = getAutoUpdater();
  
  // Check for updates
  ipcMain.handle('update:check', async (event, userInitiated = false) => {
    try {
      await autoUpdater.checkForUpdates(userInitiated);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Download update
  ipcMain.handle('update:download', async () => {
    try {
      await autoUpdater.downloadUpdate();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Install update
  ipcMain.handle('update:install', () => {
    try {
      autoUpdater.quitAndInstall();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Get update status
  ipcMain.handle('update:status', () => {
    try {
      if (!autoUpdater) {
        return {
          isChecking: false,
          isDownloading: false,
          updateAvailable: false,
          updateInfo: null,
          downloadProgress: 0,
          currentVersion: require('electron').app.getVersion()
        };
      }
      return autoUpdater.getStatus();
    } catch (error) {
      return {
        isChecking: false,
        isDownloading: false,
        updateAvailable: false,
        updateInfo: null,
        downloadProgress: 0,
        currentVersion: require('electron').app.getVersion()
      };
    }
  });
  
  // Start auto-check
  ipcMain.handle('update:start-auto-check', (event, intervalHours = 24) => {
    autoUpdater.startAutoCheck(intervalHours);
    return { success: true };
  });
  
  // Stop auto-check
  ipcMain.handle('update:stop-auto-check', () => {
    autoUpdater.stopAutoCheck();
    return { success: true };
  });
  
  // Skip version
  ipcMain.handle('update:skip-version', (event, version) => {
    autoUpdater.skipVersion(version);
    return { success: true };
  });
  
  // Create backup
  ipcMain.handle('update:create-backup', async () => {
    try {
      const backupPath = await autoUpdater.createBackup();
      return { success: true, backupPath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Restore backup
  ipcMain.handle('update:restore-backup', async (event, backupPath) => {
    try {
      await autoUpdater.restoreBackup(backupPath);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  
  // Cleanup old backups
  ipcMain.handle('update:cleanup-backups', (event, keepCount = 5) => {
    autoUpdater.cleanupOldBackups(keepCount);
    return { success: true };
  });
}

module.exports = { registerUpdateHandlers };

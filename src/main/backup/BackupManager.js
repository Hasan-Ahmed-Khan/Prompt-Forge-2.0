/**
 * Backup Manager
 * Handles automatic backups and restoration
 */

import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import log from 'electron-log';

export class BackupManager {
  constructor() {
    this.backupPath = path.join(app.getPath('userData'), 'backups');
    this.maxBackups = 10;
    this.autoBackupInterval = 24 * 60 * 60 * 1000; // 24 hours
    this.autoBackupTimer = null;
    
    this.ensureBackupDirectory();
  }

  ensureBackupDirectory() {
    if (!fs.existsSync(this.backupPath)) {
      fs.mkdirSync(this.backupPath, { recursive: true });
    }
  }

  /**
   * Start automatic backup schedule
   */
  startAutoBackup() {
    log.info('Starting automatic backup schedule');
    
    // Run initial backup
    this.createBackup().catch(err => {
      log.error('Initial backup failed:', err);
    });

    // Schedule periodic backups
    this.autoBackupTimer = setInterval(() => {
      this.createBackup().catch(err => {
        log.error('Scheduled backup failed:', err);
      });
    }, this.autoBackupInterval);
  }

  /**
   * Stop automatic backup schedule
   */
  stopAutoBackup() {
    if (this.autoBackupTimer) {
      clearInterval(this.autoBackupTimer);
      this.autoBackupTimer = null;
      log.info('Stopped automatic backup schedule');
    }
  }

  /**
   * Create a new backup
   */
  async createBackup() {
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const backupName = `backup-${timestamp}`;
    const backupDir = path.join(this.backupPath, backupName);

    log.info(`Creating backup: ${backupName}`);

    try {
      // Create backup directory
      fs.mkdirSync(backupDir, { recursive: true });

      // Backup database
      await this.backupDatabase(backupDir);

      // Backup workflows
      await this.backupWorkflows(backupDir);

      // Backup settings
      await this.backupSettings(backupDir);

      // Backup presets
      await this.backupPresets(backupDir);

      // Create manifest
      await this.createManifest(backupDir);

      // Cleanup old backups
      await this.cleanupOldBackups();

      log.info(`Backup created successfully: ${backupName}`);
      return backupDir;
    } catch (error) {
      log.error('Backup creation failed:', error);
      
      // Cleanup failed backup
      if (fs.existsSync(backupDir)) {
        fs.rmSync(backupDir, { recursive: true, force: true });
      }
      
      throw error;
    }
  }

  /**
   * Backup database
   */
  async backupDatabase(backupDir) {
    const dbPath = path.join(app.getPath('userData'), 'promptforge.db');
    const backupDbPath = path.join(backupDir, 'promptforge.db');
    
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, backupDbPath);
      log.info('Database backed up');
    }
  }

  /**
   * Backup workflows
   */
  async backupWorkflows(backupDir) {
    const workflowsPath = path.join(app.getPath('userData'), 'workflows');
    const backupWorkflowsPath = path.join(backupDir, 'workflows');
    
    if (fs.existsSync(workflowsPath)) {
      fs.cpSync(workflowsPath, backupWorkflowsPath, { recursive: true });
      log.info('Workflows backed up');
    }
  }

  /**
   * Backup settings
   */
  async backupSettings(backupDir) {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    const backupSettingsPath = path.join(backupDir, 'settings.json');
    
    if (fs.existsSync(settingsPath)) {
      fs.copyFileSync(settingsPath, backupSettingsPath);
      log.info('Settings backed up');
    }
  }

  /**
   * Backup presets
   */
  async backupPresets(backupDir) {
    const presetsPath = path.join(app.getPath('userData'), 'presets');
    const backupPresetsPath = path.join(backupDir, 'presets');
    
    if (fs.existsSync(presetsPath)) {
      fs.cpSync(presetsPath, backupPresetsPath, { recursive: true });
      log.info('Presets backed up');
    }
  }

  /**
   * Create backup manifest
   */
  async createManifest(backupDir) {
    const manifest = {
      version: app.getVersion(),
      timestamp: new Date().toISOString(),
      platform: process.platform,
      contents: {
        database: fs.existsSync(path.join(backupDir, 'promptforge.db')),
        workflows: fs.existsSync(path.join(backupDir, 'workflows')),
        settings: fs.existsSync(path.join(backupDir, 'settings.json')),
        presets: fs.existsSync(path.join(backupDir, 'presets'))
      }
    };

    const manifestPath = path.join(backupDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }

  /**
   * Cleanup old backups
   */
  async cleanupOldBackups() {
    try {
      const backups = fs.readdirSync(this.backupPath)
        .filter(name => name.startsWith('backup-'))
        .map(name => ({
          name,
          path: path.join(this.backupPath, name),
          time: fs.statSync(path.join(this.backupPath, name)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      // Keep only maxBackups most recent backups
      for (let i = this.maxBackups; i < backups.length; i++) {
        log.info(`Removing old backup: ${backups[i].name}`);
        fs.rmSync(backups[i].path, { recursive: true, force: true });
      }
    } catch (error) {
      log.error('Cleanup old backups failed:', error);
    }
  }

  /**
   * List available backups
   */
  listBackups() {
    try {
      const backups = fs.readdirSync(this.backupPath)
        .filter(name => name.startsWith('backup-'))
        .map(name => {
          const backupDir = path.join(this.backupPath, name);
          const manifestPath = path.join(backupDir, 'manifest.json');
          
          let manifest = null;
          if (fs.existsSync(manifestPath)) {
            manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
          }

          return {
            name,
            path: backupDir,
            timestamp: fs.statSync(backupDir).mtime,
            manifest
          };
        })
        .sort((a, b) => b.timestamp - a.timestamp);

      return backups;
    } catch (error) {
      log.error('List backups failed:', error);
      return [];
    }
  }

  /**
   * Restore from backup
   */
  async restoreBackup(backupName) {
    const backupDir = path.join(this.backupPath, backupName);
    
    if (!fs.existsSync(backupDir)) {
      throw new Error('Backup not found');
    }

    log.info(`Restoring from backup: ${backupName}`);

    try {
      // Create backup of current state before restore
      await this.createBackup();

      // Restore database
      await this.restoreDatabase(backupDir);

      // Restore workflows
      await this.restoreWorkflows(backupDir);

      // Restore settings
      await this.restoreSettings(backupDir);

      // Restore presets
      await this.restorePresets(backupDir);

      log.info('Restore completed successfully');
      return true;
    } catch (error) {
      log.error('Restore failed:', error);
      throw error;
    }
  }

  /**
   * Restore database
   */
  async restoreDatabase(backupDir) {
    const backupDbPath = path.join(backupDir, 'promptforge.db');
    const dbPath = path.join(app.getPath('userData'), 'promptforge.db');
    
    if (fs.existsSync(backupDbPath)) {
      fs.copyFileSync(backupDbPath, dbPath);
      log.info('Database restored');
    }
  }

  /**
   * Restore workflows
   */
  async restoreWorkflows(backupDir) {
    const backupWorkflowsPath = path.join(backupDir, 'workflows');
    const workflowsPath = path.join(app.getPath('userData'), 'workflows');
    
    if (fs.existsSync(backupWorkflowsPath)) {
      // Remove existing workflows
      if (fs.existsSync(workflowsPath)) {
        fs.rmSync(workflowsPath, { recursive: true, force: true });
      }
      
      fs.cpSync(backupWorkflowsPath, workflowsPath, { recursive: true });
      log.info('Workflows restored');
    }
  }

  /**
   * Restore settings
   */
  async restoreSettings(backupDir) {
    const backupSettingsPath = path.join(backupDir, 'settings.json');
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    
    if (fs.existsSync(backupSettingsPath)) {
      fs.copyFileSync(backupSettingsPath, settingsPath);
      log.info('Settings restored');
    }
  }

  /**
   * Restore presets
   */
  async restorePresets(backupDir) {
    const backupPresetsPath = path.join(backupDir, 'presets');
    const presetsPath = path.join(app.getPath('userData'), 'presets');
    
    if (fs.existsSync(backupPresetsPath)) {
      // Remove existing presets
      if (fs.existsSync(presetsPath)) {
        fs.rmSync(presetsPath, { recursive: true, force: true });
      }
      
      fs.cpSync(backupPresetsPath, presetsPath, { recursive: true });
      log.info('Presets restored');
    }
  }

  /**
   * Delete a backup
   */
  deleteBackup(backupName) {
    const backupDir = path.join(this.backupPath, backupName);
    
    if (fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true, force: true });
      log.info(`Backup deleted: ${backupName}`);
      return true;
    }
    
    return false;
  }

  /**
   * Get backup size
   */
  getBackupSize(backupName) {
    const backupDir = path.join(this.backupPath, backupName);
    
    if (!fs.existsSync(backupDir)) {
      return 0;
    }

    let totalSize = 0;
    
    const calculateSize = (dirPath) => {
      const files = fs.readdirSync(dirPath);
      
      for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isDirectory()) {
          calculateSize(filePath);
        } else {
          totalSize += stats.size;
        }
      }
    };

    calculateSize(backupDir);
    return totalSize;
  }
}

export default BackupManager;

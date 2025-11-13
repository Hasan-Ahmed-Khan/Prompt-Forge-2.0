import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';

// Mock electron module
vi.mock('electron', () => ({
  app: {
    getPath: (name) => {
      return path.join(os.tmpdir(), 'promptforge-test');
    }
  },
  BrowserWindow: class {},
  ipcMain: { handle: () => {} }
}));

// Import after mocking
const { default: DatabaseManager } = await import('../main/database/DatabaseManager.js');
const { registerMigrations } = await import('../main/database/migrations.js');

describe('DatabaseManager', () => {
  let dbManager;
  let testDbPath;
  let testBackupDir;

  beforeEach(() => {
    // Create temporary directories for testing
    const tempDir = path.join(os.tmpdir(), `promptforge-test-${Date.now()}`);
    testDbPath = path.join(tempDir, 'test.db');
    testBackupDir = path.join(tempDir, 'backups');

    fs.mkdirSync(tempDir, { recursive: true });
    fs.mkdirSync(testBackupDir, { recursive: true });

    dbManager = new DatabaseManager({
      dbPath: testDbPath,
      backupDir: testBackupDir
    });
  });

  afterEach(() => {
    if (dbManager) {
      dbManager.close();
    }

    // Clean up test files
    try {
      const tempDir = path.dirname(testDbPath);
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  });

  describe('Initialization', () => {
    it('should initialize database successfully', async () => {
      registerMigrations(dbManager);
      const result = await dbManager.initialize();
      expect(result).toBe(true);
      expect(dbManager.getDatabase()).toBeTruthy();
    });

    it('should create migrations table', async () => {
      await dbManager.initialize();
      const db = dbManager.getDatabase();
      const result = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='migrations'"
      ).get();
      expect(result).toBeTruthy();
    });

    it('should run all migrations', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      expect(dbManager.currentVersion).toBeGreaterThan(0);
    });
  });

  describe('Migrations', () => {
    it('should track applied migrations', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const db = dbManager.getDatabase();
      const migrations = db.prepare('SELECT * FROM migrations ORDER BY version').all();
      expect(migrations.length).toBeGreaterThan(0);
    });

    it('should not rerun applied migrations', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      const version1 = dbManager.currentVersion;

      // Reinitialize
      await dbManager.initialize();
      const version2 = dbManager.currentVersion;

      expect(version1).toBe(version2);
    });

    it('should create all expected tables', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const db = dbManager.getDatabase();
      const tables = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      ).all();

      const tableNames = tables.map(t => t.name);
      expect(tableNames).toContain('models');
      expect(tableNames).toContain('execution_history');
      expect(tableNames).toContain('workflow_templates');
      expect(tableNames).toContain('user_sessions');
    });
  });

  describe('Backup and Restore', () => {
    it('should create backup successfully', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const result = await dbManager.createBackup('test');
      expect(result.success).toBe(true);
      expect(fs.existsSync(result.path)).toBe(true);
    });

    it('should list backups', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      await dbManager.createBackup('test1');
      await dbManager.createBackup('test2');
      
      const backups = dbManager.listBackups();
      expect(backups.length).toBeGreaterThanOrEqual(2);
    });

    it('should restore from backup', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      // Insert test data
      const db = dbManager.getDatabase();
      db.prepare(`
        INSERT INTO user_preferences (key, value, updated_at)
        VALUES (?, ?, ?)
      `).run('test_key', 'test_value', Date.now());

      // Create backup
      const backup = await dbManager.createBackup('before_change');

      // Modify data
      db.prepare('UPDATE user_preferences SET value = ? WHERE key = ?')
        .run('modified_value', 'test_key');

      // Restore backup
      await dbManager.restoreFromBackup(backup.path);

      // Verify data is restored
      const restored = db.prepare('SELECT value FROM user_preferences WHERE key = ?')
        .get('test_key');
      expect(restored.value).toBe('test_value');
    });

    it('should clean old backups', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      // Create multiple backups
      for (let i = 0; i < 15; i++) {
        await dbManager.createBackup(`test${i}`);
      }

      await dbManager.cleanOldBackups(5);
      
      const backups = dbManager.listBackups();
      expect(backups.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Integrity Checks', () => {
    it('should pass integrity check on healthy database', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const result = await dbManager.checkIntegrity();
      expect(result.success).toBe(true);
    });

    it('should verify backup integrity', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const backup = await dbManager.createBackup('integrity_test');
      const isValid = await dbManager.verifyBackup(backup.path);
      expect(isValid).toBe(true);
    });
  });

  describe('Export and Import', () => {
    it('should export database to JSON', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      // Insert test data
      const db = dbManager.getDatabase();
      db.prepare(`
        INSERT INTO user_preferences (key, value, updated_at)
        VALUES (?, ?, ?)
      `).run('export_test', 'export_value', Date.now());

      const exportPath = path.join(testBackupDir, 'export.json');
      const result = await dbManager.exportToJSON(exportPath);
      
      expect(result.success).toBe(true);
      expect(fs.existsSync(exportPath)).toBe(true);

      // Verify JSON content
      const exportData = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
      expect(exportData.tables).toBeTruthy();
      expect(exportData.version).toBe(dbManager.currentVersion);
    });

    it('should import database from JSON', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      // Insert and export data
      const db = dbManager.getDatabase();
      db.prepare(`
        INSERT INTO user_preferences (key, value, updated_at)
        VALUES (?, ?, ?)
      `).run('import_test', 'import_value', Date.now());

      const exportPath = path.join(testBackupDir, 'import_test.json');
      await dbManager.exportToJSON(exportPath);

      // Clear data
      db.prepare('DELETE FROM user_preferences WHERE key = ?').run('import_test');

      // Import data
      await dbManager.importFromJSON(exportPath);

      // Verify data is imported
      const imported = db.prepare('SELECT value FROM user_preferences WHERE key = ?')
        .get('import_test');
      expect(imported.value).toBe('import_value');
    });
  });

  describe('Statistics and Optimization', () => {
    it('should get database statistics', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const stats = dbManager.getStatistics();
      expect(stats).toBeTruthy();
      expect(stats.version).toBe(dbManager.currentVersion);
      expect(stats.tables).toBeTruthy();
      expect(stats.totalRows).toBeGreaterThanOrEqual(0);
    });

    it('should optimize database', async () => {
      registerMigrations(dbManager);
      await dbManager.initialize();
      
      const result = await dbManager.optimize();
      expect(result.success).toBe(true);
    });
  });
});

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

/**
 * DatabaseManager - Handles SQLite database lifecycle, migrations, backups, and integrity
 */
class DatabaseManager {
  constructor(options = {}) {
    this.dbPath = options.dbPath || path.join(app.getPath('userData'), 'promptforge.db');
    this.backupDir = options.backupDir || path.join(app.getPath('userData'), 'backups');
    this.db = null;
    this.currentVersion = 0;
    this.migrations = [];
    
    // Ensure directories exist
    this.ensureDirectories();
  }

  /**
   * Ensure required directories exist
   */
  ensureDirectories() {
    const dbDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  /**
   * Initialize database connection and run migrations
   */
  async initialize() {
    try {
      // Open database connection
      this.db = new Database(this.dbPath, { verbose: console.log });
      
      // Enable WAL mode for better concurrency
      this.db.pragma('journal_mode = WAL');
      
      // Enable foreign keys
      this.db.pragma('foreign_keys = ON');
      
      // Create migrations table if it doesn't exist
      this.createMigrationsTable();
      
      // Get current version
      this.currentVersion = this.getCurrentVersion();
      
      // Run pending migrations
      await this.runMigrations();
      
      console.log(`Database initialized at version ${this.currentVersion}`);
      return true;
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  /**
   * Create migrations tracking table
   */
  createMigrationsTable() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL,
        checksum TEXT NOT NULL
      )
    `);
  }

  /**
   * Get current database version
   */
  getCurrentVersion() {
    const result = this.db.prepare('SELECT MAX(version) as version FROM migrations').get();
    return result.version || 0;
  }

  /**
   * Register a migration
   */
  registerMigration(version, name, up, down, checksum) {
    this.migrations.push({ version, name, up, down, checksum });
    this.migrations.sort((a, b) => a.version - b.version);
  }

  /**
   * Run pending migrations
   */
  async runMigrations() {
    const pendingMigrations = this.migrations.filter(m => m.version > this.currentVersion);
    
    if (pendingMigrations.length === 0) {
      console.log('No pending migrations');
      return;
    }

    console.log(`Running ${pendingMigrations.length} pending migrations...`);

    for (const migration of pendingMigrations) {
      try {
        console.log(`Applying migration ${migration.version}: ${migration.name}`);
        
        // Run migration in transaction
        const applyMigration = this.db.transaction(() => {
          migration.up(this.db);
          
          // Record migration
          this.db.prepare(`
            INSERT INTO migrations (version, name, applied_at, checksum)
            VALUES (?, ?, ?, ?)
          `).run(migration.version, migration.name, Date.now(), migration.checksum);
        });

        applyMigration();
        this.currentVersion = migration.version;
        console.log(`Migration ${migration.version} applied successfully`);
      } catch (error) {
        console.error(`Failed to apply migration ${migration.version}:`, error);
        throw error;
      }
    }
  }

  /**
   * Rollback to a specific version
   */
  async rollbackTo(targetVersion) {
    if (targetVersion >= this.currentVersion) {
      throw new Error('Target version must be less than current version');
    }

    const migrationsToRollback = this.migrations
      .filter(m => m.version > targetVersion && m.version <= this.currentVersion)
      .sort((a, b) => b.version - a.version);

    console.log(`Rolling back ${migrationsToRollback.length} migrations...`);

    for (const migration of migrationsToRollback) {
      try {
        console.log(`Rolling back migration ${migration.version}: ${migration.name}`);
        
        const rollbackMigration = this.db.transaction(() => {
          if (migration.down) {
            migration.down(this.db);
          }
          
          // Remove migration record
          this.db.prepare('DELETE FROM migrations WHERE version = ?').run(migration.version);
        });

        rollbackMigration();
        this.currentVersion = targetVersion;
        console.log(`Migration ${migration.version} rolled back successfully`);
      } catch (error) {
        console.error(`Failed to rollback migration ${migration.version}:`, error);
        throw error;
      }
    }
  }

  /**
   * Create automatic backup
   */
  async createBackup(label = '') {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = label 
        ? `backup_${label}_${timestamp}.db`
        : `backup_${timestamp}.db`;
      const backupPath = path.join(this.backupDir, backupName);

      // Close and reopen to ensure all data is flushed
      this.db.pragma('wal_checkpoint(TRUNCATE)');

      // Copy database file
      fs.copyFileSync(this.dbPath, backupPath);

      // Also backup WAL and SHM files if they exist
      const walPath = `${this.dbPath}-wal`;
      const shmPath = `${this.dbPath}-shm`;
      
      if (fs.existsSync(walPath)) {
        fs.copyFileSync(walPath, `${backupPath}-wal`);
      }
      if (fs.existsSync(shmPath)) {
        fs.copyFileSync(shmPath, `${backupPath}-shm`);
      }

      console.log(`Backup created: ${backupPath}`);
      
      // Clean old backups (keep last 10)
      await this.cleanOldBackups(10);

      return {
        success: true,
        path: backupPath,
        size: fs.statSync(backupPath).size,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to create backup:', error);
      throw error;
    }
  }

  /**
   * Restore from backup
   */
  async restoreFromBackup(backupPath) {
    try {
      if (!fs.existsSync(backupPath)) {
        throw new Error('Backup file not found');
      }

      // Verify backup integrity
      const isValid = await this.verifyBackup(backupPath);
      if (!isValid) {
        throw new Error('Backup file is corrupted');
      }

      // Close current database
      if (this.db) {
        this.db.close();
      }

      // Create backup of current database before restoring
      const currentBackupPath = path.join(
        this.backupDir,
        `pre_restore_${Date.now()}.db`
      );
      if (fs.existsSync(this.dbPath)) {
        fs.copyFileSync(this.dbPath, currentBackupPath);
      }

      // Restore backup
      fs.copyFileSync(backupPath, this.dbPath);

      // Restore WAL and SHM if they exist
      const backupWalPath = `${backupPath}-wal`;
      const backupShmPath = `${backupPath}-shm`;
      
      if (fs.existsSync(backupWalPath)) {
        fs.copyFileSync(backupWalPath, `${this.dbPath}-wal`);
      }
      if (fs.existsSync(backupShmPath)) {
        fs.copyFileSync(backupShmPath, `${this.dbPath}-shm`);
      }

      // Reinitialize database
      await this.initialize();

      console.log(`Database restored from: ${backupPath}`);
      return {
        success: true,
        restoredFrom: backupPath,
        currentBackup: currentBackupPath
      };
    } catch (error) {
      console.error('Failed to restore backup:', error);
      throw error;
    }
  }

  /**
   * List available backups
   */
  listBackups() {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(f => f.endsWith('.db'))
        .map(f => {
          const filePath = path.join(this.backupDir, f);
          const stats = fs.statSync(filePath);
          return {
            name: f,
            path: filePath,
            size: stats.size,
            created: stats.birthtime.getTime(),
            modified: stats.mtime.getTime()
          };
        })
        .sort((a, b) => b.created - a.created);

      return files;
    } catch (error) {
      console.error('Failed to list backups:', error);
      return [];
    }
  }

  /**
   * Clean old backups
   */
  async cleanOldBackups(keepCount = 10) {
    try {
      const backups = this.listBackups();
      
      if (backups.length <= keepCount) {
        return;
      }

      const toDelete = backups.slice(keepCount);
      
      for (const backup of toDelete) {
        fs.unlinkSync(backup.path);
        
        // Also delete WAL and SHM files
        const walPath = `${backup.path}-wal`;
        const shmPath = `${backup.path}-shm`;
        
        if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
        if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);
      }

      console.log(`Cleaned ${toDelete.length} old backups`);
    } catch (error) {
      console.error('Failed to clean old backups:', error);
    }
  }

  /**
   * Verify backup integrity
   */
  async verifyBackup(backupPath) {
    try {
      const testDb = new Database(backupPath, { readonly: true });
      const result = testDb.pragma('integrity_check');
      testDb.close();
      
      return result[0].integrity_check === 'ok';
    } catch (error) {
      console.error('Backup verification failed:', error);
      return false;
    }
  }

  /**
   * Check database integrity
   */
  async checkIntegrity() {
    try {
      const result = this.db.pragma('integrity_check');
      const isOk = result[0].integrity_check === 'ok';
      
      return {
        success: isOk,
        result: result,
        message: isOk ? 'Database integrity check passed' : 'Database integrity check failed'
      };
    } catch (error) {
      console.error('Integrity check failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Repair database
   */
  async repairDatabase() {
    try {
      console.log('Attempting database repair...');
      
      // Create backup before repair
      await this.createBackup('pre_repair');

      // Try to recover using dump and restore
      const tempPath = path.join(this.backupDir, `temp_repair_${Date.now()}.db`);
      const tempDb = new Database(tempPath);

      // Dump and restore
      const dumpSql = this.db.prepare('SELECT sql FROM sqlite_master WHERE sql IS NOT NULL').all();
      
      for (const row of dumpSql) {
        tempDb.exec(row.sql);
      }

      // Copy data table by table
      const tables = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
      
      for (const table of tables) {
        if (table.name === 'sqlite_sequence' || table.name === 'migrations') continue;
        
        try {
          const rows = this.db.prepare(`SELECT * FROM ${table.name}`).all();
          
          if (rows.length > 0) {
            const columns = Object.keys(rows[0]);
            const placeholders = columns.map(() => '?').join(',');
            const insert = tempDb.prepare(
              `INSERT INTO ${table.name} (${columns.join(',')}) VALUES (${placeholders})`
            );

            const insertMany = tempDb.transaction((rows) => {
              for (const row of rows) {
                insert.run(...columns.map(col => row[col]));
              }
            });

            insertMany(rows);
          }
        } catch (error) {
          console.error(`Failed to copy table ${table.name}:`, error);
        }
      }

      tempDb.close();

      // Replace current database with repaired one
      this.db.close();
      fs.copyFileSync(tempPath, this.dbPath);
      fs.unlinkSync(tempPath);

      // Reinitialize
      await this.initialize();

      console.log('Database repair completed');
      return { success: true, message: 'Database repaired successfully' };
    } catch (error) {
      console.error('Database repair failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Export database to JSON
   */
  async exportToJSON(outputPath) {
    try {
      const exportData = {
        version: this.currentVersion,
        exported_at: Date.now(),
        tables: {}
      };

      const tables = this.db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      ).all();

      for (const table of tables) {
        const rows = this.db.prepare(`SELECT * FROM ${table.name}`).all();
        exportData.tables[table.name] = rows;
      }

      fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));

      console.log(`Database exported to: ${outputPath}`);
      return {
        success: true,
        path: outputPath,
        size: fs.statSync(outputPath).size,
        tables: Object.keys(exportData.tables).length
      };
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    }
  }

  /**
   * Import database from JSON
   */
  async importFromJSON(inputPath) {
    try {
      if (!fs.existsSync(inputPath)) {
        throw new Error('Import file not found');
      }

      const importData = JSON.parse(fs.readFileSync(inputPath, 'utf8'));

      // Create backup before import
      await this.createBackup('pre_import');

      // Import data in transaction
      const importTransaction = this.db.transaction(() => {
        for (const [tableName, rows] of Object.entries(importData.tables)) {
          if (rows.length === 0) continue;

          const columns = Object.keys(rows[0]);
          const placeholders = columns.map(() => '?').join(',');
          const insert = this.db.prepare(
            `INSERT OR REPLACE INTO ${tableName} (${columns.join(',')}) VALUES (${placeholders})`
          );

          for (const row of rows) {
            insert.run(...columns.map(col => row[col]));
          }
        }
      });

      importTransaction();

      console.log(`Database imported from: ${inputPath}`);
      return {
        success: true,
        imported_from: inputPath,
        tables: Object.keys(importData.tables).length
      };
    } catch (error) {
      console.error('Import failed:', error);
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  getStatistics() {
    try {
      const stats = {
        version: this.currentVersion,
        path: this.dbPath,
        size: fs.statSync(this.dbPath).size,
        tables: {},
        totalRows: 0
      };

      const tables = this.db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      ).all();

      for (const table of tables) {
        const count = this.db.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get();
        stats.tables[table.name] = count.count;
        stats.totalRows += count.count;
      }

      return stats;
    } catch (error) {
      console.error('Failed to get statistics:', error);
      return null;
    }
  }

  /**
   * Optimize database
   */
  async optimize() {
    try {
      console.log('Optimizing database...');
      
      // Analyze tables
      this.db.exec('ANALYZE');
      
      // Vacuum database
      this.db.exec('VACUUM');
      
      // Checkpoint WAL
      this.db.pragma('wal_checkpoint(TRUNCATE)');

      console.log('Database optimization completed');
      return { success: true, message: 'Database optimized successfully' };
    } catch (error) {
      console.error('Optimization failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('Database connection closed');
    }
  }

  /**
   * Get database instance
   */
  getDatabase() {
    return this.db;
  }
}

module.exports = DatabaseManager;

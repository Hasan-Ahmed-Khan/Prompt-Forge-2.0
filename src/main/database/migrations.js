const crypto = require('crypto');

/**
 * Generate checksum for migration
 */
function generateChecksum(content) {
  return crypto.createHash('md5').update(content).digest('hex');
}

/**
 * Migration definitions
 */
const migrations = [
  {
    version: 1,
    name: 'initial_schema',
    checksum: generateChecksum('initial_schema_v1'),
    up: (db) => {
      // Model registry table
      db.exec(`
        CREATE TABLE IF NOT EXISTS models (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          path TEXT NOT NULL,
          type TEXT NOT NULL,
          format TEXT NOT NULL,
          size INTEGER,
          base_model TEXT,
          resolution TEXT,
          tags TEXT,
          description TEXT,
          author TEXT,
          license TEXT,
          vram_usage INTEGER,
          inference_time INTEGER,
          quality_score REAL,
          backends TEXT,
          required_extensions TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      // Execution history table
      db.exec(`
        CREATE TABLE IF NOT EXISTS execution_history (
          prompt_id TEXT PRIMARY KEY,
          workflow TEXT NOT NULL,
          status TEXT NOT NULL,
          priority INTEGER DEFAULT 0,
          client_id TEXT,
          extra_data TEXT,
          queued_at INTEGER NOT NULL,
          started_at INTEGER,
          completed_at INTEGER,
          error TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      // Execution results table
      db.exec(`
        CREATE TABLE IF NOT EXISTS execution_results (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          prompt_id TEXT NOT NULL,
          node_id TEXT NOT NULL,
          output_type TEXT NOT NULL,
          output_data TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          FOREIGN KEY (prompt_id) REFERENCES execution_history(prompt_id) ON DELETE CASCADE
        )
      `);

      // Workflow templates table
      db.exec(`
        CREATE TABLE IF NOT EXISTS workflow_templates (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          tags TEXT,
          workflow TEXT NOT NULL,
          thumbnail TEXT,
          author TEXT,
          version TEXT NOT NULL,
          is_favorite INTEGER DEFAULT 0,
          is_community INTEGER DEFAULT 0,
          usage_count INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      // Template versions table
      db.exec(`
        CREATE TABLE IF NOT EXISTS template_versions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          template_id TEXT NOT NULL,
          version TEXT NOT NULL,
          workflow TEXT NOT NULL,
          changes TEXT,
          created_at INTEGER NOT NULL,
          FOREIGN KEY (template_id) REFERENCES workflow_templates(id) ON DELETE CASCADE
        )
      `);

      // Template analytics table
      db.exec(`
        CREATE TABLE IF NOT EXISTS template_analytics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          template_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          event_data TEXT,
          created_at INTEGER NOT NULL,
          FOREIGN KEY (template_id) REFERENCES workflow_templates(id) ON DELETE CASCADE
        )
      `);

      // User sessions table
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT NOT NULL,
          messages TEXT,
          settings TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      // User preferences table
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_preferences (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      // Create indexes
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_models_type ON models(type);
        CREATE INDEX IF NOT EXISTS idx_models_format ON models(format);
        CREATE INDEX IF NOT EXISTS idx_execution_history_status ON execution_history(status);
        CREATE INDEX IF NOT EXISTS idx_execution_history_queued_at ON execution_history(queued_at);
        CREATE INDEX IF NOT EXISTS idx_execution_results_prompt_id ON execution_results(prompt_id);
        CREATE INDEX IF NOT EXISTS idx_workflow_templates_category ON workflow_templates(category);
        CREATE INDEX IF NOT EXISTS idx_workflow_templates_is_favorite ON workflow_templates(is_favorite);
        CREATE INDEX IF NOT EXISTS idx_template_versions_template_id ON template_versions(template_id);
        CREATE INDEX IF NOT EXISTS idx_template_analytics_template_id ON template_analytics(template_id);
        CREATE INDEX IF NOT EXISTS idx_template_analytics_event_type ON template_analytics(event_type);
        CREATE INDEX IF NOT EXISTS idx_user_sessions_type ON user_sessions(type);
      `);
    },
    down: (db) => {
      db.exec(`
        DROP TABLE IF EXISTS template_analytics;
        DROP TABLE IF EXISTS template_versions;
        DROP TABLE IF EXISTS workflow_templates;
        DROP TABLE IF EXISTS execution_results;
        DROP TABLE IF EXISTS execution_history;
        DROP TABLE IF EXISTS models;
        DROP TABLE IF EXISTS user_sessions;
        DROP TABLE IF EXISTS user_preferences;
      `);
    }
  },

  {
    version: 2,
    name: 'add_download_tracking',
    checksum: generateChecksum('add_download_tracking_v2'),
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS model_downloads (
          id TEXT PRIMARY KEY,
          source TEXT NOT NULL,
          model_name TEXT NOT NULL,
          model_type TEXT,
          status TEXT NOT NULL,
          progress REAL DEFAULT 0,
          total_size INTEGER,
          downloaded_size INTEGER,
          download_path TEXT,
          error TEXT,
          started_at INTEGER NOT NULL,
          completed_at INTEGER,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_model_downloads_status ON model_downloads(status);
        CREATE INDEX IF NOT EXISTS idx_model_downloads_source ON model_downloads(source);
      `);
    },
    down: (db) => {
      db.exec('DROP TABLE IF EXISTS model_downloads');
    }
  },

  {
    version: 3,
    name: 'add_resource_tracking',
    checksum: generateChecksum('add_resource_tracking_v3'),
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS resource_snapshots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          gpu_name TEXT,
          gpu_vram_total INTEGER,
          gpu_vram_used INTEGER,
          gpu_utilization REAL,
          gpu_temperature REAL,
          cpu_name TEXT,
          cpu_cores INTEGER,
          cpu_utilization REAL,
          memory_total INTEGER,
          memory_used INTEGER,
          disk_total INTEGER,
          disk_used INTEGER,
          loaded_models TEXT,
          timestamp INTEGER NOT NULL
        )
      `);

      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_resource_snapshots_timestamp ON resource_snapshots(timestamp);
      `);
    },
    down: (db) => {
      db.exec('DROP TABLE IF EXISTS resource_snapshots');
    }
  },

  {
    version: 4,
    name: 'add_cloud_gpu_tracking',
    checksum: generateChecksum('add_cloud_gpu_tracking_v4'),
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS cloud_gpu_jobs (
          id TEXT PRIMARY KEY,
          provider TEXT NOT NULL,
          instance_id TEXT,
          workflow TEXT NOT NULL,
          status TEXT NOT NULL,
          cost_estimate REAL,
          actual_cost REAL,
          started_at INTEGER,
          completed_at INTEGER,
          error TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_cloud_gpu_jobs_provider ON cloud_gpu_jobs(provider);
        CREATE INDEX IF NOT EXISTS idx_cloud_gpu_jobs_status ON cloud_gpu_jobs(status);
      `);
    },
    down: (db) => {
      db.exec('DROP TABLE IF EXISTS cloud_gpu_jobs');
    }
  },

  {
    version: 5,
    name: 'add_presets',
    checksum: generateChecksum('add_presets_v5'),
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS presets (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          tags TEXT,
          triggers TEXT,
          model TEXT,
          loras TEXT,
          sampler TEXT,
          scheduler TEXT,
          cfg_scale REAL,
          steps INTEGER,
          resolution TEXT,
          hires_fix INTEGER DEFAULT 0,
          additional_params TEXT,
          is_favorite INTEGER DEFAULT 0,
          usage_count INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);

      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_presets_category ON presets(category);
        CREATE INDEX IF NOT EXISTS idx_presets_is_favorite ON presets(is_favorite);
      `);
    },
    down: (db) => {
      db.exec('DROP TABLE IF EXISTS presets');
    }
  }
];

/**
 * Register all migrations with DatabaseManager
 */
function registerMigrations(databaseManager) {
  for (const migration of migrations) {
    databaseManager.registerMigration(
      migration.version,
      migration.name,
      migration.up,
      migration.down,
      migration.checksum
    );
  }
}

module.exports = {
  migrations,
  registerMigrations
};

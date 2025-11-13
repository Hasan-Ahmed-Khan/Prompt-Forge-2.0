/**
 * ExecutionHistory - Manages workflow execution history and results
 * Uses SQLite for persistent storage
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

class ExecutionHistory {
  constructor() {
    this.db = null;
    this.dbPath = null;
  }

  /**
   * Initialize the database
   */
  initialize() {
    // Get user data directory
    const userDataPath = app.getPath('userData');
    const dbDir = path.join(userDataPath, 'workflow-data');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    this.dbPath = path.join(dbDir, 'execution-history.db');
    this.db = new Database(this.dbPath);

    // Create tables
    this.createTables();
  }

  /**
   * Create database tables
   */
  createTables() {
    // Executions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS executions (
        prompt_id TEXT PRIMARY KEY,
        workflow TEXT NOT NULL,
        status TEXT NOT NULL,
        priority INTEGER DEFAULT 0,
        client_id TEXT,
        queued_at INTEGER NOT NULL,
        started_at INTEGER,
        completed_at INTEGER,
        progress INTEGER DEFAULT 0,
        current_node TEXT,
        error TEXT,
        extra_data TEXT
      )
    `);

    // Results table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prompt_id TEXT NOT NULL,
        node_id TEXT NOT NULL,
        output_index INTEGER NOT NULL,
        output_type TEXT NOT NULL,
        output_data TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (prompt_id) REFERENCES executions(prompt_id)
      )
    `);

    // Create indexes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_executions_status ON executions(status);
      CREATE INDEX IF NOT EXISTS idx_executions_queued_at ON executions(queued_at DESC);
      CREATE INDEX IF NOT EXISTS idx_results_prompt_id ON results(prompt_id);
    `);
  }

  /**
   * Save execution to history
   * @param {Object} execution - Execution object
   */
  saveExecution(execution) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO executions (
        prompt_id, workflow, status, priority, client_id,
        queued_at, started_at, completed_at, progress,
        current_node, error, extra_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      execution.prompt_id,
      JSON.stringify(execution.workflow),
      execution.status,
      execution.options?.priority || 0,
      execution.options?.client_id || null,
      execution.queuedAt,
      execution.startedAt || null,
      execution.completedAt || null,
      execution.progress || 0,
      execution.currentNode || null,
      execution.error || null,
      JSON.stringify(execution.options?.extra_data || {})
    );
  }

  /**
   * Update execution status
   * @param {string} promptId - Prompt ID
   * @param {Object} updates - Fields to update
   */
  updateExecution(promptId, updates) {
    const fields = [];
    const values = [];

    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.startedAt !== undefined) {
      fields.push('started_at = ?');
      values.push(updates.startedAt);
    }
    if (updates.completedAt !== undefined) {
      fields.push('completed_at = ?');
      values.push(updates.completedAt);
    }
    if (updates.progress !== undefined) {
      fields.push('progress = ?');
      values.push(updates.progress);
    }
    if (updates.currentNode !== undefined) {
      fields.push('current_node = ?');
      values.push(updates.currentNode);
    }
    if (updates.error !== undefined) {
      fields.push('error = ?');
      values.push(updates.error);
    }

    if (fields.length === 0) return;

    values.push(promptId);

    const stmt = this.db.prepare(`
      UPDATE executions SET ${fields.join(', ')} WHERE prompt_id = ?
    `);

    stmt.run(...values);
  }

  /**
   * Save execution results
   * @param {string} promptId - Prompt ID
   * @param {Object} results - Results object
   */
  saveResults(promptId, results) {
    const stmt = this.db.prepare(`
      INSERT INTO results (
        prompt_id, node_id, output_index, output_type, output_data, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const now = Date.now();

    for (const [nodeId, outputs] of Object.entries(results)) {
      outputs.forEach((output, index) => {
        stmt.run(
          promptId,
          nodeId,
          index,
          output.type || 'unknown',
          JSON.stringify(output.data),
          now
        );
      });
    }
  }

  /**
   * Get execution by prompt ID
   * @param {string} promptId - Prompt ID
   * @returns {Object|null} Execution object
   */
  getExecution(promptId) {
    const stmt = this.db.prepare(`
      SELECT * FROM executions WHERE prompt_id = ?
    `);

    const row = stmt.get(promptId);
    if (!row) return null;

    return this.rowToExecution(row);
  }

  /**
   * Get execution results
   * @param {string} promptId - Prompt ID
   * @returns {Object} Results object
   */
  getResults(promptId) {
    const stmt = this.db.prepare(`
      SELECT * FROM results WHERE prompt_id = ? ORDER BY node_id, output_index
    `);

    const rows = stmt.all(promptId);
    const results = {};

    for (const row of rows) {
      if (!results[row.node_id]) {
        results[row.node_id] = [];
      }
      results[row.node_id].push({
        type: row.output_type,
        data: JSON.parse(row.output_data),
      });
    }

    return results;
  }

  /**
   * Get execution history
   * @param {Object} options - Query options
   * @returns {Array} List of executions
   */
  getHistory(options = {}) {
    const {
      limit = 50,
      offset = 0,
      status = null,
      startDate = null,
      endDate = null,
    } = options;

    let query = 'SELECT * FROM executions WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (startDate) {
      query += ' AND queued_at >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND queued_at <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY queued_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params);

    return rows.map(row => this.rowToExecution(row));
  }

  /**
   * Get execution statistics
   * @returns {Object} Statistics
   */
  getStatistics() {
    const stats = {
      total: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      avgExecutionTime: 0,
    };

    // Total executions
    const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM executions');
    stats.total = totalStmt.get().count;

    // Status counts
    const statusStmt = this.db.prepare(`
      SELECT status, COUNT(*) as count FROM executions GROUP BY status
    `);
    const statusRows = statusStmt.all();
    
    for (const row of statusRows) {
      if (row.status === 'completed') stats.completed = row.count;
      if (row.status === 'failed') stats.failed = row.count;
      if (row.status === 'cancelled') stats.cancelled = row.count;
    }

    // Average execution time
    const avgStmt = this.db.prepare(`
      SELECT AVG(completed_at - started_at) as avg_time
      FROM executions
      WHERE status = 'completed' AND started_at IS NOT NULL AND completed_at IS NOT NULL
    `);
    const avgRow = avgStmt.get();
    stats.avgExecutionTime = avgRow.avg_time || 0;

    return stats;
  }

  /**
   * Delete old executions
   * @param {number} daysToKeep - Number of days to keep
   * @returns {number} Number of deleted executions
   */
  cleanup(daysToKeep = 30) {
    const cutoffDate = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);

    // Delete results first (foreign key constraint)
    const deleteResultsStmt = this.db.prepare(`
      DELETE FROM results WHERE prompt_id IN (
        SELECT prompt_id FROM executions WHERE queued_at < ?
      )
    `);
    deleteResultsStmt.run(cutoffDate);

    // Delete executions
    const deleteExecutionsStmt = this.db.prepare(`
      DELETE FROM executions WHERE queued_at < ?
    `);
    const result = deleteExecutionsStmt.run(cutoffDate);

    return result.changes;
  }

  /**
   * Convert database row to execution object
   * @param {Object} row - Database row
   * @returns {Object} Execution object
   */
  rowToExecution(row) {
    return {
      prompt_id: row.prompt_id,
      workflow: JSON.parse(row.workflow),
      status: row.status,
      options: {
        priority: row.priority,
        client_id: row.client_id,
        extra_data: JSON.parse(row.extra_data || '{}'),
      },
      queuedAt: row.queued_at,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      progress: row.progress,
      currentNode: row.current_node,
      error: row.error,
    };
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = ExecutionHistory;

/**
 * HistoryManager - Comprehensive workflow execution history management
 * Implements history storage (SQLite), retrieval with filtering, and search functionality
 * Requirements: 18.1, 18.2, 18.5
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs').promises;
const { app } = require('electron');
const EventEmitter = require('events');

class HistoryManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Database configuration
    this.dbPath = options.dbPath || path.join(app.getPath('userData'), 'workflow-history.db');
    this.db = null;
    
    // Configuration
    this.maxHistorySize = options.maxHistorySize || 10000;
    this.autoCleanup = options.autoCleanup !== false;
    this.cleanupThreshold = options.cleanupThreshold || 0.9; // Clean when 90% full
    
    // Statistics
    this.stats = {
      totalItems: 0,
      totalCompleted: 0,
      totalFailed: 0,
      totalCancelled: 0,
      averageExecutionTime: 0,
      totalExecutionTime: 0,
    };
  }

  /**
   * Initialize the history database
   * Requirements: 18.1 - Implement history storage (SQLite database)
   * @returns {Promise<void>}
   */
  async initialize() {
    try {
      // Ensure directory exists
      const dbDir = path.dirname(this.dbPath);
      await fs.mkdir(dbDir, { recursive: true });

      // Open database connection
      this.db = new Database(this.dbPath);
      
      // Enable WAL mode for better concurrency
      this.db.pragma('journal_mode = WAL');
      
      // Enable foreign keys
      this.db.pragma('foreign_keys = ON');
      
      // Create tables
      this.createTables();
      
      // Load statistics
      await this.loadStatistics();
      
      console.log(`HistoryManager initialized with ${this.stats.totalItems} items`);
      
      this.emit('initialized', {
        dbPath: this.dbPath,
        totalItems: this.stats.totalItems,
      });
      
      return true;
    } catch (error) {
      console.error('Failed to initialize HistoryManager:', error);
      throw error;
    }
  }

  /**
   * Create database tables
   * Requirements: 18.1, 18.3
   * @private
   */
  createTables() {
    // Main history table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prompt_id TEXT NOT NULL UNIQUE,
        workflow_json TEXT NOT NULL,
        status TEXT NOT NULL,
        queued_at INTEGER NOT NULL,
        started_at INTEGER,
        completed_at INTEGER,
        execution_time INTEGER,
        error TEXT,
        error_stack TEXT,
        client_id TEXT,
        priority INTEGER DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
      )
    `);

    // Execution parameters table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history_parameters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER NOT NULL,
        parameter_key TEXT NOT NULL,
        parameter_value TEXT,
        FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
      )
    `);

    // Results table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER NOT NULL,
        node_id TEXT NOT NULL,
        node_class TEXT NOT NULL,
        output_type TEXT,
        output_data TEXT,
        FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
      )
    `);

    // Thumbnails table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history_thumbnails (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER NOT NULL,
        thumbnail_data TEXT NOT NULL,
        mime_type TEXT DEFAULT 'image/png',
        width INTEGER,
        height INTEGER,
        FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
      )
    `);

    // Resource usage table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS history_resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        history_id INTEGER NOT NULL,
        vram_used INTEGER,
        ram_used INTEGER,
        peak_vram INTEGER,
        peak_ram INTEGER,
        FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
      )
    `);

    // Create indexes for better query performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_history_prompt_id ON history(prompt_id);
      CREATE INDEX IF NOT EXISTS idx_history_status ON history(status);
      CREATE INDEX IF NOT EXISTS idx_history_queued_at ON history(queued_at DESC);
      CREATE INDEX IF NOT EXISTS idx_history_completed_at ON history(completed_at DESC);
      CREATE INDEX IF NOT EXISTS idx_history_client_id ON history(client_id);
    `);
  }

  /**
   * Add a history item on workflow completion
   * Requirements: 18.1 - Add history item creation on workflow completion
   * @param {Object} executionData - Execution data from QueueManager
   * @returns {Promise<number>} History item ID
   */
  async addHistoryItem(executionData) {
    try {
      const {
        prompt_id,
        workflow,
        status,
        queuedAt,
        startedAt,
        completedAt,
        error,
        errorStack,
        results,
        options = {},
      } = executionData;

      // Calculate execution time
      const executionTime = startedAt && completedAt 
        ? completedAt - startedAt 
        : null;

      // Insert main history record
      const insertHistory = this.db.prepare(`
        INSERT INTO history (
          prompt_id, workflow_json, status, queued_at, started_at, completed_at,
          execution_time, error, error_stack, client_id, priority
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const info = insertHistory.run(
        prompt_id,
        JSON.stringify(workflow),
        status,
        queuedAt,
        startedAt,
        completedAt,
        executionTime,
        error || null,
        errorStack || null,
        options.client_id || null,
        options.priority || 0
      );

      const historyId = info.lastInsertRowid;

      // Store execution parameters
      if (options.extra_data) {
        await this.storeParameters(historyId, options.extra_data);
      }

      // Store results
      if (results) {
        await this.storeResults(historyId, results);
      }

      // Store resource usage
      if (options.resourceUsage) {
        await this.storeResourceUsage(historyId, options.resourceUsage);
      }

      // Update statistics
      await this.updateStatistics(status, executionTime);

      // Auto-cleanup if needed
      if (this.autoCleanup) {
        await this.autoCleanupIfNeeded();
      }

      this.emit('item-added', {
        historyId,
        prompt_id,
        status,
        executionTime,
      });

      return historyId;
    } catch (error) {
      console.error('Failed to add history item:', error);
      throw error;
    }
  }

  /**
   * Store execution parameters
   * Requirements: 18.3 - Save execution parameters
   * @private
   * @param {number} historyId - History item ID
   * @param {Object} parameters - Parameters object
   */
  async storeParameters(historyId, parameters) {
    const insertParam = this.db.prepare(`
      INSERT INTO history_parameters (history_id, parameter_key, parameter_value)
      VALUES (?, ?, ?)
    `);

    const storeParams = this.db.transaction((params) => {
      for (const [key, value] of Object.entries(params)) {
        const valueStr = typeof value === 'object' 
          ? JSON.stringify(value) 
          : String(value);
        insertParam.run(historyId, key, valueStr);
      }
    });

    storeParams(parameters);
  }

  /**
   * Store execution results
   * Requirements: 18.3 - Save execution results
   * @private
   * @param {number} historyId - History item ID
   * @param {Object|Map} results - Results object or Map
   */
  async storeResults(historyId, results) {
    const insertResult = this.db.prepare(`
      INSERT INTO history_results (history_id, node_id, node_class, output_type, output_data)
      VALUES (?, ?, ?, ?, ?)
    `);

    const storeResults = this.db.transaction((resultsData) => {
      const entries = resultsData instanceof Map 
        ? Array.from(resultsData.entries())
        : Object.entries(resultsData);

      for (const [nodeId, output] of entries) {
        const outputType = Array.isArray(output) ? 'array' : typeof output;
        const outputData = typeof output === 'object' 
          ? JSON.stringify(output) 
          : String(output);
        
        insertResult.run(
          historyId,
          nodeId,
          '', // node_class will be populated if available
          outputType,
          outputData
        );
      }
    });

    storeResults(results);
  }

  /**
   * Store resource usage
   * Requirements: 18.3 - Store resource usage
   * @private
   * @param {number} historyId - History item ID
   * @param {Object} resourceUsage - Resource usage data
   */
  async storeResourceUsage(historyId, resourceUsage) {
    const insertResource = this.db.prepare(`
      INSERT INTO history_resources (history_id, vram_used, ram_used, peak_vram, peak_ram)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertResource.run(
      historyId,
      resourceUsage.vramUsed || null,
      resourceUsage.ramUsed || null,
      resourceUsage.peakVram || null,
      resourceUsage.peakRam || null
    );
  }

  /**
   * Add thumbnail to history item
   * Requirements: 18.3 - Add thumbnail generation from outputs
   * @param {string} promptId - Prompt ID
   * @param {string} thumbnailData - Base64 encoded thumbnail data
   * @param {Object} options - Thumbnail options
   * @returns {Promise<boolean>} Success status
   */
  async addThumbnail(promptId, thumbnailData, options = {}) {
    try {
      // Get history item ID
      const historyStmt = this.db.prepare('SELECT id FROM history WHERE prompt_id = ?');
      const historyRow = historyStmt.get(promptId);

      if (!historyRow) {
        throw new Error(`History item not found for prompt_id: ${promptId}`);
      }

      const {
        mimeType = 'image/png',
        width = null,
        height = null,
      } = options;

      // Delete existing thumbnail if any
      const deleteStmt = this.db.prepare('DELETE FROM history_thumbnails WHERE history_id = ?');
      deleteStmt.run(historyRow.id);

      // Insert new thumbnail
      const insertStmt = this.db.prepare(`
        INSERT INTO history_thumbnails (history_id, thumbnail_data, mime_type, width, height)
        VALUES (?, ?, ?, ?, ?)
      `);

      insertStmt.run(historyRow.id, thumbnailData, mimeType, width, height);

      this.emit('thumbnail-added', {
        promptId,
        historyId: historyRow.id,
        size: thumbnailData.length,
      });

      return true;
    } catch (error) {
      console.error('Failed to add thumbnail:', error);
      throw error;
    }
  }

  /**
   * Generate thumbnail from output images
   * Requirements: 18.3 - Add thumbnail generation from outputs
   * @param {string} promptId - Prompt ID
   * @param {Array} outputImages - Array of output image data
   * @returns {Promise<boolean>} Success status
   */
  async generateThumbnailFromOutputs(promptId, outputImages) {
    try {
      if (!outputImages || outputImages.length === 0) {
        return false;
      }

      // Use the first image as thumbnail
      const firstImage = outputImages[0];
      
      // If image is already base64, use it directly
      let thumbnailData = firstImage;
      
      // If it's a buffer or needs conversion, handle it
      if (Buffer.isBuffer(firstImage)) {
        thumbnailData = firstImage.toString('base64');
      } else if (typeof firstImage === 'object' && firstImage.data) {
        thumbnailData = firstImage.data;
      }

      // Add thumbnail
      await this.addThumbnail(promptId, thumbnailData, {
        mimeType: 'image/png',
        width: firstImage.width || null,
        height: firstImage.height || null,
      });

      return true;
    } catch (error) {
      console.error('Failed to generate thumbnail:', error);
      return false;
    }
  }

  /**
   * Update history item metadata
   * Requirements: 18.3 - Store workflow JSON with history items
   * @param {string} promptId - Prompt ID
   * @param {Object} metadata - Metadata to update
   * @returns {Promise<boolean>} Success status
   */
  async updateMetadata(promptId, metadata) {
    try {
      const updates = [];
      const params = [];

      // Build dynamic update query
      if (metadata.workflow) {
        updates.push('workflow_json = ?');
        params.push(JSON.stringify(metadata.workflow));
      }

      if (metadata.status) {
        updates.push('status = ?');
        params.push(metadata.status);
      }

      if (metadata.error) {
        updates.push('error = ?');
        params.push(metadata.error);
      }

      if (metadata.errorStack) {
        updates.push('error_stack = ?');
        params.push(metadata.errorStack);
      }

      if (updates.length === 0) {
        return false;
      }

      params.push(promptId);

      const query = `UPDATE history SET ${updates.join(', ')} WHERE prompt_id = ?`;
      const stmt = this.db.prepare(query);
      const info = stmt.run(...params);

      this.emit('metadata-updated', {
        promptId,
        updated: info.changes > 0,
      });

      return info.changes > 0;
    } catch (error) {
      console.error('Failed to update metadata:', error);
      throw error;
    }
  }

  /**
   * Update resource usage for a history item
   * Requirements: 18.3 - Store execution time and resource usage
   * @param {string} promptId - Prompt ID
   * @param {Object} resourceUsage - Resource usage data
   * @returns {Promise<boolean>} Success status
   */
  async updateResourceUsage(promptId, resourceUsage) {
    try {
      // Get history item ID
      const historyStmt = this.db.prepare('SELECT id FROM history WHERE prompt_id = ?');
      const historyRow = historyStmt.get(promptId);

      if (!historyRow) {
        throw new Error(`History item not found for prompt_id: ${promptId}`);
      }

      // Check if resource usage already exists
      const checkStmt = this.db.prepare('SELECT id FROM history_resources WHERE history_id = ?');
      const existingRow = checkStmt.get(historyRow.id);

      if (existingRow) {
        // Update existing
        const updateStmt = this.db.prepare(`
          UPDATE history_resources 
          SET vram_used = ?, ram_used = ?, peak_vram = ?, peak_ram = ?
          WHERE history_id = ?
        `);

        updateStmt.run(
          resourceUsage.vramUsed || null,
          resourceUsage.ramUsed || null,
          resourceUsage.peakVram || null,
          resourceUsage.peakRam || null,
          historyRow.id
        );
      } else {
        // Insert new
        await this.storeResourceUsage(historyRow.id, resourceUsage);
      }

      this.emit('resource-usage-updated', {
        promptId,
        historyId: historyRow.id,
        resourceUsage,
      });

      return true;
    } catch (error) {
      console.error('Failed to update resource usage:', error);
      throw error;
    }
  }

  /**
   * Get complete history item with all metadata
   * Requirements: 18.3 - Store workflow JSON, parameters, results, thumbnails, and resource usage
   * @param {string} promptId - Prompt ID
   * @returns {Promise<Object|null>} Complete history item or null
   */
  async getCompleteHistoryItem(promptId) {
    try {
      const item = await this.getHistoryItem(promptId);
      
      if (!item) {
        return null;
      }

      // Return complete item with all metadata
      return {
        id: item.id,
        promptId: item.prompt_id,
        workflow: item.workflow,
        status: item.status,
        queuedAt: item.queued_at,
        startedAt: item.started_at,
        completedAt: item.completed_at,
        executionTime: item.execution_time,
        error: item.error,
        errorStack: item.error_stack,
        clientId: item.client_id,
        priority: item.priority,
        parameters: item.parameters,
        results: item.results,
        thumbnail: item.thumbnail,
        resourceUsage: item.resourceUsage,
        createdAt: item.created_at,
      };
    } catch (error) {
      console.error('Failed to get complete history item:', error);
      throw error;
    }
  }

  /**
   * Get history items with filtering
   * Requirements: 18.2 - Create history retrieval with filtering
   * @param {Object} options - Query options
   * @returns {Promise<Array>} Array of history items
   */
  async getHistory(options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        status = null,
        startDate = null,
        endDate = null,
        clientId = null,
        sortBy = 'completed_at',
        sortOrder = 'DESC',
      } = options;

      // Build query
      let query = 'SELECT * FROM history WHERE 1=1';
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

      if (clientId) {
        query += ' AND client_id = ?';
        params.push(clientId);
      }

      // Add sorting
      const validSortColumns = ['queued_at', 'completed_at', 'execution_time', 'status'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'completed_at';
      const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      query += ` ORDER BY ${sortColumn} ${order}`;

      // Add pagination
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);

      // Execute query
      const stmt = this.db.prepare(query);
      const rows = stmt.all(...params);

      // Parse workflow JSON
      const items = rows.map(row => ({
        ...row,
        workflow: JSON.parse(row.workflow_json),
      }));

      return items;
    } catch (error) {
      console.error('Failed to get history:', error);
      throw error;
    }
  }

  /**
   * Search history items
   * Requirements: 18.5 - Implement history search functionality
   * @param {string} searchTerm - Search term
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Array of matching history items
   */
  async searchHistory(searchTerm, options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        status = null,
      } = options;

      // Search in workflow JSON, error messages, and prompt_id
      let query = `
        SELECT * FROM history 
        WHERE (
          prompt_id LIKE ? OR
          workflow_json LIKE ? OR
          error LIKE ?
        )
      `;
      
      const searchPattern = `%${searchTerm}%`;
      const params = [searchPattern, searchPattern, searchPattern];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      query += ' ORDER BY completed_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const stmt = this.db.prepare(query);
      const rows = stmt.all(...params);

      // Parse workflow JSON
      const items = rows.map(row => ({
        ...row,
        workflow: JSON.parse(row.workflow_json),
      }));

      return items;
    } catch (error) {
      console.error('Failed to search history:', error);
      throw error;
    }
  }

  /**
   * Get a single history item by prompt_id
   * Requirements: 18.2
   * @param {string} promptId - Prompt ID
   * @returns {Promise<Object|null>} History item or null
   */
  async getHistoryItem(promptId) {
    try {
      const stmt = this.db.prepare('SELECT * FROM history WHERE prompt_id = ?');
      const row = stmt.get(promptId);

      if (!row) {
        return null;
      }

      // Get additional data
      const parameters = await this.getParameters(row.id);
      const results = await this.getResults(row.id);
      const thumbnail = await this.getThumbnail(row.id);
      const resourceUsage = await this.getResourceUsage(row.id);

      return {
        ...row,
        workflow: JSON.parse(row.workflow_json),
        parameters,
        results,
        thumbnail,
        resourceUsage,
      };
    } catch (error) {
      console.error('Failed to get history item:', error);
      throw error;
    }
  }

  /**
   * Get parameters for a history item
   * @private
   * @param {number} historyId - History item ID
   * @returns {Promise<Object>} Parameters object
   */
  async getParameters(historyId) {
    const stmt = this.db.prepare(`
      SELECT parameter_key, parameter_value 
      FROM history_parameters 
      WHERE history_id = ?
    `);
    const rows = stmt.all(historyId);

    const parameters = {};
    for (const row of rows) {
      try {
        parameters[row.parameter_key] = JSON.parse(row.parameter_value);
      } catch {
        parameters[row.parameter_key] = row.parameter_value;
      }
    }

    return parameters;
  }

  /**
   * Get results for a history item
   * @private
   * @param {number} historyId - History item ID
   * @returns {Promise<Array>} Results array
   */
  async getResults(historyId) {
    const stmt = this.db.prepare(`
      SELECT node_id, node_class, output_type, output_data 
      FROM history_results 
      WHERE history_id = ?
    `);
    const rows = stmt.all(historyId);

    return rows.map(row => {
      let outputData;
      try {
        outputData = JSON.parse(row.output_data);
      } catch {
        outputData = row.output_data;
      }

      return {
        nodeId: row.node_id,
        nodeClass: row.node_class,
        outputType: row.output_type,
        output: outputData,
      };
    });
  }

  /**
   * Get thumbnail for a history item
   * @private
   * @param {number} historyId - History item ID
   * @returns {Promise<Object|null>} Thumbnail data or null
   */
  async getThumbnail(historyId) {
    const stmt = this.db.prepare(`
      SELECT thumbnail_data, mime_type, width, height 
      FROM history_thumbnails 
      WHERE history_id = ? 
      LIMIT 1
    `);
    const row = stmt.get(historyId);

    return row || null;
  }

  /**
   * Get resource usage for a history item
   * @private
   * @param {number} historyId - History item ID
   * @returns {Promise<Object|null>} Resource usage data or null
   */
  async getResourceUsage(historyId) {
    const stmt = this.db.prepare(`
      SELECT vram_used, ram_used, peak_vram, peak_ram 
      FROM history_resources 
      WHERE history_id = ? 
      LIMIT 1
    `);
    const row = stmt.get(historyId);

    return row || null;
  }

  /**
   * Update statistics
   * @private
   * @param {string} status - Execution status
   * @param {number} executionTime - Execution time in ms
   */
  async updateStatistics(status, executionTime) {
    this.stats.totalItems++;

    if (status === 'completed') {
      this.stats.totalCompleted++;
      if (executionTime) {
        this.stats.totalExecutionTime += executionTime;
        this.stats.averageExecutionTime = 
          this.stats.totalExecutionTime / this.stats.totalCompleted;
      }
    } else if (status === 'failed') {
      this.stats.totalFailed++;
    } else if (status === 'cancelled') {
      this.stats.totalCancelled++;
    }
  }

  /**
   * Load statistics from database
   * @private
   */
  async loadStatistics() {
    const stmt = this.db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        AVG(CASE WHEN status = 'completed' THEN execution_time ELSE NULL END) as avg_time,
        SUM(CASE WHEN status = 'completed' THEN execution_time ELSE 0 END) as total_time
      FROM history
    `);
    
    const row = stmt.get();

    this.stats = {
      totalItems: row.total || 0,
      totalCompleted: row.completed || 0,
      totalFailed: row.failed || 0,
      totalCancelled: row.cancelled || 0,
      averageExecutionTime: row.avg_time || 0,
      totalExecutionTime: row.total_time || 0,
    };
  }

  /**
   * Get statistics
   * @returns {Object} Statistics object
   */
  getStatistics() {
    return { ...this.stats };
  }

  /**
   * Auto-cleanup if threshold reached
   * @private
   */
  async autoCleanupIfNeeded() {
    if (this.stats.totalItems >= this.maxHistorySize * this.cleanupThreshold) {
      const deleteCount = Math.floor(this.maxHistorySize * 0.1); // Delete 10%
      await this.deleteOldestItems(deleteCount);
    }
  }

  /**
   * Delete oldest history items
   * @private
   * @param {number} count - Number of items to delete
   */
  async deleteOldestItems(count) {
    try {
      const stmt = this.db.prepare(`
        DELETE FROM history 
        WHERE id IN (
          SELECT id FROM history 
          ORDER BY completed_at ASC 
          LIMIT ?
        )
      `);
      
      const info = stmt.run(count);
      
      console.log(`Deleted ${info.changes} oldest history items`);
      
      // Reload statistics
      await this.loadStatistics();
    } catch (error) {
      console.error('Failed to delete oldest items:', error);
    }
  }

  /**
   * Load workflow to editor
   * Requirements: 18.4 - Create "Load to Editor" functionality
   * @param {string} promptId - Prompt ID
   * @returns {Promise<Object>} Workflow data for editor
   */
  async loadToEditor(promptId) {
    try {
      const item = await this.getCompleteHistoryItem(promptId);

      if (!item) {
        throw new Error(`History item not found: ${promptId}`);
      }

      this.emit('load-to-editor', {
        promptId,
        workflow: item.workflow,
      });

      return {
        workflow: item.workflow,
        parameters: item.parameters,
        metadata: {
          originalPromptId: promptId,
          originalExecutionTime: item.executionTime,
          originalStatus: item.status,
          loadedAt: Date.now(),
        },
      };
    } catch (error) {
      console.error('Failed to load to editor:', error);
      throw error;
    }
  }

  /**
   * Delete a history item
   * Requirements: 18.6 - Add history item deletion
   * @param {string} promptId - Prompt ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteHistoryItem(promptId) {
    try {
      const stmt = this.db.prepare('DELETE FROM history WHERE prompt_id = ?');
      const info = stmt.run(promptId);

      if (info.changes > 0) {
        // Reload statistics
        await this.loadStatistics();

        this.emit('item-deleted', {
          promptId,
          deleted: true,
        });

        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to delete history item:', error);
      throw error;
    }
  }

  /**
   * Delete multiple history items
   * Requirements: 18.6 - Add history item deletion
   * @param {Array<string>} promptIds - Array of prompt IDs
   * @returns {Promise<number>} Number of items deleted
   */
  async deleteHistoryItems(promptIds) {
    try {
      if (!Array.isArray(promptIds) || promptIds.length === 0) {
        return 0;
      }

      const placeholders = promptIds.map(() => '?').join(',');
      const stmt = this.db.prepare(`DELETE FROM history WHERE prompt_id IN (${placeholders})`);
      const info = stmt.run(...promptIds);

      if (info.changes > 0) {
        // Reload statistics
        await this.loadStatistics();

        this.emit('items-deleted', {
          promptIds,
          count: info.changes,
        });
      }

      return info.changes;
    } catch (error) {
      console.error('Failed to delete history items:', error);
      throw error;
    }
  }

  /**
   * Clear all history
   * Requirements: 18.6 - Implement bulk history clearing
   * @param {Object} options - Clear options
   * @returns {Promise<number>} Number of items cleared
   */
  async clearHistory(options = {}) {
    try {
      const {
        status = null,
        olderThan = null,
        keepRecent = 0,
      } = options;

      let query = 'DELETE FROM history WHERE 1=1';
      const params = [];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      if (olderThan) {
        query += ' AND completed_at < ?';
        params.push(olderThan);
      }

      if (keepRecent > 0) {
        // Keep the most recent N items
        query = `
          DELETE FROM history 
          WHERE id NOT IN (
            SELECT id FROM history 
            ORDER BY completed_at DESC 
            LIMIT ?
          )
        `;
        params.length = 0; // Clear previous params
        params.push(keepRecent);

        if (status) {
          query += ' AND status = ?';
          params.push(status);
        }

        if (olderThan) {
          query += ' AND completed_at < ?';
          params.push(olderThan);
        }
      }

      const stmt = this.db.prepare(query);
      const info = stmt.run(...params);

      // Reload statistics
      await this.loadStatistics();

      this.emit('history-cleared', {
        count: info.changes,
        options,
      });

      return info.changes;
    } catch (error) {
      console.error('Failed to clear history:', error);
      throw error;
    }
  }

  /**
   * Export history item to JSON
   * Requirements: 18.6 - Create history export functionality
   * @param {string} promptId - Prompt ID
   * @returns {Promise<Object>} Exported history data
   */
  async exportHistoryItem(promptId) {
    try {
      const item = await this.getCompleteHistoryItem(promptId);

      if (!item) {
        throw new Error(`History item not found: ${promptId}`);
      }

      const exportData = {
        version: '1.0',
        exportedAt: Date.now(),
        historyItem: {
          promptId: item.promptId,
          workflow: item.workflow,
          status: item.status,
          queuedAt: item.queuedAt,
          startedAt: item.startedAt,
          completedAt: item.completedAt,
          executionTime: item.executionTime,
          error: item.error,
          parameters: item.parameters,
          results: item.results,
          thumbnail: item.thumbnail,
          resourceUsage: item.resourceUsage,
        },
      };

      this.emit('item-exported', {
        promptId,
        size: JSON.stringify(exportData).length,
      });

      return exportData;
    } catch (error) {
      console.error('Failed to export history item:', error);
      throw error;
    }
  }

  /**
   * Export multiple history items to JSON
   * Requirements: 18.6 - Create history export functionality
   * @param {Array<string>} promptIds - Array of prompt IDs (optional, exports all if not provided)
   * @param {Object} options - Export options
   * @returns {Promise<Object>} Exported history data
   */
  async exportHistory(promptIds = null, options = {}) {
    try {
      let items;

      if (promptIds && Array.isArray(promptIds)) {
        // Export specific items
        items = await Promise.all(
          promptIds.map(id => this.getCompleteHistoryItem(id))
        );
        items = items.filter(item => item !== null);
      } else {
        // Export all items with filters
        const historyItems = await this.getHistory({
          limit: options.limit || 1000,
          offset: options.offset || 0,
          status: options.status || null,
          startDate: options.startDate || null,
          endDate: options.endDate || null,
        });

        // Get complete data for each item
        items = await Promise.all(
          historyItems.map(item => this.getCompleteHistoryItem(item.prompt_id))
        );
      }

      const exportData = {
        version: '1.0',
        exportedAt: Date.now(),
        count: items.length,
        statistics: this.getStatistics(),
        items: items.map(item => ({
          promptId: item.promptId,
          workflow: item.workflow,
          status: item.status,
          queuedAt: item.queuedAt,
          startedAt: item.startedAt,
          completedAt: item.completedAt,
          executionTime: item.executionTime,
          error: item.error,
          parameters: item.parameters,
          results: item.results,
          thumbnail: item.thumbnail,
          resourceUsage: item.resourceUsage,
        })),
      };

      this.emit('history-exported', {
        count: items.length,
        size: JSON.stringify(exportData).length,
      });

      return exportData;
    } catch (error) {
      console.error('Failed to export history:', error);
      throw error;
    }
  }

  /**
   * Import history from exported JSON
   * Requirements: 18.6 - Create history export functionality (import counterpart)
   * @param {Object} exportData - Exported history data
   * @returns {Promise<Object>} Import result
   */
  async importHistory(exportData) {
    try {
      if (!exportData || !exportData.items || !Array.isArray(exportData.items)) {
        throw new Error('Invalid export data format');
      }

      let imported = 0;
      let skipped = 0;
      const errors = [];

      for (const item of exportData.items) {
        try {
          // Check if item already exists
          const existing = await this.getHistoryItem(item.promptId);
          
          if (existing) {
            skipped++;
            continue;
          }

          // Create execution data object
          const executionData = {
            prompt_id: item.promptId,
            workflow: item.workflow,
            status: item.status,
            queuedAt: item.queuedAt,
            startedAt: item.startedAt,
            completedAt: item.completedAt,
            error: item.error,
            errorStack: item.errorStack,
            results: item.results,
            options: {
              extra_data: item.parameters,
              resourceUsage: item.resourceUsage,
            },
          };

          // Add history item
          const historyId = await this.addHistoryItem(executionData);

          // Add thumbnail if present
          if (item.thumbnail && item.thumbnail.thumbnail_data) {
            await this.addThumbnail(item.promptId, item.thumbnail.thumbnail_data, {
              mimeType: item.thumbnail.mime_type,
              width: item.thumbnail.width,
              height: item.thumbnail.height,
            });
          }

          imported++;
        } catch (error) {
          errors.push({
            promptId: item.promptId,
            error: error.message,
          });
        }
      }

      this.emit('history-imported', {
        imported,
        skipped,
        errors: errors.length,
      });

      return {
        success: true,
        imported,
        skipped,
        errors,
      };
    } catch (error) {
      console.error('Failed to import history:', error);
      throw error;
    }
  }

  /**
   * Get history count
   * @param {Object} filters - Filter options
   * @returns {Promise<number>} Count of history items
   */
  async getHistoryCount(filters = {}) {
    try {
      let query = 'SELECT COUNT(*) as count FROM history WHERE 1=1';
      const params = [];

      if (filters.status) {
        query += ' AND status = ?';
        params.push(filters.status);
      }

      if (filters.startDate) {
        query += ' AND queued_at >= ?';
        params.push(filters.startDate);
      }

      if (filters.endDate) {
        query += ' AND queued_at <= ?';
        params.push(filters.endDate);
      }

      const stmt = this.db.prepare(query);
      const row = stmt.get(...params);

      return row.count || 0;
    } catch (error) {
      console.error('Failed to get history count:', error);
      return 0;
    }
  }

  /**
   * Optimize database
   * @returns {Promise<boolean>} Success status
   */
  async optimize() {
    try {
      console.log('Optimizing history database...');
      
      // Analyze tables
      this.db.exec('ANALYZE');
      
      // Vacuum database
      this.db.exec('VACUUM');
      
      // Checkpoint WAL
      this.db.pragma('wal_checkpoint(TRUNCATE)');

      console.log('History database optimization completed');
      
      this.emit('database-optimized', {
        timestamp: Date.now(),
      });

      return true;
    } catch (error) {
      console.error('Failed to optimize database:', error);
      return false;
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('HistoryManager database connection closed');
    }
  }
}

module.exports = HistoryManager;

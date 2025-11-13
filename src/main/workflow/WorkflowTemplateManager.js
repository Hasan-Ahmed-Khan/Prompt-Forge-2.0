/**
 * WorkflowTemplateManager - Manages ComfyUI-compatible workflow templates
 * Handles save/load, versioning, sharing, categorization, and validation
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { app } = require('electron');

class WorkflowTemplateManager {
  constructor(workflowValidator, modelRegistry) {
    this.validator = workflowValidator;
    this.modelRegistry = modelRegistry;
    this.db = null;
    this.dbPath = null;
    this.templatesDir = null;
  }

  /**
   * Initialize the template manager
   */
  initialize() {
    // Get user data directory
    const userDataPath = app.getPath('userData');
    const dataDir = path.join(userDataPath, 'workflow-data');
    
    // Create directories
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.templatesDir = path.join(dataDir, 'templates');
    if (!fs.existsSync(this.templatesDir)) {
      fs.mkdirSync(this.templatesDir, { recursive: true });
    }

    this.dbPath = path.join(dataDir, 'workflow-templates.db');
    this.db = new Database(this.dbPath);

    // Create tables
    this.createTables();
  }

  /**
   * Create database tables
   */
  createTables() {
    // Templates table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        author TEXT,
        version TEXT NOT NULL,
        category TEXT,
        tags TEXT,
        thumbnail TEXT,
        workflow_path TEXT NOT NULL,
        model_requirements TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        usage_count INTEGER DEFAULT 0,
        is_favorite INTEGER DEFAULT 0,
        is_community INTEGER DEFAULT 0,
        community_url TEXT,
        rating REAL DEFAULT 0,
        downloads INTEGER DEFAULT 0
      )
    `);

    // Template versions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS template_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id TEXT NOT NULL,
        version TEXT NOT NULL,
        workflow_path TEXT NOT NULL,
        changelog TEXT,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (template_id) REFERENCES templates(id)
      )
    `);

    // Template analytics table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS template_analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        event_data TEXT,
        timestamp INTEGER NOT NULL,
        FOREIGN KEY (template_id) REFERENCES templates(id)
      )
    `);

    // Create indexes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category);
      CREATE INDEX IF NOT EXISTS idx_templates_created_at ON templates(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_templates_usage_count ON templates(usage_count DESC);
      CREATE INDEX IF NOT EXISTS idx_template_versions_template_id ON template_versions(template_id);
      CREATE INDEX IF NOT EXISTS idx_template_analytics_template_id ON template_analytics(template_id);
    `);
  }

  /**
   * Save workflow as template
   * @param {Object} workflow - Workflow to save
   * @param {Object} metadata - Template metadata
   * @returns {Object} Saved template info
   */
  saveTemplate(workflow, metadata = {}) {
    const {
      name = 'Untitled Workflow',
      description = '',
      author = 'Unknown',
      category = 'general',
      tags = [],
      thumbnail = null,
      version = '1.0.0',
    } = metadata;

    // Generate template ID
    const templateId = metadata.id || this.generateTemplateId(name);

    // Validate workflow
    const validation = this.validator.validate(workflow);
    if (!validation.valid) {
      throw new Error(`Cannot save invalid workflow: ${validation.errors.join(', ')}`);
    }

    // Extract model requirements
    const modelRequirements = this.extractModelRequirements(workflow);

    // Save workflow file
    const workflowPath = path.join(this.templatesDir, `${templateId}.json`);
    fs.writeFileSync(workflowPath, JSON.stringify(workflow, null, 2));

    // Save thumbnail if provided
    let thumbnailPath = null;
    if (thumbnail) {
      thumbnailPath = path.join(this.templatesDir, `${templateId}_thumb.png`);
      if (Buffer.isBuffer(thumbnail)) {
        fs.writeFileSync(thumbnailPath, thumbnail);
      } else if (typeof thumbnail === 'string' && fs.existsSync(thumbnail)) {
        fs.copyFileSync(thumbnail, thumbnailPath);
      }
    }

    const now = Date.now();

    // Check if template exists
    const existing = this.getTemplate(templateId);
    
    if (existing) {
      // Update existing template
      const stmt = this.db.prepare(`
        UPDATE templates SET
          name = ?, description = ?, author = ?, version = ?,
          category = ?, tags = ?, thumbnail = ?, workflow_path = ?,
          model_requirements = ?, updated_at = ?
        WHERE id = ?
      `);

      stmt.run(
        name,
        description,
        author,
        version,
        category,
        JSON.stringify(tags),
        thumbnailPath,
        workflowPath,
        JSON.stringify(modelRequirements),
        now,
        templateId
      );

      // Save version history
      this.saveVersion(templateId, version, workflowPath, metadata.changelog);
    } else {
      // Insert new template
      const stmt = this.db.prepare(`
        INSERT INTO templates (
          id, name, description, author, version, category, tags,
          thumbnail, workflow_path, model_requirements, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        templateId,
        name,
        description,
        author,
        version,
        category,
        JSON.stringify(tags),
        thumbnailPath,
        workflowPath,
        JSON.stringify(modelRequirements),
        now,
        now
      );

      // Save initial version
      this.saveVersion(templateId, version, workflowPath, 'Initial version');
    }

    // Track analytics
    this.trackEvent(templateId, 'saved', { version });

    return {
      id: templateId,
      name,
      version,
      path: workflowPath,
    };
  }

  /**
   * Save template version
   * @param {string} templateId - Template ID
   * @param {string} version - Version string
   * @param {string} workflowPath - Path to workflow file
   * @param {string} changelog - Version changelog
   */
  saveVersion(templateId, version, workflowPath, changelog = '') {
    // Create version-specific copy
    const versionPath = path.join(
      this.templatesDir,
      'versions',
      `${templateId}_v${version}.json`
    );

    const versionsDir = path.dirname(versionPath);
    if (!fs.existsSync(versionsDir)) {
      fs.mkdirSync(versionsDir, { recursive: true });
    }

    fs.copyFileSync(workflowPath, versionPath);

    const stmt = this.db.prepare(`
      INSERT INTO template_versions (
        template_id, version, workflow_path, changelog, created_at
      ) VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(templateId, version, versionPath, changelog, Date.now());
  }

  /**
   * Load template by ID
   * @param {string} templateId - Template ID
   * @param {string} version - Optional version (defaults to latest)
   * @returns {Object} Template with workflow
   */
  loadTemplate(templateId, version = null) {
    const template = this.getTemplate(templateId);
    if (!template) {
      throw new Error(`Template not found: ${templateId}`);
    }

    let workflowPath = template.workflow_path;

    // Load specific version if requested
    if (version) {
      const versionInfo = this.getVersion(templateId, version);
      if (versionInfo) {
        workflowPath = versionInfo.workflow_path;
      }
    }

    // Load workflow
    const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

    // Validate compatibility
    const compatibility = this.checkCompatibility(workflow);

    // Increment usage count
    this.incrementUsageCount(templateId);

    // Track analytics
    this.trackEvent(templateId, 'loaded', { version: version || template.version });

    return {
      ...template,
      workflow,
      compatibility,
    };
  }

  /**
   * Get template metadata
   * @param {string} templateId - Template ID
   * @returns {Object|null} Template metadata
   */
  getTemplate(templateId) {
    const stmt = this.db.prepare('SELECT * FROM templates WHERE id = ?');
    const row = stmt.get(templateId);
    
    if (!row) return null;

    return this.rowToTemplate(row);
  }

  /**
   * Get all templates
   * @param {Object} filters - Filter options
   * @returns {Array} List of templates
   */
  getTemplates(filters = {}) {
    const {
      category = null,
      tags = [],
      search = null,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 100,
      offset = 0,
      isFavorite = null,
      isCommunity = null,
    } = filters;

    let query = 'SELECT * FROM templates WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (tags.length > 0) {
      // Search for any of the tags
      const tagConditions = tags.map(() => 'tags LIKE ?').join(' OR ');
      query += ` AND (${tagConditions})`;
      tags.forEach(tag => params.push(`%"${tag}"%`));
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (isFavorite !== null) {
      query += ' AND is_favorite = ?';
      params.push(isFavorite ? 1 : 0);
    }

    if (isCommunity !== null) {
      query += ' AND is_community = ?';
      params.push(isCommunity ? 1 : 0);
    }

    const validSortColumns = ['created_at', 'updated_at', 'usage_count', 'name', 'rating'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortColumn} ${order} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params);

    return rows.map(row => this.rowToTemplate(row));
  }

  /**
   * Get template versions
   * @param {string} templateId - Template ID
   * @returns {Array} List of versions
   */
  getVersions(templateId) {
    const stmt = this.db.prepare(`
      SELECT * FROM template_versions
      WHERE template_id = ?
      ORDER BY created_at DESC
    `);

    return stmt.all(templateId);
  }

  /**
   * Get specific version
   * @param {string} templateId - Template ID
   * @param {string} version - Version string
   * @returns {Object|null} Version info
   */
  getVersion(templateId, version) {
    const stmt = this.db.prepare(`
      SELECT * FROM template_versions
      WHERE template_id = ? AND version = ?
    `);

    return stmt.get(templateId, version);
  }

  /**
   * Delete template
   * @param {string} templateId - Template ID
   * @returns {boolean} Success
   */
  deleteTemplate(templateId) {
    const template = this.getTemplate(templateId);
    if (!template) return false;

    // Delete files
    if (fs.existsSync(template.workflow_path)) {
      fs.unlinkSync(template.workflow_path);
    }

    if (template.thumbnail && fs.existsSync(template.thumbnail)) {
      fs.unlinkSync(template.thumbnail);
    }

    // Delete version files
    const versions = this.getVersions(templateId);
    versions.forEach(version => {
      if (fs.existsSync(version.workflow_path)) {
        fs.unlinkSync(version.workflow_path);
      }
    });

    // Delete from database
    this.db.prepare('DELETE FROM template_analytics WHERE template_id = ?').run(templateId);
    this.db.prepare('DELETE FROM template_versions WHERE template_id = ?').run(templateId);
    this.db.prepare('DELETE FROM templates WHERE id = ?').run(templateId);

    return true;
  }

  /**
   * Export template for sharing
   * @param {string} templateId - Template ID
   * @param {string} version - Optional version
   * @returns {Object} Exportable template package
   */
  exportTemplate(templateId, version = null) {
    const template = this.loadTemplate(templateId, version);

    return {
      id: template.id,
      name: template.name,
      description: template.description,
      author: template.author,
      version: version || template.version,
      category: template.category,
      tags: template.tags,
      model_requirements: template.model_requirements,
      workflow: template.workflow,
      created_at: template.created_at,
      thumbnail: template.thumbnail ? fs.readFileSync(template.thumbnail).toString('base64') : null,
      metadata: {
        exported_at: Date.now(),
        exporter_version: '1.0.0',
      },
    };
  }

  /**
   * Import template from package
   * @param {Object} templatePackage - Template package
   * @returns {Object} Imported template info
   */
  importTemplate(templatePackage) {
    const {
      workflow,
      name,
      description,
      author,
      version,
      category,
      tags,
      thumbnail,
      model_requirements,
    } = templatePackage;

    // Decode thumbnail if present
    let thumbnailBuffer = null;
    if (thumbnail) {
      thumbnailBuffer = Buffer.from(thumbnail, 'base64');
    }

    // Save as new template
    return this.saveTemplate(workflow, {
      name,
      description,
      author,
      version,
      category,
      tags,
      thumbnail: thumbnailBuffer,
      is_community: true,
    });
  }

  /**
   * Compare two workflow versions
   * @param {string} templateId - Template ID
   * @param {string} version1 - First version
   * @param {string} version2 - Second version
   * @returns {Object} Diff result
   */
  compareVersions(templateId, version1, version2) {
    const v1Info = this.getVersion(templateId, version1);
    const v2Info = this.getVersion(templateId, version2);

    if (!v1Info || !v2Info) {
      throw new Error('Version not found');
    }

    const workflow1 = JSON.parse(fs.readFileSync(v1Info.workflow_path, 'utf8'));
    const workflow2 = JSON.parse(fs.readFileSync(v2Info.workflow_path, 'utf8'));

    return this.diffWorkflows(workflow1, workflow2);
  }

  /**
   * Generate diff between two workflows
   * @param {Object} workflow1 - First workflow
   * @param {Object} workflow2 - Second workflow
   * @returns {Object} Diff result
   */
  diffWorkflows(workflow1, workflow2) {
    const diff = {
      added: [],
      removed: [],
      modified: [],
      unchanged: [],
    };

    const nodes1 = Object.keys(workflow1);
    const nodes2 = Object.keys(workflow2);

    // Find added nodes
    nodes2.forEach(nodeId => {
      if (!nodes1.includes(nodeId)) {
        diff.added.push({
          nodeId,
          node: workflow2[nodeId],
        });
      }
    });

    // Find removed nodes
    nodes1.forEach(nodeId => {
      if (!nodes2.includes(nodeId)) {
        diff.removed.push({
          nodeId,
          node: workflow1[nodeId],
        });
      }
    });

    // Find modified nodes
    nodes1.forEach(nodeId => {
      if (nodes2.includes(nodeId)) {
        const node1 = workflow1[nodeId];
        const node2 = workflow2[nodeId];

        if (JSON.stringify(node1) !== JSON.stringify(node2)) {
          diff.modified.push({
            nodeId,
            before: node1,
            after: node2,
            changes: this.diffNodes(node1, node2),
          });
        } else {
          diff.unchanged.push(nodeId);
        }
      }
    });

    return diff;
  }

  /**
   * Generate diff between two nodes
   * @param {Object} node1 - First node
   * @param {Object} node2 - Second node
   * @returns {Array} List of changes
   */
  diffNodes(node1, node2) {
    const changes = [];

    // Check class_type
    if (node1.class_type !== node2.class_type) {
      changes.push({
        field: 'class_type',
        before: node1.class_type,
        after: node2.class_type,
      });
    }

    // Check inputs
    const inputs1 = node1.inputs || {};
    const inputs2 = node2.inputs || {};

    Object.keys({ ...inputs1, ...inputs2 }).forEach(inputName => {
      const val1 = JSON.stringify(inputs1[inputName]);
      const val2 = JSON.stringify(inputs2[inputName]);

      if (val1 !== val2) {
        changes.push({
          field: `inputs.${inputName}`,
          before: inputs1[inputName],
          after: inputs2[inputName],
        });
      }
    });

    // Check position
    if (JSON.stringify(node1.pos) !== JSON.stringify(node2.pos)) {
      changes.push({
        field: 'pos',
        before: node1.pos,
        after: node2.pos,
      });
    }

    return changes;
  }

  /**
   * Check workflow compatibility with installed models
   * @param {Object} workflow - Workflow to check
   * @returns {Object} Compatibility result
   */
  checkCompatibility(workflow) {
    const requirements = this.extractModelRequirements(workflow);
    const compatibility = {
      compatible: true,
      missing: [],
      available: [],
      warnings: [],
    };

    if (!this.modelRegistry) {
      compatibility.warnings.push('Model registry not available');
      return compatibility;
    }

    const installedModels = this.modelRegistry.getAllModels();

    requirements.forEach(req => {
      const found = installedModels.find(model => 
        model.name === req.name || model.path.includes(req.name)
      );

      if (found) {
        compatibility.available.push(req);
      } else {
        compatibility.missing.push(req);
        compatibility.compatible = false;
      }
    });

    return compatibility;
  }

  /**
   * Extract model requirements from workflow
   * @param {Object} workflow - Workflow
   * @returns {Array} List of required models
   */
  extractModelRequirements(workflow) {
    const requirements = [];
    const modelLoaderTypes = [
      'CheckpointLoaderSimple',
      'CheckpointLoader',
      'LoraLoader',
      'ControlNetLoader',
      'VAELoader',
    ];

    Object.entries(workflow).forEach(([nodeId, node]) => {
      if (modelLoaderTypes.includes(node.class_type)) {
        const inputs = node.inputs || {};
        
        // Extract model name from inputs
        Object.entries(inputs).forEach(([key, value]) => {
          if (typeof value === 'string' && (
            key.includes('name') || 
            key.includes('ckpt') || 
            key.includes('lora') ||
            key.includes('control') ||
            key.includes('vae')
          )) {
            requirements.push({
              type: node.class_type,
              name: value,
              nodeId,
            });
          }
        });
      }
    });

    return requirements;
  }

  /**
   * Toggle favorite status
   * @param {string} templateId - Template ID
   * @returns {boolean} New favorite status
   */
  toggleFavorite(templateId) {
    const template = this.getTemplate(templateId);
    if (!template) return false;

    const newStatus = template.is_favorite ? 0 : 1;
    
    this.db.prepare('UPDATE templates SET is_favorite = ? WHERE id = ?')
      .run(newStatus, templateId);

    this.trackEvent(templateId, newStatus ? 'favorited' : 'unfavorited');

    return newStatus === 1;
  }

  /**
   * Update template metadata
   * @param {string} templateId - Template ID
   * @param {Object} metadata - Metadata to update
   */
  updateMetadata(templateId, metadata) {
    const fields = [];
    const values = [];

    const allowedFields = ['name', 'description', 'author', 'category', 'tags'];
    
    allowedFields.forEach(field => {
      if (metadata[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(field === 'tags' ? JSON.stringify(metadata[field]) : metadata[field]);
      }
    });

    if (fields.length === 0) return;

    fields.push('updated_at = ?');
    values.push(Date.now());
    values.push(templateId);

    const stmt = this.db.prepare(`
      UPDATE templates SET ${fields.join(', ')} WHERE id = ?
    `);

    stmt.run(...values);

    this.trackEvent(templateId, 'metadata_updated', metadata);
  }

  /**
   * Generate thumbnail from execution results
   * @param {string} templateId - Template ID
   * @param {string} imagePath - Path to result image
   */
  generateThumbnail(templateId, imagePath) {
    if (!fs.existsSync(imagePath)) {
      throw new Error('Image file not found');
    }

    const thumbnailPath = path.join(this.templatesDir, `${templateId}_thumb.png`);
    
    // For now, just copy the image
    // In production, you'd want to resize it
    fs.copyFileSync(imagePath, thumbnailPath);

    this.db.prepare('UPDATE templates SET thumbnail = ? WHERE id = ?')
      .run(thumbnailPath, templateId);
  }

  /**
   * Increment usage count
   * @param {string} templateId - Template ID
   */
  incrementUsageCount(templateId) {
    this.db.prepare('UPDATE templates SET usage_count = usage_count + 1 WHERE id = ?')
      .run(templateId);
  }

  /**
   * Track analytics event
   * @param {string} templateId - Template ID
   * @param {string} eventType - Event type
   * @param {Object} eventData - Event data
   */
  trackEvent(templateId, eventType, eventData = {}) {
    const stmt = this.db.prepare(`
      INSERT INTO template_analytics (template_id, event_type, event_data, timestamp)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(templateId, eventType, JSON.stringify(eventData), Date.now());
  }

  /**
   * Get template analytics
   * @param {string} templateId - Template ID
   * @param {Object} options - Query options
   * @returns {Array} Analytics events
   */
  getAnalytics(templateId, options = {}) {
    const { eventType = null, startDate = null, endDate = null, limit = 100 } = options;

    let query = 'SELECT * FROM template_analytics WHERE template_id = ?';
    const params = [templateId];

    if (eventType) {
      query += ' AND event_type = ?';
      params.push(eventType);
    }

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(limit);

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  /**
   * Get template categories
   * @returns {Array} List of categories with counts
   */
  getCategories() {
    const stmt = this.db.prepare(`
      SELECT category, COUNT(*) as count
      FROM templates
      GROUP BY category
      ORDER BY count DESC
    `);

    return stmt.all();
  }

  /**
   * Backup templates to file
   * @param {string} backupPath - Path to backup file
   * @returns {Object} Backup info
   */
  backupTemplates(backupPath) {
    const templates = this.getTemplates({ limit: 10000 });
    const backup = {
      version: '1.0.0',
      created_at: Date.now(),
      templates: templates.map(t => this.exportTemplate(t.id)),
    };

    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));

    return {
      count: templates.length,
      path: backupPath,
      size: fs.statSync(backupPath).size,
    };
  }

  /**
   * Restore templates from backup
   * @param {string} backupPath - Path to backup file
   * @returns {Object} Restore info
   */
  restoreTemplates(backupPath) {
    const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    const results = {
      imported: 0,
      failed: 0,
      errors: [],
    };

    backup.templates.forEach(template => {
      try {
        this.importTemplate(template);
        results.imported++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          template: template.name,
          error: error.message,
        });
      }
    });

    return results;
  }

  /**
   * Generate template ID
   * @param {string} name - Template name
   * @returns {string} Template ID
   */
  generateTemplateId(name) {
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const hash = crypto.createHash('md5').update(name + Date.now()).digest('hex').substring(0, 8);
    return `${base}-${hash}`;
  }

  /**
   * Convert database row to template object
   * @param {Object} row - Database row
   * @returns {Object} Template object
   */
  rowToTemplate(row) {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      author: row.author,
      version: row.version,
      category: row.category,
      tags: JSON.parse(row.tags || '[]'),
      thumbnail: row.thumbnail,
      workflow_path: row.workflow_path,
      model_requirements: JSON.parse(row.model_requirements || '[]'),
      created_at: row.created_at,
      updated_at: row.updated_at,
      usage_count: row.usage_count,
      is_favorite: row.is_favorite === 1,
      is_community: row.is_community === 1,
      community_url: row.community_url,
      rating: row.rating,
      downloads: row.downloads,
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

module.exports = WorkflowTemplateManager;

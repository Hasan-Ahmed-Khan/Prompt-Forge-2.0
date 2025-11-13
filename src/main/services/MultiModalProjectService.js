/**
 * MultiModalProjectService - Organize multi-modal content into projects
 */

const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class MultiModalProjectService {
  constructor(options = {}) {
    this.projectsDir = options.projectsDir || path.join(process.cwd(), 'projects');
    this.database = options.database;
  }

  /**
   * Initialize service
   */
  async initialize() {
    await fs.mkdir(this.projectsDir, { recursive: true });
    
    if (this.database) {
      await this.createTables();
    }
  }

  /**
   * Create database tables
   */
  async createTables() {
    const createProjectsTable = `
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        tags TEXT,
        metadata TEXT
      )
    `;

    const createProjectItemsTable = `
      CREATE TABLE IF NOT EXISTS project_items (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        item_type TEXT NOT NULL,
        added_at TEXT NOT NULL,
        order_index INTEGER,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `;

    await this.database.exec(createProjectsTable);
    await this.database.exec(createProjectItemsTable);
  }

  /**
   * Create a new project
   * @param {Object} projectData - Project data
   * @returns {Promise<Object>} Created project
   */
  async createProject(projectData) {
    const project = {
      id: uuidv4(),
      name: projectData.name || 'Untitled Project',
      description: projectData.description || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: projectData.tags || [],
      metadata: projectData.metadata || {},
    };

    // Create project directory
    const projectDir = path.join(this.projectsDir, project.id);
    await fs.mkdir(projectDir, { recursive: true });

    // Save to database
    if (this.database) {
      await this.database.run(
        `INSERT INTO projects (id, name, description, created_at, updated_at, tags, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          project.id,
          project.name,
          project.description,
          project.createdAt,
          project.updatedAt,
          JSON.stringify(project.tags),
          JSON.stringify(project.metadata),
        ]
      );
    }

    // Save project file
    await this.saveProjectFile(project);

    return project;
  }

  /**
   * Get project by ID
   * @param {string} projectId - Project ID
   * @returns {Promise<Object|null>} Project or null
   */
  async getProject(projectId) {
    if (this.database) {
      const row = await this.database.get(
        'SELECT * FROM projects WHERE id = ?',
        [projectId]
      );

      if (row) {
        return {
          id: row.id,
          name: row.name,
          description: row.description,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          tags: JSON.parse(row.tags || '[]'),
          metadata: JSON.parse(row.metadata || '{}'),
        };
      }
    }

    // Fallback to file system
    const projectFile = path.join(this.projectsDir, projectId, 'project.json');
    try {
      const data = await fs.readFile(projectFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  /**
   * Update project
   * @param {string} projectId - Project ID
   * @param {Object} updates - Updates to apply
   * @returns {Promise<Object>} Updated project
   */
  async updateProject(projectId, updates) {
    const project = await this.getProject(projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    // Apply updates
    Object.assign(project, updates);
    project.updatedAt = new Date().toISOString();

    // Update database
    if (this.database) {
      await this.database.run(
        `UPDATE projects 
         SET name = ?, description = ?, updated_at = ?, tags = ?, metadata = ?
         WHERE id = ?`,
        [
          project.name,
          project.description,
          project.updatedAt,
          JSON.stringify(project.tags),
          JSON.stringify(project.metadata),
          projectId,
        ]
      );
    }

    // Update project file
    await this.saveProjectFile(project);

    return project;
  }

  /**
   * Delete project
   * @param {string} projectId - Project ID
   */
  async deleteProject(projectId) {
    // Delete from database
    if (this.database) {
      await this.database.run('DELETE FROM projects WHERE id = ?', [projectId]);
    }

    // Delete project directory
    const projectDir = path.join(this.projectsDir, projectId);
    try {
      await fs.rm(projectDir, { recursive: true, force: true });
    } catch (error) {
      console.warn(`Failed to delete project directory: ${error.message}`);
    }
  }

  /**
   * List all projects
   * @param {Object} options - Query options
   * @returns {Promise<Array>} List of projects
   */
  async listProjects(options = {}) {
    if (this.database) {
      let query = 'SELECT * FROM projects';
      const params = [];

      // Add filters
      if (options.tags && options.tags.length > 0) {
        // This is a simplified tag filter - in production, you'd want a proper JSON query
        query += ' WHERE tags LIKE ?';
        params.push(`%${options.tags[0]}%`);
      }

      // Add sorting
      query += ' ORDER BY updated_at DESC';

      // Add pagination
      if (options.limit) {
        query += ' LIMIT ?';
        params.push(options.limit);
      }
      if (options.offset) {
        query += ' OFFSET ?';
        params.push(options.offset);
      }

      const rows = await this.database.all(query, params);

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        tags: JSON.parse(row.tags || '[]'),
        metadata: JSON.parse(row.metadata || '{}'),
      }));
    }

    // Fallback to file system
    const projects = [];
    const entries = await fs.readdir(this.projectsDir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const project = await this.getProject(entry.name);
        if (project) {
          projects.push(project);
        }
      }
    }

    return projects.sort((a, b) => 
      new Date(b.updatedAt) - new Date(a.updatedAt)
    );
  }

  /**
   * Add item to project
   * @param {string} projectId - Project ID
   * @param {Object} item - Item to add
   * @returns {Promise<void>}
   */
  async addItemToProject(projectId, item) {
    const project = await this.getProject(projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    // Get current max order
    let maxOrder = 0;
    if (this.database) {
      const result = await this.database.get(
        'SELECT MAX(order_index) as max_order FROM project_items WHERE project_id = ?',
        [projectId]
      );
      maxOrder = result?.max_order || 0;
    }

    // Add to database
    if (this.database) {
      await this.database.run(
        `INSERT INTO project_items (id, project_id, item_id, item_type, added_at, order_index)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          projectId,
          item.id,
          item.type,
          new Date().toISOString(),
          maxOrder + 1,
        ]
      );
    }

    // Update project timestamp
    await this.updateProject(projectId, {});
  }

  /**
   * Remove item from project
   * @param {string} projectId - Project ID
   * @param {string} itemId - Item ID
   */
  async removeItemFromProject(projectId, itemId) {
    if (this.database) {
      await this.database.run(
        'DELETE FROM project_items WHERE project_id = ? AND item_id = ?',
        [projectId, itemId]
      );
    }

    // Update project timestamp
    await this.updateProject(projectId, {});
  }

  /**
   * Get project items
   * @param {string} projectId - Project ID
   * @returns {Promise<Array>} List of items
   */
  async getProjectItems(projectId) {
    if (this.database) {
      const rows = await this.database.all(
        'SELECT * FROM project_items WHERE project_id = ? ORDER BY order_index',
        [projectId]
      );

      return rows.map(row => ({
        id: row.id,
        projectId: row.project_id,
        itemId: row.item_id,
        itemType: row.item_type,
        addedAt: row.added_at,
        orderIndex: row.order_index,
      }));
    }

    return [];
  }

  /**
   * Reorder project items
   * @param {string} projectId - Project ID
   * @param {Array} itemIds - Ordered list of item IDs
   */
  async reorderProjectItems(projectId, itemIds) {
    if (this.database) {
      for (let i = 0; i < itemIds.length; i++) {
        await this.database.run(
          'UPDATE project_items SET order_index = ? WHERE project_id = ? AND item_id = ?',
          [i, projectId, itemIds[i]]
        );
      }
    }

    // Update project timestamp
    await this.updateProject(projectId, {});
  }

  /**
   * Save project file
   * @param {Object} project - Project data
   */
  async saveProjectFile(project) {
    const projectDir = path.join(this.projectsDir, project.id);
    const projectFile = path.join(projectDir, 'project.json');
    
    await fs.mkdir(projectDir, { recursive: true });
    await fs.writeFile(projectFile, JSON.stringify(project, null, 2));
  }

  /**
   * Search projects
   * @param {string} query - Search query
   * @returns {Promise<Array>} Matching projects
   */
  async searchProjects(query) {
    const allProjects = await this.listProjects();
    const lowerQuery = query.toLowerCase();

    return allProjects.filter(project =>
      project.name.toLowerCase().includes(lowerQuery) ||
      project.description.toLowerCase().includes(lowerQuery) ||
      project.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Get project statistics
   * @param {string} projectId - Project ID
   * @returns {Promise<Object>} Statistics
   */
  async getProjectStatistics(projectId) {
    const items = await this.getProjectItems(projectId);
    
    const stats = {
      totalItems: items.length,
      itemsByType: {},
    };

    for (const item of items) {
      stats.itemsByType[item.itemType] = (stats.itemsByType[item.itemType] || 0) + 1;
    }

    return stats;
  }
}

module.exports = MultiModalProjectService;

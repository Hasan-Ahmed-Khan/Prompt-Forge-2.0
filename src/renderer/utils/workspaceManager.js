/**
 * Workspace Manager
 * Manages multiple workspaces with save/load functionality
 */

export class WorkspaceManager {
  constructor() {
    this.storageKey = 'comfyui-workspaces';
    this.currentWorkspaceKey = 'comfyui-current-workspace';
    this.workspaces = this.loadWorkspaces();
    this.currentWorkspaceId = this.loadCurrentWorkspaceId();
  }

  /**
   * Load all workspaces from localStorage
   */
  loadWorkspaces() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load workspaces:', error);
    }
    
    // Return default workspace
    return {
      'default': {
        id: 'default',
        name: 'Default Workspace',
        nodes: [],
        edges: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    };
  }

  /**
   * Save all workspaces to localStorage
   */
  saveWorkspaces() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.workspaces));
    } catch (error) {
      console.error('Failed to save workspaces:', error);
    }
  }

  /**
   * Load current workspace ID
   */
  loadCurrentWorkspaceId() {
    try {
      const id = localStorage.getItem(this.currentWorkspaceKey);
      return id || 'default';
    } catch (error) {
      console.error('Failed to load current workspace ID:', error);
      return 'default';
    }
  }

  /**
   * Save current workspace ID
   */
  saveCurrentWorkspaceId(id) {
    try {
      localStorage.setItem(this.currentWorkspaceKey, id);
      this.currentWorkspaceId = id;
    } catch (error) {
      console.error('Failed to save current workspace ID:', error);
    }
  }

  /**
   * Get all workspaces
   */
  getAllWorkspaces() {
    return Object.values(this.workspaces);
  }

  /**
   * Get current workspace
   */
  getCurrentWorkspace() {
    return this.workspaces[this.currentWorkspaceId] || this.workspaces['default'];
  }

  /**
   * Get workspace by ID
   */
  getWorkspace(id) {
    return this.workspaces[id];
  }

  /**
   * Create new workspace
   */
  createWorkspace(name = 'New Workspace') {
    const id = `workspace-${Date.now()}`;
    const workspace = {
      id,
      name,
      nodes: [],
      edges: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    
    this.workspaces[id] = workspace;
    this.saveWorkspaces();
    return workspace;
  }

  /**
   * Update workspace
   */
  updateWorkspace(id, data) {
    if (!this.workspaces[id]) {
      console.error(`Workspace ${id} not found`);
      return null;
    }

    this.workspaces[id] = {
      ...this.workspaces[id],
      ...data,
      updatedAt: Date.now(),
    };
    
    this.saveWorkspaces();
    return this.workspaces[id];
  }

  /**
   * Save current workspace state
   */
  saveCurrentWorkspaceState(nodes, edges) {
    const workspace = this.getCurrentWorkspace();
    if (workspace) {
      this.updateWorkspace(workspace.id, { nodes, edges });
    }
  }

  /**
   * Rename workspace
   */
  renameWorkspace(id, newName) {
    return this.updateWorkspace(id, { name: newName });
  }

  /**
   * Delete workspace
   */
  deleteWorkspace(id) {
    if (id === 'default') {
      console.error('Cannot delete default workspace');
      return false;
    }

    if (!this.workspaces[id]) {
      console.error(`Workspace ${id} not found`);
      return false;
    }

    delete this.workspaces[id];
    this.saveWorkspaces();

    // If deleting current workspace, switch to default
    if (this.currentWorkspaceId === id) {
      this.switchWorkspace('default');
    }

    return true;
  }

  /**
   * Switch to workspace
   */
  switchWorkspace(id) {
    if (!this.workspaces[id]) {
      console.error(`Workspace ${id} not found`);
      return null;
    }

    this.saveCurrentWorkspaceId(id);
    return this.workspaces[id];
  }

  /**
   * Clear current workspace
   */
  clearCurrentWorkspace() {
    const workspace = this.getCurrentWorkspace();
    if (workspace) {
      this.updateWorkspace(workspace.id, { nodes: [], edges: [] });
    }
  }

  /**
   * Duplicate workspace
   */
  duplicateWorkspace(id) {
    const workspace = this.workspaces[id];
    if (!workspace) {
      console.error(`Workspace ${id} not found`);
      return null;
    }

    const newWorkspace = this.createWorkspace(`${workspace.name} (Copy)`);
    this.updateWorkspace(newWorkspace.id, {
      nodes: JSON.parse(JSON.stringify(workspace.nodes)),
      edges: JSON.parse(JSON.stringify(workspace.edges)),
    });

    return newWorkspace;
  }

  /**
   * Export workspace to JSON
   */
  exportWorkspace(id) {
    const workspace = this.workspaces[id];
    if (!workspace) {
      console.error(`Workspace ${id} not found`);
      return null;
    }

    return {
      name: workspace.name,
      nodes: workspace.nodes,
      edges: workspace.edges,
      exportedAt: Date.now(),
    };
  }

  /**
   * Import workspace from JSON
   */
  importWorkspace(data, name = null) {
    const workspace = this.createWorkspace(name || data.name || 'Imported Workspace');
    this.updateWorkspace(workspace.id, {
      nodes: data.nodes || [],
      edges: data.edges || [],
    });

    return workspace;
  }
}

export default WorkspaceManager;

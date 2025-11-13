/**
 * Nodes API for Renderer Process
 * Provides easy access to node functionality from renderer
 */

const { ipcRenderer } = require('electron');

class NodesAPI {
  constructor() {
    this.initialized = false;
  }

  /**
   * Initialize the node system
   */
  async initialize() {
    const result = await ipcRenderer.invoke('nodes:initialize');
    if (result.success) {
      this.initialized = true;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Get all available node types
   * @returns {Promise<Array<string>>}
   */
  async getAvailableTypes() {
    const result = await ipcRenderer.invoke('nodes:getAvailableTypes');
    if (result.success) {
      return result.types;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Get metadata for a specific node type
   * @param {string} nodeType
   * @returns {Promise<object>}
   */
  async getMetadata(nodeType) {
    const result = await ipcRenderer.invoke('nodes:getMetadata', nodeType);
    if (result.success) {
      return result.metadata;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Get metadata for all node types
   * @returns {Promise<object>}
   */
  async getAllMetadata() {
    const result = await ipcRenderer.invoke('nodes:getAllMetadata');
    if (result.success) {
      return result.metadata;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Create a new node instance
   * @param {string} nodeType
   * @param {string} nodeId
   * @returns {Promise<object>}
   */
  async createNode(nodeType, nodeId) {
    const result = await ipcRenderer.invoke('nodes:create', nodeType, nodeId);
    if (result.success) {
      return result.node;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Execute a node
   * @param {string} nodeId
   * @param {object} inputs
   * @returns {Promise<object>}
   */
  async executeNode(nodeId, inputs) {
    const result = await ipcRenderer.invoke('nodes:execute', nodeId, inputs);
    if (result.success) {
      return result.result;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Delete a node
   * @param {string} nodeId
   */
  async deleteNode(nodeId) {
    const result = await ipcRenderer.invoke('nodes:delete', nodeId);
    if (!result.success) {
      throw new Error(result.error);
    }
  }

  /**
   * Clear all nodes
   */
  async clearAll() {
    const result = await ipcRenderer.invoke('nodes:clearAll');
    if (!result.success) {
      throw new Error(result.error);
    }
  }

  /**
   * Load a workflow
   * @param {object} workflowData
   * @returns {Promise<Array>}
   */
  async loadWorkflow(workflowData) {
    const result = await ipcRenderer.invoke('nodes:loadWorkflow', workflowData);
    if (result.success) {
      return result.nodes;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Get available models of a specific type
   * @param {string} modelType - e.g., 'checkpoints', 'loras', 'vae'
   * @returns {Promise<Array<string>>}
   */
  async getAvailableModels(modelType) {
    const result = await ipcRenderer.invoke('nodes:getAvailableModels', modelType);
    if (result.success) {
      return result.models;
    } else {
      throw new Error(result.error);
    }
  }

  /**
   * Shutdown the node system
   */
  async shutdown() {
    const result = await ipcRenderer.invoke('nodes:shutdown');
    if (!result.success) {
      throw new Error(result.error);
    }
    this.initialized = false;
  }
}

// Export singleton instance
module.exports = new NodesAPI();

/**
 * IPC Handlers for Node Operations
 * Exposes node functionality to renderer process
 */

const { ipcMain } = require('electron');
const { getInstance: getNodeManager } = require('../services/NodeManager');

/**
 * Register all node-related IPC handlers
 */
function registerNodeHandlers() {
  const nodeManager = getNodeManager();

  // Initialize node system
  ipcMain.handle('nodes:initialize', async () => {
    try {
      await nodeManager.initialize();
      return { success: true };
    } catch (error) {
      console.error('Failed to initialize nodes:', error);
      return { success: false, error: error.message };
    }
  });

  // Get available node types
  ipcMain.handle('nodes:getAvailableTypes', async () => {
    try {
      const types = nodeManager.getAvailableNodeTypes();
      return { success: true, types };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Get node metadata
  ipcMain.handle('nodes:getMetadata', async (event, nodeType) => {
    try {
      const metadata = nodeManager.getNodeMetadata(nodeType);
      return { success: true, metadata };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Get all node metadata
  ipcMain.handle('nodes:getAllMetadata', async () => {
    try {
      const metadata = nodeManager.getAllNodeMetadata();
      return { success: true, metadata };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Create a node
  ipcMain.handle('nodes:create', async (event, nodeType, nodeId) => {
    try {
      const node = nodeManager.createNode(nodeType, nodeId);
      return { 
        success: true, 
        node: {
          id: node.id,
          type: node.type
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Execute a node
  ipcMain.handle('nodes:execute', async (event, nodeId, inputs) => {
    try {
      const result = await nodeManager.executeNode(nodeId, inputs);
      return { success: true, result };
    } catch (error) {
      console.error(`Node execution failed (${nodeId}):`, error);
      return { success: false, error: error.message };
    }
  });

  // Delete a node
  ipcMain.handle('nodes:delete', async (event, nodeId) => {
    try {
      nodeManager.deleteNode(nodeId);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Clear all nodes
  ipcMain.handle('nodes:clearAll', async () => {
    try {
      nodeManager.clearAll();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Load workflow
  ipcMain.handle('nodes:loadWorkflow', async (event, workflowData) => {
    try {
      const nodes = nodeManager.loadWorkflow(workflowData);
      const nodeList = Array.from(nodes.entries()).map(([id, node]) => ({
        id,
        type: node.type
      }));
      return { success: true, nodes: nodeList };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Get available models
  ipcMain.handle('nodes:getAvailableModels', async (event, modelType) => {
    try {
      const bridge = nodeManager.pythonBridge;
      const result = await bridge.getAvailableModels(modelType);
      return { success: true, models: result.models };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Shutdown node system
  ipcMain.handle('nodes:shutdown', async () => {
    try {
      await nodeManager.shutdown();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

/**
 * Unregister all node-related IPC handlers
 */
function unregisterNodeHandlers() {
  const handlers = [
    'nodes:initialize',
    'nodes:getAvailableTypes',
    'nodes:getMetadata',
    'nodes:getAllMetadata',
    'nodes:create',
    'nodes:execute',
    'nodes:delete',
    'nodes:clearAll',
    'nodes:loadWorkflow',
    'nodes:getAvailableModels',
    'nodes:shutdown'
  ];

  handlers.forEach(handler => {
    ipcMain.removeHandler(handler);
  });
}

module.exports = {
  registerNodeHandlers,
  unregisterNodeHandlers
};

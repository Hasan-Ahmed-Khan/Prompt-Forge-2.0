/**
 * Nodes Integration
 * Main integration point for the node system
 */

const { registerNodeHandlers, unregisterNodeHandlers } = require('../ipc/nodeHandlers');
const { getInstance: getNodeManager } = require('../services/NodeManager');
const { getInstance: getPythonBridge } = require('../services/PythonBridge');

class NodesIntegration {
  constructor() {
    this.initialized = false;
    this.nodeManager = null;
    this.pythonBridge = null;
  }

  /**
   * Initialize the nodes integration
   */
  async initialize() {
    if (this.initialized) {
      console.log('Nodes integration already initialized');
      return;
    }

    console.log('Initializing nodes integration...');

    try {
      // Register IPC handlers
      registerNodeHandlers();
      console.log('✓ IPC handlers registered');

      // Check if Python should be skipped
      if (process.env.SKIP_PYTHON === 'true') {
        console.log('✓ Nodes integration complete (Python skipped)');
        this.initialized = true;
        return {
          success: true,
          nodeCount: 0,
          pythonSkipped: true
        };
      }

      // Get service instances
      this.nodeManager = getNodeManager();
      this.pythonBridge = getPythonBridge();

      // Initialize node manager (which initializes Python bridge)
      await this.nodeManager.initialize();
      console.log('✓ Node manager initialized');
      console.log('✓ Python bridge initialized');

      this.initialized = true;
      console.log('✓ Nodes integration complete');

      // Log available nodes
      const nodeTypes = this.nodeManager.getAvailableNodeTypes();
      console.log(`✓ ${nodeTypes.length} node types available`);

      return {
        success: true,
        nodeCount: nodeTypes.length
      };
    } catch (error) {
      console.error('Failed to initialize nodes integration:', error);
      // Don't throw if Python is optional
      if (process.env.SKIP_PYTHON === 'true') {
        console.log('✓ Continuing without Python bridge');
        this.initialized = true;
        return {
          success: true,
          nodeCount: 0,
          pythonSkipped: true
        };
      }
      throw error;
    }
  }

  /**
   * Shutdown the nodes integration
   */
  async shutdown() {
    if (!this.initialized) {
      return;
    }

    console.log('Shutting down nodes integration...');

    try {
      // Shutdown node manager
      if (this.nodeManager) {
        await this.nodeManager.shutdown();
        console.log('✓ Node manager shutdown');
      }

      // Unregister IPC handlers
      unregisterNodeHandlers();
      console.log('✓ IPC handlers unregistered');

      this.initialized = false;
      console.log('✓ Nodes integration shutdown complete');
    } catch (error) {
      console.error('Error during nodes integration shutdown:', error);
      throw error;
    }
  }

  /**
   * Get integration status
   */
  getStatus() {
    return {
      initialized: this.initialized,
      nodeManager: this.nodeManager !== null,
      pythonBridge: this.pythonBridge !== null && this.pythonBridge.isInitialized,
      nodeCount: this.initialized ? this.nodeManager.getAvailableNodeTypes().length : 0
    };
  }

  /**
   * Restart the integration
   */
  async restart() {
    await this.shutdown();
    await this.initialize();
  }
}

// Singleton instance
let integrationInstance = null;

module.exports = {
  NodesIntegration,
  getInstance: () => {
    if (!integrationInstance) {
      integrationInstance = new NodesIntegration();
    }
    return integrationInstance;
  }
};

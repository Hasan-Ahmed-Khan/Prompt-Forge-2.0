/**
 * Node Manager Service
 * Manages node instances and execution
 */

const { getInstance: getPythonBridge } = require('./PythonBridge');
const nodes = require('../nodes');

class NodeManager {
  constructor() {
    this.pythonBridge = null;
    this.nodeInstances = new Map();
    this.initialized = false;
  }

  /**
   * Initialize the node manager
   */
  async initialize() {
    if (this.initialized) {
      return;
    }

    // Initialize Python bridge
    this.pythonBridge = getPythonBridge();
    await this.pythonBridge.initialize();

    // Set Python bridge on all node classes
    this.injectPythonBridge();

    this.initialized = true;
  }

  /**
   * Inject Python bridge into all node classes
   */
  injectPythonBridge() {
    const nodeClasses = Object.values(nodes);
    
    for (const NodeClass of nodeClasses) {
      if (NodeClass.prototype && typeof NodeClass.prototype.setPythonBridge === 'function') {
        // Store bridge reference on prototype for all instances
        NodeClass.prototype.pythonBridge = this.pythonBridge;
      }
    }
  }

  /**
   * Create a node instance
   * @param {string} nodeType - Type of node to create
   * @param {string} nodeId - Unique ID for the node
   * @returns {BaseNode} - Node instance
   */
  createNode(nodeType, nodeId) {
    const NodeClass = nodes[nodeType];
    
    if (!NodeClass) {
      throw new Error(`Unknown node type: ${nodeType}`);
    }

    const node = new NodeClass(nodeId, nodeType);
    
    // Set Python bridge if not already set
    if (node.setPythonBridge && !node.pythonBridge) {
      node.setPythonBridge(this.pythonBridge);
    }

    this.nodeInstances.set(nodeId, node);
    return node;
  }

  /**
   * Get a node instance by ID
   * @param {string} nodeId - Node ID
   * @returns {BaseNode} - Node instance
   */
  getNode(nodeId) {
    return this.nodeInstances.get(nodeId);
  }

  /**
   * Execute a node
   * @param {string} nodeId - Node ID
   * @param {object} inputs - Node inputs
   * @returns {Promise<object>} - Node outputs
   */
  async executeNode(nodeId, inputs) {
    const node = this.getNode(nodeId);
    
    if (!node) {
      throw new Error(`Node not found: ${nodeId}`);
    }

    return await node.run(inputs);
  }

  /**
   * Delete a node instance
   * @param {string} nodeId - Node ID
   */
  deleteNode(nodeId) {
    this.nodeInstances.delete(nodeId);
  }

  /**
   * Clear all node instances
   */
  clearAll() {
    this.nodeInstances.clear();
  }

  /**
   * Get all available node types
   * @returns {Array<string>} - Array of node type names
   */
  getAvailableNodeTypes() {
    return Object.keys(nodes);
  }

  /**
   * Get node metadata
   * @param {string} nodeType - Node type
   * @returns {object} - Node metadata
   */
  getNodeMetadata(nodeType) {
    const NodeClass = nodes[nodeType];
    
    if (!NodeClass) {
      throw new Error(`Unknown node type: ${nodeType}`);
    }

    return {
      type: nodeType,
      category: NodeClass.CATEGORY ? NodeClass.CATEGORY() : 'unknown',
      description: NodeClass.DESCRIPTION ? NodeClass.DESCRIPTION() : '',
      inputTypes: NodeClass.INPUT_TYPES ? NodeClass.INPUT_TYPES() : {},
      returnTypes: NodeClass.RETURN_TYPES ? NodeClass.RETURN_TYPES() : [],
      returnNames: NodeClass.RETURN_NAMES ? NodeClass.RETURN_NAMES() : [],
      function: NodeClass.FUNCTION ? NodeClass.FUNCTION() : 'execute'
    };
  }

  /**
   * Get all node metadata
   * @returns {object} - Map of node type to metadata
   */
  getAllNodeMetadata() {
    const metadata = {};
    const nodeTypes = this.getAvailableNodeTypes();
    
    for (const nodeType of nodeTypes) {
      try {
        metadata[nodeType] = this.getNodeMetadata(nodeType);
      } catch (error) {
        console.error(`Failed to get metadata for ${nodeType}:`, error);
      }
    }
    
    return metadata;
  }

  /**
   * Load a workflow from JSON
   * @param {object} workflowData - Workflow JSON data
   * @returns {Map<string, BaseNode>} - Map of node ID to node instance
   */
  loadWorkflow(workflowData) {
    const workflowNodes = new Map();
    
    for (const [nodeId, nodeData] of Object.entries(workflowData.nodes || {})) {
      try {
        const node = this.createNode(nodeData.class_type, nodeId);
        workflowNodes.set(nodeId, node);
      } catch (error) {
        console.error(`Failed to create node ${nodeId}:`, error);
      }
    }
    
    return workflowNodes;
  }

  /**
   * Shutdown the node manager
   */
  async shutdown() {
    this.clearAll();
    
    if (this.pythonBridge) {
      await this.pythonBridge.shutdown();
    }
    
    this.initialized = false;
  }
}

// Singleton instance
let managerInstance = null;

module.exports = {
  NodeManager,
  getInstance: () => {
    if (!managerInstance) {
      managerInstance = new NodeManager();
    }
    return managerInstance;
  }
};

/**
 * Node Registry
 * Manages registration and retrieval of node types
 */

class NodeRegistry {
  constructor() {
    this.nodes = new Map();
    this.categories = new Map();
  }

  /**
   * Register a node class
   */
  register(nodeClass) {
    if (!nodeClass.name) {
      throw new Error('Node class must have a name');
    }

    const category = nodeClass.CATEGORY ? nodeClass.CATEGORY() : 'uncategorized';
    
    this.nodes.set(nodeClass.name, nodeClass);
    
    if (!this.categories.has(category)) {
      this.categories.set(category, []);
    }
    this.categories.get(category).push(nodeClass.name);

    console.log(`Registered node: ${nodeClass.name} in category: ${category}`);
  }

  /**
   * Register multiple node classes
   */
  registerMultiple(nodeClasses) {
    for (const nodeClass of nodeClasses) {
      this.register(nodeClass);
    }
  }

  /**
   * Get a node class by name
   */
  get(nodeName) {
    return this.nodes.get(nodeName);
  }

  /**
   * Check if a node type exists
   */
  has(nodeName) {
    return this.nodes.has(nodeName);
  }

  /**
   * Get all registered node names
   */
  getAllNodeNames() {
    return Array.from(this.nodes.keys());
  }

  /**
   * Get all nodes in a category
   */
  getNodesByCategory(category) {
    return this.categories.get(category) || [];
  }

  /**
   * Get all categories
   */
  getAllCategories() {
    return Array.from(this.categories.keys());
  }

  /**
   * Create a node instance
   */
  createNode(nodeName, id) {
    const NodeClass = this.get(nodeName);
    if (!NodeClass) {
      throw new Error(`Node type not found: ${nodeName}`);
    }
    return new NodeClass(id, nodeName);
  }

  /**
   * Get node definitions for UI
   */
  getNodeDefinitions() {
    const definitions = {};
    
    for (const [name, NodeClass] of this.nodes.entries()) {
      definitions[name] = {
        name,
        category: NodeClass.CATEGORY ? NodeClass.CATEGORY() : 'uncategorized',
        description: NodeClass.DESCRIPTION ? NodeClass.DESCRIPTION() : '',
        inputTypes: NodeClass.INPUT_TYPES ? NodeClass.INPUT_TYPES() : {},
        returnTypes: NodeClass.RETURN_TYPES ? NodeClass.RETURN_TYPES() : [],
        returnNames: NodeClass.RETURN_NAMES ? NodeClass.RETURN_NAMES() : [],
        function: NodeClass.FUNCTION ? NodeClass.FUNCTION() : 'execute'
      };
    }
    
    return definitions;
  }

  /**
   * Clear all registered nodes
   */
  clear() {
    this.nodes.clear();
    this.categories.clear();
  }
}

// Singleton instance
const registry = new NodeRegistry();

module.exports = registry;

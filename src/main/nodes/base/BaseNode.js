/**
 * BaseNode
 * Base class for all ComfyUI-style nodes
 */

class BaseNode {
  constructor() {
    // Base constructor
  }

  // Helper method for Python bridge
  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }

  // Helper method to get category
  static getCategory() {
    if (typeof this.CATEGORY === 'function') {
      return this.CATEGORY();
    }
    return this.CATEGORY || 'uncategorized';
  }

  // Helper method to get input types
  static getInputTypes() {
    return this.INPUT_TYPES ? this.INPUT_TYPES() : {};
  }

  // Helper method to get return types
  static getReturnTypes() {
    if (typeof this.RETURN_TYPES === 'function') {
      return this.RETURN_TYPES();
    }
    return this.RETURN_TYPES || [];
  }

  // Helper method for execution
  async execute(inputs) {
    // Default implementation - override in subclasses
    const functionName = this.constructor.FUNCTION || 'execute';
    if (this[functionName]) {
      return await this[functionName](inputs);
    }
    throw new Error(`Node ${this.constructor.name} does not implement ${functionName}`);
  }
}

module.exports = BaseNode;

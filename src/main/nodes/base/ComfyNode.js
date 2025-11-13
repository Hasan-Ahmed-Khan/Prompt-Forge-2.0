/**
 * ComfyNode Base Class
 * Base class for all ComfyUI-style nodes
 */

class ComfyNode {
  constructor() {
    // Base constructor
  }

  // Helper method for Python bridge
  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }

  // Helper method to get category
  static getCategory() {
    return this.CATEGORY || 'uncategorized';
  }

  // Helper method to get input types
  static getInputTypes() {
    return this.INPUT_TYPES ? this.INPUT_TYPES() : {};
  }

  // Helper method to get return types
  static getReturnTypes() {
    return this.RETURN_TYPES || [];
  }
}

module.exports = { ComfyNode };

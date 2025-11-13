/**
 * NodeRegistry - Registry for all ComfyUI-style nodes
 * Handles node registration, discovery, and retrieval
 */

const fs = require('fs');
const path = require('path');
const { generateNodeMetadata } = require('./NodeMetadata');
const { areTypesCompatible } = require('./NodeTypes');

class NodeRegistry {
  constructor() {
    this.nodes = new Map();
    this.categories = new Map();
    this.nodesByCategory = new Map();
  }

  /**
   * Register a node class
   * @param {string} className - Node class name
   * @param {Class} nodeClass - Node class
   */
  register(className, nodeClass) {
    // Validate node class
    if (!nodeClass.INPUT_TYPES || typeof nodeClass.INPUT_TYPES !== 'function') {
      throw new Error(`Node ${className} must have INPUT_TYPES static method`);
    }

    if (!nodeClass.RETURN_TYPES) {
      throw new Error(`Node ${className} must have RETURN_TYPES static property`);
    }

    // Register node
    this.nodes.set(className, nodeClass);

    // Register category - handle both property and function
    let category = 'uncategorized';
    if (typeof nodeClass.CATEGORY === 'function') {
      category = nodeClass.CATEGORY();
    } else if (typeof nodeClass.CATEGORY === 'string') {
      category = nodeClass.CATEGORY;
    }
    
    if (!this.nodesByCategory.has(category)) {
      this.nodesByCategory.set(category, []);
    }
    this.nodesByCategory.get(category).push(className);

    // Update category metadata
    if (!this.categories.has(category)) {
      this.categories.set(category, {
        name: category,
        displayName: this.formatCategoryName(category),
        nodeCount: 0,
      });
    }
    const categoryInfo = this.categories.get(category);
    categoryInfo.nodeCount++;

    console.log(`Registered node: ${className} (${category})`);
  }

  /**
   * Get a node class by name
   * @param {string} className - Node class name
   * @returns {Class|null} Node class or null
   */
  getNode(className) {
    return this.nodes.get(className) || null;
  }

  /**
   * Get all registered nodes
   * @returns {Map} Map of node classes
   */
  getAllNodes() {
    return this.nodes;
  }

  /**
   * Get nodes by category
   * @param {string} category - Category name
   * @returns {Array} Array of node class names
   */
  getNodesByCategory(category) {
    return this.nodesByCategory.get(category) || [];
  }

  /**
   * Get all categories
   * @returns {Array} Array of category info objects
   */
  getCategories() {
    return Array.from(this.categories.values());
  }

  /**
   * Get node metadata
   * @param {string} className - Node class name
   * @returns {Object|null} Node metadata
   */
  getNodeMetadata(className) {
    const nodeClass = this.getNode(className);
    if (!nodeClass) return null;

    return generateNodeMetadata(className, nodeClass);
  }

  /**
   * Get all node metadata
   * @returns {Array} Array of node metadata objects
   */
  getAllNodeMetadata() {
    const metadata = [];
    for (const className of this.nodes.keys()) {
      metadata.push(this.getNodeMetadata(className));
    }
    return metadata;
  }

  /**
   * Search nodes by name or description
   * @param {string} query - Search query
   * @returns {Array} Array of matching node metadata
   */
  searchNodes(query) {
    const lowerQuery = query.toLowerCase();
    const results = [];

    for (const className of this.nodes.keys()) {
      const metadata = this.getNodeMetadata(className);
      if (
        metadata.name.toLowerCase().includes(lowerQuery) ||
        metadata.displayName.toLowerCase().includes(lowerQuery) ||
        metadata.description.toLowerCase().includes(lowerQuery)
      ) {
        results.push(metadata);
      }
    }

    return results;
  }

  /**
   * Create a node instance
   * @param {string} className - Node class name
   * @returns {Object} Node instance
   */
  createNode(className) {
    const NodeClass = this.getNode(className);
    if (!NodeClass) {
      throw new Error(`Node class not found: ${className}`);
    }

    return new NodeClass();
  }

  /**
   * Validate node inputs
   * @param {string} className - Node class name
   * @param {Object} inputs - Input values
   * @returns {Object} Validation result
   */
  validateNodeInputs(className, inputs) {
    const nodeClass = this.getNode(className);
    if (!nodeClass) {
      return {
        valid: false,
        errors: [`Unknown node class: ${className}`],
      };
    }

    const inputTypes = nodeClass.INPUT_TYPES();
    const errors = [];

    // Check required inputs
    for (const [name, spec] of Object.entries(inputTypes.required || {})) {
      if (!(name in inputs)) {
        errors.push(`Missing required input: ${name}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate connection between two nodes
   * @param {string} sourceType - Source output type
   * @param {string} targetType - Target input type
   * @returns {boolean} True if connection is valid
   */
  validateConnection(sourceType, targetType) {
    return areTypesCompatible(sourceType, targetType);
  }

  /**
   * Load nodes from directory (recursively)
   * @param {string} directory - Directory path
   */
  loadNodesFromDirectory(directory) {
    if (!fs.existsSync(directory)) {
      console.warn(`Node directory not found: ${directory}`);
      return;
    }

    const entries = fs.readdirSync(directory, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        // Recursively load from subdirectories
        this.loadNodesFromDirectory(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.js') && entry.name !== 'BaseNode.js') {
        try {
          const nodeModule = require(fullPath);

          // Handle both default export and named exports
          if (nodeModule.default) {
            const className = nodeModule.default.name || path.basename(entry.name, '.js');
            this.register(className, nodeModule.default);
          } else if (typeof nodeModule === 'function' && nodeModule.INPUT_TYPES) {
            // Direct export
            const className = nodeModule.name || path.basename(entry.name, '.js');
            this.register(className, nodeModule);
          } else {
            // Register all exported classes
            for (const [exportName, exportValue] of Object.entries(nodeModule)) {
              if (typeof exportValue === 'function' && exportValue.INPUT_TYPES) {
                this.register(exportName, exportValue);
              }
            }
          }
        } catch (error) {
          console.error(`Error loading node from ${entry.name}:`, error);
        }
      }
    }
  }

  /**
   * Format category name for display
   * @param {string} category - Category name
   * @returns {string} Formatted name
   */
  formatCategoryName(category) {
    return category
      .split('/')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' / ');
  }

  /**
   * Get registry statistics
   * @returns {Object} Statistics
   */
  getStatistics() {
    return {
      totalNodes: this.nodes.size,
      totalCategories: this.categories.size,
      nodesByCategory: Object.fromEntries(
        Array.from(this.nodesByCategory.entries()).map(([cat, nodes]) => [
          cat,
          nodes.length,
        ])
      ),
    };
  }

  /**
   * Get node definitions for UI (ComfyUI-compatible format)
   * @returns {Object} Node definitions
   */
  getNodeDefinitions() {
    const definitions = {};
    
    for (const [className, nodeClass] of this.nodes.entries()) {
      definitions[className] = {
        name: className,
        display_name: nodeClass.DISPLAY_NAME || className,
        category: nodeClass.CATEGORY || 'uncategorized',
        description: nodeClass.DESCRIPTION || '',
        input_types: nodeClass.INPUT_TYPES ? nodeClass.INPUT_TYPES() : {},
        output: nodeClass.RETURN_TYPES || [],
        output_names: nodeClass.RETURN_NAMES || [],
        function: nodeClass.FUNCTION || 'execute',
        output_node: nodeClass.OUTPUT_NODE || false,
      };
    }
    
    return definitions;
  }

  /**
   * Export node definitions as JSON (for API)
   * @returns {string} JSON string
   */
  exportNodeDefinitions() {
    return JSON.stringify(this.getNodeDefinitions(), null, 2);
  }

  /**
   * Clear all registered nodes
   */
  clear() {
    this.nodes.clear();
    this.categories.clear();
    this.nodesByCategory.clear();
  }
  /**
   * Register ComfyUI core nodes
   */
  registerComfyUINodes() {
    try {
      const ComfyUINodes = require('./ComfyUINodes');
      
      // Register all exported nodes
      for (const [nodeName, nodeClass] of Object.entries(ComfyUINodes)) {
        if (nodeName !== 'IO' && typeof nodeClass === 'function' && nodeClass.INPUT_TYPES) {
          this.register(nodeName, nodeClass);
        }
      }
      
      console.log(`Registered ${this.nodes.size} ComfyUI nodes`);
    } catch (error) {
      console.error('Error registering ComfyUI nodes:', error);
    }
  }
}

module.exports = NodeRegistry;

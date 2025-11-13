/**
 * BaseNode - Base class for all ComfyUI-style nodes
 */

class BaseNode {
  /**
   * Get input types specification
   * Must be overridden by subclasses
   * @returns {Object} Input types specification
   */
  static INPUT_TYPES() {
    return {
      required: {},
      optional: {},
    };
  }

  /**
   * Get return types
   * Must be overridden by subclasses
   * @returns {Array} Array of return type strings
   */
  static get RETURN_TYPES() {
    return [];
  }

  /**
   * Get return names (optional, for display purposes)
   * @returns {Array} Array of return name strings
   */
  static get RETURN_NAMES() {
    return [];
  }

  /**
   * Get function name to execute
   * @returns {string} Function name
   */
  static get FUNCTION() {
    return 'execute';
  }

  /**
   * Get node category
   * @returns {string} Category name
   */
  static get CATEGORY() {
    return 'base';
  }

  /**
   * Whether this is an output node (has side effects)
   * @returns {boolean} True if output node
   */
  static get OUTPUT_NODE() {
    return false;
  }

  /**
   * Get node display name
   * @returns {string} Display name
   */
  static get DISPLAY_NAME() {
    return this.name;
  }

  /**
   * Get node description
   * @returns {string} Description
   */
  static get DESCRIPTION() {
    return '';
  }

  /**
   * Constructor
   */
  constructor() {
    this.outputs = {};
    this.executionContext = null;
  }

  /**
   * Execute the node
   * Must be overridden by subclasses
   * @param {...any} args - Input arguments
   * @returns {Array|Object} Output values
   */
  async execute(...args) {
    throw new Error('execute() must be implemented by subclass');
  }

  /**
   * Set execution context
   * @param {Object} context - Execution context
   */
  setContext(context) {
    this.executionContext = context;
  }

  /**
   * Get execution context
   * @returns {Object} Execution context
   */
  getContext() {
    return this.executionContext;
  }

  /**
   * Validate inputs before execution
   * @param {Object} inputs - Input values
   * @returns {Object} Validation result
   */
  validateInputs(inputs) {
    const inputTypes = this.constructor.INPUT_TYPES();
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
   * Called before execution
   * Can be overridden for setup logic
   */
  async beforeExecute() {
    // Override in subclass if needed
  }

  /**
   * Called after execution
   * Can be overridden for cleanup logic
   */
  async afterExecute() {
    // Override in subclass if needed
  }

  /**
   * Handle execution error
   * Can be overridden for custom error handling
   * @param {Error} error - Error object
   */
  async onError(error) {
    // Override in subclass if needed
    throw error;
  }
}

module.exports = BaseNode;

/**
 * ExecutionContext - Context passed to nodes during execution
 * Provides access to shared resources and utilities
 * Handles data flow, type validation, and resource management
 */

const { areTypesCompatible } = require('./NodeTypes');

class ExecutionContext {
  constructor(options = {}) {
    this.promptId = options.promptId || null;
    this.workflow = options.workflow || {};
    this.nodeId = options.nodeId || null;
    this.nodeClass = options.nodeClass || null;
    
    // Caching
    this.cache = new Map();
    this.models = new Map();
    
    // Resources
    this.resources = {
      modelRegistry: options.modelRegistry || null,
      hardwareUtils: options.hardwareUtils || null,
      pythonBridge: options.pythonBridge || null,
      nodeRegistry: options.nodeRegistry || null,
    };
    
    // Metadata and tracking
    this.metadata = options.metadata || {};
    this.progressCallback = options.progressCallback || null;
    this.nodeOutputs = options.nodeOutputs || new Map();
    
    // Input/Output tracking
    this.resolvedInputs = {};
    this.outputData = null;
  }

  /**
   * Resolve node inputs from connections and direct values
   * @param {string} nodeId - Node ID
   * @param {Object} nodeData - Node data from workflow
   * @param {Object} connections - Node connections
   * @returns {Object} Resolved inputs
   */
  resolveNodeInputs(nodeId, nodeData, connections) {
    const inputs = {};
    const nodeClass = this.resources.nodeRegistry?.getNode(nodeData.class_type);
    
    if (!nodeClass) {
      throw new Error(`Node class not found: ${nodeData.class_type}`);
    }
    
    const inputTypes = nodeClass.INPUT_TYPES ? nodeClass.INPUT_TYPES() : {};
    
    // Process required inputs
    if (inputTypes.required) {
      for (const [inputName, inputSpec] of Object.entries(inputTypes.required)) {
        inputs[inputName] = this.resolveInput(
          nodeId,
          inputName,
          inputSpec,
          nodeData.inputs,
          connections,
          true
        );
      }
    }
    
    // Process optional inputs
    if (inputTypes.optional) {
      for (const [inputName, inputSpec] of Object.entries(inputTypes.optional)) {
        const value = this.resolveInput(
          nodeId,
          inputName,
          inputSpec,
          nodeData.inputs,
          connections,
          false
        );
        if (value !== undefined) {
          inputs[inputName] = value;
        }
      }
    }
    
    // Hidden inputs are typically not exposed in UI but may be in workflow
    if (inputTypes.hidden) {
      for (const [inputName, inputSpec] of Object.entries(inputTypes.hidden)) {
        const value = this.resolveInput(
          nodeId,
          inputName,
          inputSpec,
          nodeData.inputs,
          connections,
          false
        );
        if (value !== undefined) {
          inputs[inputName] = value;
        }
      }
    }
    
    this.resolvedInputs = inputs;
    return inputs;
  }

  /**
   * Resolve a single input value
   * @param {string} nodeId - Node ID
   * @param {string} inputName - Input name
   * @param {Array} inputSpec - Input specification [type, options]
   * @param {Object} nodeInputs - Node's input values
   * @param {Object} connections - Node connections
   * @param {boolean} required - Whether input is required
   * @returns {*} Resolved input value
   */
  resolveInput(nodeId, inputName, inputSpec, nodeInputs, connections, required) {
    // Check if input is a connection
    const inputValue = nodeInputs?.[inputName];
    
    if (Array.isArray(inputValue) && inputValue.length >= 2) {
      // This is a connection: [sourceNodeId, outputIndex]
      const sourceNodeId = String(inputValue[0]);
      const outputIndex = inputValue[1];
      
      return this.resolveConnection(sourceNodeId, outputIndex, inputSpec);
    }
    
    // Direct value
    if (inputValue !== undefined) {
      return this.validateAndCoerceValue(inputValue, inputSpec);
    }
    
    // Use default value if available
    if (inputSpec.length > 1 && inputSpec[1].default !== undefined) {
      return inputSpec[1].default;
    }
    
    // Required input missing
    if (required) {
      throw new Error(`Missing required input: ${inputName} for node ${nodeId}`);
    }
    
    return undefined;
  }

  /**
   * Resolve a connection to get output data
   * @param {string} sourceNodeId - Source node ID
   * @param {number} outputIndex - Output index
   * @param {Array} inputSpec - Input specification for type checking
   * @returns {*} Output data
   */
  resolveConnection(sourceNodeId, outputIndex, inputSpec) {
    const sourceOutput = this.nodeOutputs.get(sourceNodeId);
    
    if (sourceOutput === undefined) {
      throw new Error(`Missing output from node ${sourceNodeId}`);
    }
    
    let value;
    
    // Handle different output formats
    if (Array.isArray(sourceOutput)) {
      // Multiple outputs as array
      value = sourceOutput[outputIndex];
    } else if (typeof sourceOutput === 'object' && sourceOutput !== null) {
      // Named outputs as object
      const keys = Object.keys(sourceOutput);
      if (outputIndex < keys.length) {
        value = sourceOutput[keys[outputIndex]];
      } else {
        value = sourceOutput;
      }
    } else {
      // Single output
      value = sourceOutput;
    }
    
    // Validate type compatibility
    if (inputSpec && inputSpec[0]) {
      const expectedType = inputSpec[0];
      const actualType = this.inferType(value);
      
      if (!this.validateTypeCompatibility(actualType, expectedType)) {
        console.warn(
          `Type mismatch: expected ${expectedType}, got ${actualType} from node ${sourceNodeId}`
        );
      }
    }
    
    return value;
  }

  /**
   * Validate and coerce a value to match input specification
   * @param {*} value - Input value
   * @param {Array} inputSpec - Input specification
   * @returns {*} Validated/coerced value
   */
  validateAndCoerceValue(value, inputSpec) {
    if (!inputSpec || inputSpec.length === 0) {
      return value;
    }
    
    const [type, options = {}] = inputSpec;
    
    // Handle different types
    switch (type) {
      case 'INT':
        return this.coerceToInt(value, options);
      case 'FLOAT':
        return this.coerceToFloat(value, options);
      case 'BOOLEAN':
        return Boolean(value);
      case 'STRING':
        return String(value);
      default:
        return value;
    }
  }

  /**
   * Coerce value to integer with bounds checking
   */
  coerceToInt(value, options) {
    let intValue = parseInt(value);
    
    if (isNaN(intValue)) {
      intValue = options.default || 0;
    }
    
    if (options.min !== undefined) {
      intValue = Math.max(intValue, options.min);
    }
    
    if (options.max !== undefined) {
      intValue = Math.min(intValue, options.max);
    }
    
    return intValue;
  }

  /**
   * Coerce value to float with bounds checking
   */
  coerceToFloat(value, options) {
    let floatValue = parseFloat(value);
    
    if (isNaN(floatValue)) {
      floatValue = options.default || 0.0;
    }
    
    if (options.min !== undefined) {
      floatValue = Math.max(floatValue, options.min);
    }
    
    if (options.max !== undefined) {
      floatValue = Math.min(floatValue, options.max);
    }
    
    return floatValue;
  }

  /**
   * Infer type from value
   */
  inferType(value) {
    if (value === null || value === undefined) {
      return 'ANY';
    }
    
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'INT' : 'FLOAT';
    }
    
    if (typeof value === 'string') {
      return 'STRING';
    }
    
    if (typeof value === 'boolean') {
      return 'BOOLEAN';
    }
    
    if (Array.isArray(value)) {
      return 'ARRAY';
    }
    
    if (typeof value === 'object') {
      // Try to infer specific object types
      if (value.type) {
        return value.type;
      }
      return 'OBJECT';
    }
    
    return 'ANY';
  }

  /**
   * Validate type compatibility
   */
  validateTypeCompatibility(actualType, expectedType) {
    // Use NodeTypes compatibility check if available
    if (typeof areTypesCompatible === 'function') {
      return areTypesCompatible(actualType, expectedType);
    }
    
    // Fallback: simple check
    if (expectedType === '*' || expectedType === 'ANY') {
      return true;
    }
    
    return actualType === expectedType;
  }

  /**
   * Get cached value
   * @param {string} key - Cache key
   * @returns {*} Cached value or undefined
   */
  getCache(key) {
    return this.cache.get(key);
  }

  /**
   * Set cached value
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  setCache(key, value) {
    this.cache.set(key, value);
  }

  /**
   * Check if cache has key
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  hasCache(key) {
    return this.cache.has(key);
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Load a model
   * @param {string} modelPath - Model path
   * @param {string} modelType - Model type
   * @returns {Promise<Object>} Loaded model
   */
  async loadModel(modelPath, modelType) {
    const cacheKey = `model:${modelPath}`;
    
    if (this.models.has(cacheKey)) {
      return this.models.get(cacheKey);
    }

    // Load model through Python bridge
    if (this.resources.pythonBridge) {
      const model = await this.resources.pythonBridge.loadModel(modelPath, modelType);
      this.models.set(cacheKey, model);
      return model;
    }

    throw new Error('Python bridge not available');
  }

  /**
   * Unload a model
   * @param {string} modelPath - Model path
   */
  async unloadModel(modelPath) {
    const cacheKey = `model:${modelPath}`;
    
    if (this.models.has(cacheKey)) {
      // Unload through Python bridge if needed
      this.models.delete(cacheKey);
    }
  }

  /**
   * Get loaded models
   * @returns {Array} Array of loaded model paths
   */
  getLoadedModels() {
    return Array.from(this.models.keys()).map(key => key.replace('model:', ''));
  }

  /**
   * Report progress
   * @param {number} progress - Progress percentage (0-100)
   * @param {string} message - Progress message
   */
  reportProgress(progress, message) {
    if (this.progressCallback) {
      this.progressCallback(progress, message);
    }
  }

  /**
   * Get model registry
   * @returns {Object} Model registry
   */
  getModelRegistry() {
    return this.resources.modelRegistry;
  }

  /**
   * Get hardware utils
   * @returns {Object} Hardware utils
   */
  getHardwareUtils() {
    return this.resources.hardwareUtils;
  }

  /**
   * Get Python bridge
   * @returns {Object} Python bridge
   */
  getPythonBridge() {
    return this.resources.pythonBridge;
  }

  /**
   * Set metadata
   * @param {string} key - Metadata key
   * @param {*} value - Metadata value
   */
  setMetadata(key, value) {
    this.metadata[key] = value;
  }

  /**
   * Get metadata
   * @param {string} key - Metadata key
   * @returns {*} Metadata value
   */
  getMetadata(key) {
    return this.metadata[key];
  }

  /**
   * Set output data for current node
   * @param {*} data - Output data
   */
  setOutput(data) {
    this.outputData = data;
    
    if (this.nodeId) {
      this.nodeOutputs.set(this.nodeId, data);
    }
  }

  /**
   * Get output data from a node
   * @param {string} nodeId - Node ID
   * @returns {*} Output data
   */
  getNodeOutput(nodeId) {
    return this.nodeOutputs.get(nodeId);
  }

  /**
   * Format output data according to node's RETURN_TYPES
   * @param {*} data - Raw output data
   * @param {Array} returnTypes - Expected return types
   * @returns {*} Formatted output data
   */
  formatOutput(data, returnTypes) {
    if (!returnTypes || returnTypes.length === 0) {
      return data;
    }
    
    // Single output
    if (returnTypes.length === 1) {
      return data;
    }
    
    // Multiple outputs - ensure array format
    if (!Array.isArray(data)) {
      return [data];
    }
    
    return data;
  }

  /**
   * Validate output data against return types
   * @param {*} data - Output data
   * @param {Array} returnTypes - Expected return types
   * @returns {Object} { valid: boolean, errors: Array }
   */
  validateOutput(data, returnTypes) {
    const errors = [];
    
    if (!returnTypes || returnTypes.length === 0) {
      return { valid: true, errors };
    }
    
    // Single output
    if (returnTypes.length === 1) {
      const expectedType = returnTypes[0];
      const actualType = this.inferType(data);
      
      if (!this.validateTypeCompatibility(actualType, expectedType)) {
        errors.push(`Output type mismatch: expected ${expectedType}, got ${actualType}`);
      }
    } else {
      // Multiple outputs
      if (!Array.isArray(data)) {
        errors.push('Multiple outputs expected but got single value');
      } else if (data.length !== returnTypes.length) {
        errors.push(
          `Output count mismatch: expected ${returnTypes.length}, got ${data.length}`
        );
      } else {
        for (let i = 0; i < returnTypes.length; i++) {
          const expectedType = returnTypes[i];
          const actualType = this.inferType(data[i]);
          
          if (!this.validateTypeCompatibility(actualType, expectedType)) {
            errors.push(
              `Output ${i} type mismatch: expected ${expectedType}, got ${actualType}`
            );
          }
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get resolved inputs for current node
   * @returns {Object} Resolved inputs
   */
  getResolvedInputs() {
    return this.resolvedInputs;
  }

  /**
   * Get input value by name
   * @param {string} name - Input name
   * @returns {*} Input value
   */
  getInput(name) {
    return this.resolvedInputs[name];
  }

  /**
   * Check if input exists
   * @param {string} name - Input name
   * @returns {boolean} True if input exists
   */
  hasInput(name) {
    return name in this.resolvedInputs;
  }

  /**
   * Cleanup resources
   */
  async cleanup() {
    // Unload all models
    for (const modelPath of this.getLoadedModels()) {
      await this.unloadModel(modelPath);
    }

    // Clear cache
    this.clearCache();
    
    // Clear resolved data
    this.resolvedInputs = {};
    this.outputData = null;
  }
}

module.exports = ExecutionContext;

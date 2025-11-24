/**
 * NodeMetadata - Comprehensive metadata for all nodes
 * Used by the UI to render nodes with proper widgets and validation
 */

const { NODE_TYPES, NODE_CATEGORIES, getTypeColor } = require('./NodeTypes');

/**
 * Generate node metadata from node class
 * @param {string} className - Node class name
 * @param {Class} nodeClass - Node class
 * @returns {Object} Node metadata
 */
function generateNodeMetadata(className, nodeClass) {
  const inputTypes = nodeClass.INPUT_TYPES();
  const category = nodeClass.CATEGORY || 'uncategorized';
  const categoryInfo = NODE_CATEGORIES[category] || {};
  
  // Parse inputs
  const inputs = [];
  const requiredInputs = inputTypes.required || {};
  const optionalInputs = inputTypes.optional || {};
  
  for (const [name, typeSpec] of Object.entries(requiredInputs)) {
    inputs.push(parseInputMetadata(name, typeSpec, true));
  }
  
  for (const [name, typeSpec] of Object.entries(optionalInputs)) {
    inputs.push(parseInputMetadata(name, typeSpec, false));
  }
  
  // Parse outputs
  const returnTypes = nodeClass.RETURN_TYPES || [];
  const returnNames = nodeClass.RETURN_NAMES || [];
  const outputs = Array.isArray(returnTypes) 
    ? returnTypes.map((type, index) => ({
        name: returnNames[index] || `output_${index}`,
        type: type,
        color: getTypeColor(type),
        index,
      }))
    : [];
  
  return {
    className,
    displayName: nodeClass.DISPLAY_NAME || className,
    description: nodeClass.DESCRIPTION || '',
    category: category,
    categoryInfo: categoryInfo,
    function: nodeClass.FUNCTION || 'execute',
    outputNode: nodeClass.OUTPUT_NODE || false,
    inputs,
    outputs,
    color: categoryInfo.color || '#BDBDBD',
    icon: categoryInfo.icon || '📄',
  };
}

/**
 * Parse input metadata from type specification
 * @param {string} name - Input name
 * @param {*} typeSpec - Type specification
 * @param {boolean} required - Whether input is required
 * @returns {Object} Input metadata
 */
function parseInputMetadata(name, typeSpec, required) {
  let type, widget, options, choices;
  
  if (typeof typeSpec === 'string') {
    type = typeSpec;
    widget = null;
    options = {};
    choices = null;
  } else if (Array.isArray(typeSpec)) {
    const [typeOrChoices, opts = {}] = typeSpec;
    
    if (Array.isArray(typeOrChoices)) {
      // It's a select with choices
      type = 'SELECT';
      widget = 'select';
      choices = typeOrChoices;
      options = opts;
    } else {
      // It's a typed input with options
      type = typeOrChoices;
      options = opts;
      widget = inferWidget(type, options);
      choices = null;
    }
  } else {
    type = '*';
    widget = null;
    options = {};
    choices = null;
  }
  
  return {
    name,
    type,
    color: getTypeColor(type),
    required,
    widget,
    choices,
    options,
    defaultValue: options.default,
    min: options.min,
    max: options.max,
    step: options.step,
    multiline: options.multiline || false,
  };
}

/**
 * Infer widget type from type and options
 * @param {string} type - Type name
 * @param {Object} options - Type options
 * @returns {string|null} Widget type
 */
function inferWidget(type, options = {}) {
  if (options.multiline) {
    return 'multiline';
  }
  
  switch (type) {
    case 'STRING':
      return 'string';
    case 'INT':
      if (options.min !== undefined && options.max !== undefined) {
        return 'slider';
      }
      return 'int';
    case 'FLOAT':
      if (options.min !== undefined && options.max !== undefined) {
        return 'slider';
      }
      return 'float';
    case 'BOOLEAN':
      return 'boolean';
    default:
      return null;
  }
}

/**
 * Get all node metadata for a registry
 * @param {NodeRegistry} registry - Node registry
 * @returns {Array} Array of node metadata
 */
function getAllNodeMetadata(registry) {
  const metadata = [];
  const nodes = registry.getAllNodes();
  
  for (const [className, nodeClass] of nodes.entries()) {
    metadata.push(generateNodeMetadata(className, nodeClass));
  }
  
  return metadata;
}

/**
 * Get node metadata by category
 * @param {NodeRegistry} registry - Node registry
 * @returns {Object} Map of category to node metadata array
 */
function getNodeMetadataByCategory(registry) {
  const byCategory = {};
  const metadata = getAllNodeMetadata(registry);
  
  for (const nodeMeta of metadata) {
    const category = nodeMeta.category;
    if (!byCategory[category]) {
      byCategory[category] = [];
    }
    byCategory[category].push(nodeMeta);
  }
  
  return byCategory;
}

/**
 * Create node template for workflow
 * @param {string} className - Node class name
 * @param {Object} metadata - Node metadata
 * @param {number} x - X position
 * @param {number} y - Y position
 * @returns {Object} Node template
 */
function createNodeTemplate(className, metadata, x = 0, y = 0) {
  const inputs = {};
  const outputs = {};
  
  // Set up inputs with default values
  for (const input of metadata.inputs) {
    if (input.widget) {
      // Widget inputs get default values
      inputs[input.name] = input.defaultValue !== undefined ? input.defaultValue : null;
    } else {
      // Connection inputs are null until connected
      inputs[input.name] = null;
    }
  }
  
  // Set up outputs
  for (const output of metadata.outputs) {
    outputs[output.name] = {
      type: output.type,
      connections: [],
    };
  }
  
  return {
    id: generateNodeId(),
    type: className,
    pos: [x, y],
    size: [200, 100], // Default size, will be adjusted by UI
    flags: {},
    order: 0,
    mode: 0, // 0=normal, 2=bypass, 4=never
    inputs,
    outputs,
    properties: {},
    widgets_values: [],
    title: metadata.displayName,
  };
}

/**
 * Generate unique node ID
 * @returns {string} Unique ID
 */
function generateNodeId() {
  return `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate node configuration
 * @param {Object} node - Node configuration
 * @param {Object} metadata - Node metadata
 * @returns {Object} Validation result
 */
function validateNodeConfiguration(node, metadata) {
  const errors = [];
  const warnings = [];
  
  // Check required inputs
  for (const input of metadata.inputs) {
    if (input.required && !node.inputs[input.name]) {
      errors.push(`Missing required input: ${input.name}`);
    }
    
    // Validate input values
    if (input.widget && node.inputs[input.name] !== null) {
      const value = node.inputs[input.name];
      
      if (input.type === 'INT' && !Number.isInteger(value)) {
        errors.push(`Input ${input.name} must be an integer`);
      }
      
      if (input.min !== undefined && value < input.min) {
        errors.push(`Input ${input.name} must be >= ${input.min}`);
      }
      
      if (input.max !== undefined && value > input.max) {
        errors.push(`Input ${input.name} must be <= ${input.max}`);
      }
      
      if (input.choices && !input.choices.includes(value)) {
        errors.push(`Input ${input.name} must be one of: ${input.choices.join(', ')}`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

module.exports = {
  generateNodeMetadata,
  parseInputMetadata,
  inferWidget,
  getAllNodeMetadata,
  getNodeMetadataByCategory,
  createNodeTemplate,
  generateNodeId,
  validateNodeConfiguration,
};

/**
 * WorkflowValidator - Validates ComfyUI-compatible workflow JSON
 * Enhanced with comprehensive schema compliance and optimization suggestions
 */

class WorkflowValidator {
  constructor(nodeRegistry) {
    this.nodeRegistry = nodeRegistry;
    this.validationCache = new Map();
  }
  
  /**
   * Validate workflow with caching
   * @param {Object} workflow - Workflow to validate
   * @param {Object} options - Validation options
   * @returns {Object} Validation result
   */
  validateWithCache(workflow, options = {}) {
    const cacheKey = JSON.stringify(workflow);
    
    if (!options.skipCache && this.validationCache.has(cacheKey)) {
      return this.validationCache.get(cacheKey);
    }
    
    const result = this.validate(workflow);
    this.validationCache.set(cacheKey, result);
    
    // Limit cache size
    if (this.validationCache.size > 100) {
      const firstKey = this.validationCache.keys().next().value;
      this.validationCache.delete(firstKey);
    }
    
    return result;
  }
  
  /**
   * Validate ComfyUI schema compliance
   * @param {Object} workflow - Workflow to validate
   * @returns {Object} Schema validation result
   */
  validateComfyUISchema(workflow) {
    const errors = [];
    const warnings = [];
    
    // Check if workflow is an object with node IDs as keys
    if (!workflow || typeof workflow !== 'object' || Array.isArray(workflow)) {
      errors.push('Workflow must be an object with node IDs as keys');
      return { valid: false, errors, warnings };
    }
    
    // Validate each node has required ComfyUI fields
    for (const [nodeId, node] of Object.entries(workflow)) {
      // Required fields
      if (!node.class_type) {
        errors.push(`Node ${nodeId}: Missing required field 'class_type'`);
      }
      
      if (!node.inputs || typeof node.inputs !== 'object') {
        errors.push(`Node ${nodeId}: Missing or invalid 'inputs' object`);
      }
      
      // Optional but recommended fields
      if (node.pos && (!Array.isArray(node.pos) || node.pos.length !== 2)) {
        warnings.push(`Node ${nodeId}: 'pos' should be [x, y] array`);
      }
      
      if (node.size && (!Array.isArray(node.size) || node.size.length !== 2)) {
        warnings.push(`Node ${nodeId}: 'size' should be [width, height] array`);
      }
      
      if (node.mode !== undefined && ![0, 2, 4].includes(node.mode)) {
        warnings.push(`Node ${nodeId}: 'mode' should be 0 (normal), 2 (bypass), or 4 (mute)`);
      }
      
      // Validate connection format
      if (node.inputs) {
        for (const [inputName, inputValue] of Object.entries(node.inputs)) {
          if (Array.isArray(inputValue)) {
            if (inputValue.length !== 2) {
              errors.push(`Node ${nodeId}, input '${inputName}': Connection must be [nodeId, outputIndex]`);
            } else if (typeof inputValue[0] !== 'string' && typeof inputValue[0] !== 'number') {
              errors.push(`Node ${nodeId}, input '${inputName}': Connection nodeId must be string or number`);
            } else if (typeof inputValue[1] !== 'number') {
              errors.push(`Node ${nodeId}, input '${inputName}': Connection outputIndex must be number`);
            }
          }
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate a complete workflow
   * @param {Object} workflow - ComfyUI workflow JSON
   * @returns {Object} Validation result
   */
  validate(workflow) {
    const errors = [];
    const warnings = [];
    const optimizations = [];

    // Check if workflow is an object
    if (!workflow || typeof workflow !== 'object') {
      return {
        valid: false,
        errors: ['Workflow must be a valid object'],
        warnings: [],
        optimizations: [],
      };
    }
    
    // Validate ComfyUI schema compliance
    const schemaValidation = this.validateComfyUISchema(workflow);
    errors.push(...schemaValidation.errors);
    warnings.push(...schemaValidation.warnings);

    // Validate each node
    const nodeIds = Object.keys(workflow);
    const connections = new Map();

    for (const nodeId of nodeIds) {
      const node = workflow[nodeId];
      const nodeValidation = this.validateNode(nodeId, node, workflow);
      
      errors.push(...nodeValidation.errors);
      warnings.push(...nodeValidation.warnings);

      // Track connections for cycle detection
      if (node.inputs) {
        Object.entries(node.inputs).forEach(([inputName, inputValue]) => {
          if (Array.isArray(inputValue) && inputValue.length === 2) {
            const [sourceNodeId] = inputValue;
            if (!connections.has(nodeId)) {
              connections.set(nodeId, []);
            }
            connections.get(nodeId).push(sourceNodeId);
          }
        });
      }
    }

    // Check for cycles (DAG validation)
    const cycleCheck = this.detectCycles(connections);
    if (cycleCheck.hasCycle) {
      errors.push(`Workflow contains a cycle: ${cycleCheck.cycle.join(' -> ')}`);
    }

    // Check for disconnected nodes
    const disconnectedNodes = this.findDisconnectedNodes(workflow, connections);
    if (disconnectedNodes.length > 0) {
      warnings.push(`Disconnected nodes found: ${disconnectedNodes.join(', ')}`);
    }
    
    // Generate optimization suggestions
    const optimizationSuggestions = this.generateOptimizations(workflow, connections);
    optimizations.push(...optimizationSuggestions);

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      optimizations,
      nodeCount: nodeIds.length,
      connectionCount: Array.from(connections.values()).reduce((sum, arr) => sum + arr.length, 0),
    };
  }
  
  /**
   * Generate workflow optimization suggestions
   * @param {Object} workflow - Workflow to analyze
   * @param {Map} connections - Connection map
   * @returns {Array} Optimization suggestions
   */
  generateOptimizations(workflow, connections) {
    const suggestions = [];
    
    // Check for redundant nodes
    const nodesByType = new Map();
    for (const [nodeId, node] of Object.entries(workflow)) {
      const key = `${node.class_type}:${JSON.stringify(node.inputs)}`;
      if (!nodesByType.has(key)) {
        nodesByType.set(key, []);
      }
      nodesByType.get(key).push(nodeId);
    }
    
    for (const [key, nodes] of nodesByType) {
      if (nodes.length > 1) {
        suggestions.push({
          type: 'redundancy',
          severity: 'medium',
          message: `Found ${nodes.length} identical nodes: ${nodes.join(', ')}`,
          suggestion: 'Consider consolidating these nodes to reduce computation',
          nodes,
        });
      }
    }
    
    // Check for long dependency chains
    const depths = this.calculateNodeDepths(connections);
    const maxDepth = Math.max(...Array.from(depths.values()));
    
    if (maxDepth > 20) {
      suggestions.push({
        type: 'complexity',
        severity: 'high',
        message: `Workflow has deep dependency chain (depth: ${maxDepth})`,
        suggestion: 'Consider simplifying the workflow or using group nodes',
      });
    }
    
    // Check for nodes with many connections
    for (const [nodeId, deps] of connections) {
      if (deps.length > 10) {
        suggestions.push({
          type: 'complexity',
          severity: 'medium',
          message: `Node ${nodeId} has ${deps.length} input connections`,
          suggestion: 'Consider using intermediate nodes to organize connections',
          nodeId,
        });
      }
    }
    
    // Check for potential caching opportunities
    const outputNodes = this.findOutputNodes(workflow);
    if (outputNodes.length > 3) {
      suggestions.push({
        type: 'performance',
        severity: 'low',
        message: `Workflow has ${outputNodes.length} output nodes`,
        suggestion: 'Enable caching to improve re-execution performance',
      });
    }
    
    return suggestions;
  }
  
  /**
   * Calculate depth of each node in the graph
   * @param {Map} connections - Connection map
   * @returns {Map} Node depths
   */
  calculateNodeDepths(connections) {
    const depths = new Map();
    const visited = new Set();
    
    const calculateDepth = (nodeId) => {
      if (visited.has(nodeId)) {
        return depths.get(nodeId) || 0;
      }
      
      visited.add(nodeId);
      const deps = connections.get(nodeId) || [];
      
      if (deps.length === 0) {
        depths.set(nodeId, 0);
        return 0;
      }
      
      const maxDepth = Math.max(...deps.map(dep => calculateDepth(dep)));
      depths.set(nodeId, maxDepth + 1);
      return maxDepth + 1;
    };
    
    for (const nodeId of connections.keys()) {
      calculateDepth(nodeId);
    }
    
    return depths;
  }
  
  /**
   * Find output nodes (nodes with OUTPUT_NODE flag or SaveImage type)
   * @param {Object} workflow - Workflow
   * @returns {Array} Output node IDs
   */
  findOutputNodes(workflow) {
    const outputNodes = [];
    
    for (const [nodeId, node] of Object.entries(workflow)) {
      const nodeClass = this.nodeRegistry.getNode(node.class_type);
      if (nodeClass && (nodeClass.OUTPUT_NODE || node.class_type.includes('Save'))) {
        outputNodes.push(nodeId);
      }
    }
    
    return outputNodes;
  }

  /**
   * Validate a single node
   * @param {string} nodeId - Node ID
   * @param {Object} node - Node definition
   * @param {Object} workflow - Complete workflow for reference checking
   * @returns {Object} Validation result
   */
  validateNode(nodeId, node, workflow) {
    const errors = [];
    const warnings = [];

    // Check required fields
    if (!node.class_type) {
      errors.push(`Node ${nodeId}: Missing class_type`);
      return { errors, warnings };
    }

    // Check if node type exists in registry
    const nodeClass = this.nodeRegistry.getNode(node.class_type);
    if (!nodeClass) {
      errors.push(`Node ${nodeId}: Unknown node type '${node.class_type}'`);
      return { errors, warnings };
    }

    // Validate inputs
    if (!node.inputs) {
      errors.push(`Node ${nodeId}: Missing inputs object`);
      return { errors, warnings };
    }

    // Get required inputs from node class
    const inputTypes = nodeClass.INPUT_TYPES ? nodeClass.INPUT_TYPES() : { required: {}, optional: {} };
    const requiredInputs = inputTypes.required || {};
    const optionalInputs = inputTypes.optional || {};

    // Check all required inputs are present
    for (const [inputName, inputSpec] of Object.entries(requiredInputs)) {
      if (!(inputName in node.inputs)) {
        errors.push(`Node ${nodeId}: Missing required input '${inputName}'`);
      } else {
        // Validate input value
        const inputValidation = this.validateInput(
          nodeId,
          inputName,
          node.inputs[inputName],
          inputSpec,
          workflow
        );
        errors.push(...inputValidation.errors);
        warnings.push(...inputValidation.warnings);
      }
    }

    // Validate optional inputs if present
    for (const [inputName, inputValue] of Object.entries(node.inputs)) {
      if (inputName in requiredInputs) continue; // Already validated
      
      if (inputName in optionalInputs) {
        const inputValidation = this.validateInput(
          nodeId,
          inputName,
          inputValue,
          optionalInputs[inputName],
          workflow
        );
        errors.push(...inputValidation.errors);
        warnings.push(...inputValidation.warnings);
      } else {
        warnings.push(`Node ${nodeId}: Unknown input '${inputName}'`);
      }
    }

    return { errors, warnings };
  }

  /**
   * Validate a single input value
   * @param {string} nodeId - Node ID
   * @param {string} inputName - Input name
   * @param {*} inputValue - Input value
   * @param {Array} inputSpec - Input specification [type, options]
   * @param {Object} workflow - Complete workflow
   * @returns {Object} Validation result
   */
  validateInput(nodeId, inputName, inputValue, inputSpec, workflow) {
    const errors = [];
    const warnings = [];

    const [expectedType, options = {}] = Array.isArray(inputSpec) ? inputSpec : [inputSpec, {}];

    // Check if it's a connection (array format: [nodeId, outputIndex])
    if (Array.isArray(inputValue)) {
      if (inputValue.length !== 2) {
        errors.push(`Node ${nodeId}, input '${inputName}': Invalid connection format`);
        return { errors, warnings };
      }

      const [sourceNodeId, outputIndex] = inputValue;

      // Check if source node exists
      if (!(sourceNodeId in workflow)) {
        errors.push(`Node ${nodeId}, input '${inputName}': Source node '${sourceNodeId}' not found`);
        return { errors, warnings };
      }

      // Validate output index
      const sourceNode = workflow[sourceNodeId];
      const sourceNodeClass = this.nodeRegistry.getNode(sourceNode.class_type);
      
      if (sourceNodeClass && sourceNodeClass.RETURN_TYPES) {
        const returnTypes = sourceNodeClass.RETURN_TYPES;
        if (outputIndex >= returnTypes.length) {
          errors.push(
            `Node ${nodeId}, input '${inputName}': Output index ${outputIndex} out of range for node ${sourceNodeId}`
          );
        } else {
          // Type checking
          const outputType = returnTypes[outputIndex];
          if (outputType !== expectedType && expectedType !== '*') {
            warnings.push(
              `Node ${nodeId}, input '${inputName}': Type mismatch. Expected ${expectedType}, got ${outputType}`
            );
          }
        }
      }
    } else {
      // Direct value - validate based on type and options
      if (options.min !== undefined && inputValue < options.min) {
        errors.push(`Node ${nodeId}, input '${inputName}': Value ${inputValue} below minimum ${options.min}`);
      }
      if (options.max !== undefined && inputValue > options.max) {
        errors.push(`Node ${nodeId}, input '${inputName}': Value ${inputValue} above maximum ${options.max}`);
      }
      if (Array.isArray(options) && !options.includes(inputValue)) {
        errors.push(`Node ${nodeId}, input '${inputName}': Invalid value '${inputValue}'. Must be one of: ${options.join(', ')}`);
      }
    }

    return { errors, warnings };
  }

  /**
   * Detect cycles in workflow graph
   * @param {Map} connections - Node connections map
   * @returns {Object} Cycle detection result
   */
  detectCycles(connections) {
    const visited = new Set();
    const recursionStack = new Set();
    const path = [];

    const dfs = (nodeId) => {
      visited.add(nodeId);
      recursionStack.add(nodeId);
      path.push(nodeId);

      const neighbors = connections.get(nodeId) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          const result = dfs(neighbor);
          if (result.hasCycle) return result;
        } else if (recursionStack.has(neighbor)) {
          // Found a cycle
          const cycleStart = path.indexOf(neighbor);
          return {
            hasCycle: true,
            cycle: path.slice(cycleStart).concat(neighbor),
          };
        }
      }

      recursionStack.delete(nodeId);
      path.pop();
      return { hasCycle: false };
    };

    for (const nodeId of connections.keys()) {
      if (!visited.has(nodeId)) {
        const result = dfs(nodeId);
        if (result.hasCycle) return result;
      }
    }

    return { hasCycle: false };
  }

  /**
   * Find nodes that are not connected to any output
   * @param {Object} workflow - Complete workflow
   * @param {Map} connections - Node connections map
   * @returns {Array} List of disconnected node IDs
   */
  findDisconnectedNodes(workflow, connections) {
    const nodeIds = Object.keys(workflow);
    const connectedNodes = new Set();

    // Find all nodes that have outputs
    for (const nodeId of nodeIds) {
      const node = workflow[nodeId];
      const nodeClass = this.nodeRegistry.getNode(node.class_type);
      
      // If node has side effects (like SaveImage), it's considered connected
      if (nodeClass && nodeClass.OUTPUT_NODE) {
        connectedNodes.add(nodeId);
        
        // Mark all dependencies as connected
        const deps = this.getAllDependencies(nodeId, connections);
        deps.forEach(dep => connectedNodes.add(dep));
      }
    }

    // Return nodes that are not connected
    return nodeIds.filter(id => !connectedNodes.has(id));
  }

  /**
   * Get all dependencies of a node recursively
   * @param {string} nodeId - Node ID
   * @param {Map} connections - Node connections map
   * @returns {Set} Set of dependency node IDs
   */
  getAllDependencies(nodeId, connections) {
    const deps = new Set();
    const visited = new Set();

    const traverse = (id) => {
      if (visited.has(id)) return;
      visited.add(id);

      const neighbors = connections.get(id) || [];
      for (const neighbor of neighbors) {
        deps.add(neighbor);
        traverse(neighbor);
      }
    };

    traverse(nodeId);
    return deps;
  }
}

module.exports = WorkflowValidator;

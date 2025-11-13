/**
 * WorkflowJSONLoader
 * Loads and parses ComfyUI workflow JSON files
 */

const fs = require('fs');
const path = require('path');

class WorkflowJSONLoader {
  /**
   * Load workflow from JSON file
   * @param {string} filePath - Path to workflow JSON file
   * @returns {Object} Parsed workflow
   */
  static loadFromFile(filePath) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Workflow file not found: ${filePath}`);
    }

    const content = fs.readFileSync(filePath, 'utf8');
    return this.parseWorkflow(content);
  }

  /**
   * Parse workflow JSON string
   * @param {string} jsonString - JSON string
   * @returns {Object} Parsed workflow
   */
  static parseWorkflow(jsonString) {
    try {
      const workflow = JSON.parse(jsonString);
      return this.validateAndNormalize(workflow);
    } catch (error) {
      throw new Error(`Failed to parse workflow JSON: ${error.message}`);
    }
  }

  /**
   * Validate and normalize workflow structure
   * @param {Object} workflow - Raw workflow object
   * @returns {Object} Normalized workflow
   */
  static validateAndNormalize(workflow) {
    // Validate required fields
    if (!workflow.nodes || !Array.isArray(workflow.nodes)) {
      throw new Error('Workflow must have a "nodes" array');
    }

    if (!workflow.links || !Array.isArray(workflow.links)) {
      throw new Error('Workflow must have a "links" array');
    }

    // Normalize workflow
    const normalized = {
      version: workflow.version || '0.4',
      lastNodeId: workflow.last_node_id || workflow.lastNodeId || 0,
      lastLinkId: workflow.last_link_id || workflow.lastLinkId || 0,
      nodes: this.normalizeNodes(workflow.nodes),
      links: this.normalizeLinks(workflow.links),
      groups: workflow.groups || [],
      config: workflow.config || {},
      extra: workflow.extra || {}
    };

    return normalized;
  }

  /**
   * Normalize nodes array
   * @param {Array} nodes - Raw nodes array
   * @returns {Array} Normalized nodes
   */
  static normalizeNodes(nodes) {
    return nodes.map(node => {
      // Skip Note nodes (they're just UI annotations)
      if (node.type === 'Note') {
        return null;
      }

      return {
        id: node.id,
        type: node.type,
        pos: node.pos || [0, 0],
        size: node.size || { 0: 200, 1: 100 },
        order: node.order,
        mode: node.mode || 0, // 0 = active, 4 = bypassed
        inputs: this.normalizeInputs(node.inputs || []),
        outputs: this.normalizeOutputs(node.outputs || []),
        properties: node.properties || {},
        widgetValues: node.widgets_values || []
      };
    }).filter(node => node !== null);
  }

  /**
   * Normalize node inputs
   * @param {Array} inputs - Raw inputs array
   * @returns {Array} Normalized inputs
   */
  static normalizeInputs(inputs) {
    return inputs.map(input => ({
      name: input.name,
      type: input.type,
      link: input.link || null,
      label: input.label || input.name,
      slotIndex: input.slot_index
    }));
  }

  /**
   * Normalize node outputs
   * @param {Array} outputs - Raw outputs array
   * @returns {Array} Normalized outputs
   */
  static normalizeOutputs(outputs) {
    return outputs.map(output => ({
      name: output.name,
      type: output.type,
      links: output.links || [],
      label: output.label || output.name,
      slotIndex: output.slot_index
    }));
  }

  /**
   * Normalize links array
   * @param {Array} links - Raw links array
   * @returns {Array} Normalized links
   */
  static normalizeLinks(links) {
    return links.map(link => {
      // Link format: [id, sourceNodeId, sourceSlot, targetNodeId, targetSlot, type]
      if (Array.isArray(link)) {
        return {
          id: link[0],
          sourceNodeId: link[1],
          sourceSlot: link[2],
          targetNodeId: link[3],
          targetSlot: link[4],
          type: link[5]
        };
      }
      
      // Already normalized
      return link;
    });
  }

  /**
   * Convert workflow to execution graph
   * @param {Object} workflow - Normalized workflow
   * @returns {Object} Execution graph
   */
  static toExecutionGraph(workflow) {
    const graph = {
      nodes: new Map(),
      edges: [],
      executionOrder: []
    };

    // Build nodes map
    workflow.nodes.forEach(node => {
      graph.nodes.set(node.id, {
        id: node.id,
        type: node.type,
        inputs: {},
        outputs: {},
        widgetValues: node.widgetValues,
        properties: node.properties,
        mode: node.mode
      });
    });

    // Build edges from links
    workflow.links.forEach(link => {
      const sourceNode = graph.nodes.get(link.sourceNodeId);
      const targetNode = graph.nodes.get(link.targetNodeId);

      if (!sourceNode || !targetNode) {
        console.warn(`Invalid link: ${link.id} - missing node`);
        return;
      }

      // Find input/output names
      const workflowSourceNode = workflow.nodes.find(n => n.id === link.sourceNodeId);
      const workflowTargetNode = workflow.nodes.find(n => n.id === link.targetNodeId);

      const outputName = workflowSourceNode?.outputs[link.sourceSlot]?.name || `output_${link.sourceSlot}`;
      const inputName = workflowTargetNode?.inputs[link.targetSlot]?.name || `input_${link.targetSlot}`;

      graph.edges.push({
        id: link.id,
        from: link.sourceNodeId,
        to: link.targetNodeId,
        fromOutput: outputName,
        toInput: inputName,
        type: link.type
      });
    });

    // Calculate execution order (topological sort)
    graph.executionOrder = this.calculateExecutionOrder(graph);

    return graph;
  }

  /**
   * Calculate execution order using topological sort
   * @param {Object} graph - Execution graph
   * @returns {Array} Ordered node IDs
   */
  static calculateExecutionOrder(graph) {
    const visited = new Set();
    const order = [];
    const visiting = new Set();

    // Build adjacency list
    const adjacency = new Map();
    graph.nodes.forEach((node, id) => {
      adjacency.set(id, []);
    });

    graph.edges.forEach(edge => {
      adjacency.get(edge.from).push(edge.to);
    });

    // DFS visit
    const visit = (nodeId) => {
      if (visited.has(nodeId)) return;
      if (visiting.has(nodeId)) {
        throw new Error(`Circular dependency detected at node ${nodeId}`);
      }

      visiting.add(nodeId);

      const neighbors = adjacency.get(nodeId) || [];
      neighbors.forEach(neighborId => visit(neighborId));

      visiting.delete(nodeId);
      visited.add(nodeId);
      order.push(nodeId);
    };

    // Visit all nodes
    graph.nodes.forEach((node, id) => {
      if (!visited.has(id)) {
        visit(id);
      }
    });

    return order;
  }

  /**
   * Get workflow statistics
   * @param {Object} workflow - Normalized workflow
   * @returns {Object} Statistics
   */
  static getStatistics(workflow) {
    const nodeTypes = {};
    workflow.nodes.forEach(node => {
      nodeTypes[node.type] = (nodeTypes[node.type] || 0) + 1;
    });

    return {
      totalNodes: workflow.nodes.length,
      totalLinks: workflow.links.length,
      totalGroups: workflow.groups.length,
      nodeTypes,
      version: workflow.version
    };
  }

  /**
   * Extract widget values for a node
   * @param {Object} node - Node object
   * @param {Object} nodeClass - Node class definition
   * @returns {Object} Widget values mapped to input names
   */
  static extractWidgetValues(node, nodeClass) {
    const values = {};
    
    if (!node.widgetValues || !nodeClass.INPUT_TYPES) {
      return values;
    }

    const inputTypes = nodeClass.INPUT_TYPES();
    const required = inputTypes.required || {};
    
    // Map widget values to input names
    const inputNames = Object.keys(required);
    node.widgetValues.forEach((value, index) => {
      if (index < inputNames.length) {
        values[inputNames[index]] = value;
      }
    });

    return values;
  }

  /**
   * Save workflow to JSON file
   * @param {Object} workflow - Workflow object
   * @param {string} filePath - Output file path
   */
  static saveToFile(workflow, filePath) {
    const json = JSON.stringify(workflow, null, 2);
    fs.writeFileSync(filePath, json, 'utf8');
  }

  /**
   * Validate workflow compatibility
   * @param {Object} workflow - Workflow object
   * @param {Object} nodeRegistry - Node registry
   * @returns {Object} Validation result
   */
  static validateCompatibility(workflow, nodeRegistry) {
    const errors = [];
    const warnings = [];
    const missingNodes = new Set();

    workflow.nodes.forEach(node => {
      // Check if node type exists
      if (!nodeRegistry.getNode(node.type)) {
        missingNodes.add(node.type);
        errors.push(`Node type not found: ${node.type} (node ${node.id})`);
      }
    });

    // Check for broken links
    workflow.links.forEach(link => {
      const sourceNode = workflow.nodes.find(n => n.id === link.sourceNodeId);
      const targetNode = workflow.nodes.find(n => n.id === link.targetNodeId);

      if (!sourceNode) {
        errors.push(`Link ${link.id}: source node ${link.sourceNodeId} not found`);
      }
      if (!targetNode) {
        errors.push(`Link ${link.id}: target node ${link.targetNodeId} not found`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      missingNodes: Array.from(missingNodes)
    };
  }
}

module.exports = WorkflowJSONLoader;

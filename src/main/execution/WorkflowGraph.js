/**
 * Workflow Graph
 * Manages node graph structure and execution order
 * Supports ComfyUI workflow JSON format
 */

class WorkflowGraph {
  constructor(workflowJson = null) {
    this.nodes = new Map();
    this.connections = new Map();
    this.executionOrder = [];
    this.workflowData = null;
    
    if (workflowJson) {
      this.buildFromWorkflowJson(workflowJson);
    }
  }

  /**
   * Build graph from ComfyUI workflow JSON
   * @param {Object} workflowJson - ComfyUI workflow format
   */
  buildFromWorkflowJson(workflowJson) {
    this.clear();
    this.workflowData = workflowJson;
    
    // Handle both ComfyUI formats: {nodes: {...}} or direct node map
    const nodesData = workflowJson.nodes || workflowJson;
    
    if (!nodesData || typeof nodesData !== 'object') {
      throw new Error('Invalid workflow JSON: missing nodes data');
    }
    
    // First pass: Add all nodes
    for (const [nodeId, nodeData] of Object.entries(nodesData)) {
      if (!nodeData.class_type) {
        console.warn(`Node ${nodeId} missing class_type, skipping`);
        continue;
      }
      
      const node = {
        id: nodeId,
        class_type: nodeData.class_type,
        inputs: nodeData.inputs || {},
        outputs: nodeData.outputs || {},
        properties: nodeData.properties || {},
        widgets_values: nodeData.widgets_values || []
      };
      
      this.nodes.set(nodeId, node);
      this.connections.set(nodeId, { inputs: [], outputs: [] });
    }
    
    // Second pass: Build connections from inputs
    for (const [nodeId, nodeData] of Object.entries(nodesData)) {
      if (!nodeData.inputs) continue;
      
      for (const [inputName, inputValue] of Object.entries(nodeData.inputs)) {
        // Check if input is a connection (array format: [sourceNodeId, outputIndex])
        if (Array.isArray(inputValue) && inputValue.length >= 2) {
          const sourceNodeId = String(inputValue[0]);
          const outputIndex = inputValue[1];
          
          if (this.nodes.has(sourceNodeId)) {
            this.addConnection(sourceNodeId, outputIndex, nodeId, inputName);
          } else {
            console.warn(`Connection references non-existent node: ${sourceNodeId}`);
          }
        }
      }
    }
    
    return this;
  }

  /**
   * Add a node to the graph
   */
  addNode(node) {
    if (this.nodes.has(node.id)) {
      throw new Error(`Node with id ${node.id} already exists`);
    }
    this.nodes.set(node.id, node);
    this.connections.set(node.id, { inputs: [], outputs: [] });
  }

  /**
   * Remove a node from the graph
   */
  removeNode(nodeId) {
    // Remove all connections to/from this node
    const connections = this.connections.get(nodeId);
    if (connections) {
      for (const conn of connections.inputs) {
        this.removeConnection(conn.fromNode, conn.fromOutput, nodeId, conn.toInput);
      }
      for (const conn of connections.outputs) {
        this.removeConnection(nodeId, conn.fromOutput, conn.toNode, conn.toInput);
      }
    }
    
    this.nodes.delete(nodeId);
    this.connections.delete(nodeId);
  }

  /**
   * Get a node by id
   */
  getNode(nodeId) {
    return this.nodes.get(nodeId);
  }

  /**
   * Add a connection between nodes
   */
  addConnection(fromNodeId, fromOutput, toNodeId, toInput) {
    if (!this.nodes.has(fromNodeId)) {
      throw new Error(`Source node ${fromNodeId} not found`);
    }
    if (!this.nodes.has(toNodeId)) {
      throw new Error(`Target node ${toNodeId} not found`);
    }

    const connection = {
      fromNode: fromNodeId,
      fromOutput,
      toNode: toNodeId,
      toInput
    };

    this.connections.get(fromNodeId).outputs.push(connection);
    this.connections.get(toNodeId).inputs.push(connection);

    // Check for cycles
    if (this.hasCycle()) {
      this.removeConnection(fromNodeId, fromOutput, toNodeId, toInput);
      throw new Error('Connection would create a cycle');
    }
  }

  /**
   * Remove a connection between nodes
   */
  removeConnection(fromNodeId, fromOutput, toNodeId, toInput) {
    const fromConns = this.connections.get(fromNodeId);
    const toConns = this.connections.get(toNodeId);

    if (fromConns) {
      fromConns.outputs = fromConns.outputs.filter(
        c => !(c.fromOutput === fromOutput && c.toNode === toNodeId && c.toInput === toInput)
      );
    }

    if (toConns) {
      toConns.inputs = toConns.inputs.filter(
        c => !(c.fromNode === fromNodeId && c.fromOutput === fromOutput && c.toInput === toInput)
      );
    }
  }

  /**
   * Get all connections for a node
   */
  getConnections(nodeId) {
    return this.connections.get(nodeId) || { inputs: [], outputs: [] };
  }

  /**
   * Check if the graph has cycles using DFS
   * @returns {Object} { hasCycle: boolean, cycle: Array|null }
   */
  detectCycles() {
    const visited = new Set();
    const recursionStack = new Set();
    const parent = new Map();
    let cycleNodes = null;

    const dfs = (nodeId) => {
      visited.add(nodeId);
      recursionStack.add(nodeId);

      const connections = this.connections.get(nodeId);
      if (connections) {
        for (const conn of connections.outputs) {
          const targetNode = conn.toNode;
          
          if (!visited.has(targetNode)) {
            parent.set(targetNode, nodeId);
            if (dfs(targetNode)) {
              return true;
            }
          } else if (recursionStack.has(targetNode)) {
            // Found a cycle - reconstruct it
            cycleNodes = [targetNode];
            let current = nodeId;
            while (current !== targetNode) {
              cycleNodes.unshift(current);
              current = parent.get(current);
              if (!current) break;
            }
            cycleNodes.unshift(targetNode);
            return true;
          }
        }
      }

      recursionStack.delete(nodeId);
      return false;
    };

    for (const nodeId of this.nodes.keys()) {
      if (!visited.has(nodeId)) {
        if (dfs(nodeId)) {
          return { hasCycle: true, cycle: cycleNodes };
        }
      }
    }

    return { hasCycle: false, cycle: null };
  }

  /**
   * Check if the graph has cycles (legacy method)
   * @returns {boolean}
   */
  hasCycle() {
    return this.detectCycles().hasCycle;
  }

  /**
   * Calculate execution order using Kahn's topological sort algorithm
   * @returns {Array} Ordered array of node IDs
   * @throws {Error} If graph contains cycles
   */
  topologicalSort() {
    const inDegree = new Map();
    const queue = [];
    const order = [];

    // Initialize in-degree for all nodes
    for (const nodeId of this.nodes.keys()) {
      inDegree.set(nodeId, 0);
    }

    // Calculate in-degree (number of incoming edges)
    for (const [nodeId, connections] of this.connections.entries()) {
      inDegree.set(nodeId, connections.inputs.length);
    }

    // Add nodes with no dependencies to queue
    for (const [nodeId, degree] of inDegree.entries()) {
      if (degree === 0) {
        queue.push(nodeId);
      }
    }

    // Process queue using BFS
    while (queue.length > 0) {
      const nodeId = queue.shift();
      order.push(nodeId);

      const connections = this.connections.get(nodeId);
      if (connections) {
        for (const conn of connections.outputs) {
          const targetDegree = inDegree.get(conn.toNode) - 1;
          inDegree.set(conn.toNode, targetDegree);
          
          if (targetDegree === 0) {
            queue.push(conn.toNode);
          }
        }
      }
    }

    // If not all nodes are in order, there's a cycle
    if (order.length !== this.nodes.size) {
      const cycleInfo = this.detectCycles();
      const cycleStr = cycleInfo.cycle ? cycleInfo.cycle.join(' -> ') : 'unknown';
      throw new Error(`Graph contains cycles: ${cycleStr}`);
    }

    this.executionOrder = order;
    return order;
  }

  /**
   * Calculate execution order (legacy method)
   * @returns {Array} Ordered array of node IDs
   */
  calculateExecutionOrder() {
    return this.topologicalSort();
  }

  /**
   * Get all nodes that a given node depends on (upstream dependencies)
   * @param {string} nodeId - Node ID
   * @param {boolean} recursive - If true, get all transitive dependencies
   * @returns {Array} Array of node IDs
   */
  getDependencies(nodeId, recursive = false) {
    if (!this.nodes.has(nodeId)) {
      throw new Error(`Node ${nodeId} not found`);
    }

    const dependencies = new Set();
    const connections = this.connections.get(nodeId);
    
    if (!connections) return [];

    // Get direct dependencies
    for (const conn of connections.inputs) {
      dependencies.add(conn.fromNode);
    }

    // Get transitive dependencies if recursive
    if (recursive) {
      const visited = new Set([nodeId]);
      const queue = Array.from(dependencies);
      
      while (queue.length > 0) {
        const depId = queue.shift();
        if (visited.has(depId)) continue;
        
        visited.add(depId);
        const depConnections = this.connections.get(depId);
        
        if (depConnections) {
          for (const conn of depConnections.inputs) {
            if (!visited.has(conn.fromNode)) {
              dependencies.add(conn.fromNode);
              queue.push(conn.fromNode);
            }
          }
        }
      }
    }

    return Array.from(dependencies);
  }

  /**
   * Get all nodes that depend on a given node (downstream dependents)
   * @param {string} nodeId - Node ID
   * @param {boolean} recursive - If true, get all transitive dependents
   * @returns {Array} Array of node IDs
   */
  getDependents(nodeId, recursive = false) {
    if (!this.nodes.has(nodeId)) {
      throw new Error(`Node ${nodeId} not found`);
    }

    const dependents = new Set();
    const connections = this.connections.get(nodeId);
    
    if (!connections) return [];

    // Get direct dependents
    for (const conn of connections.outputs) {
      dependents.add(conn.toNode);
    }

    // Get transitive dependents if recursive
    if (recursive) {
      const visited = new Set([nodeId]);
      const queue = Array.from(dependents);
      
      while (queue.length > 0) {
        const depId = queue.shift();
        if (visited.has(depId)) continue;
        
        visited.add(depId);
        const depConnections = this.connections.get(depId);
        
        if (depConnections) {
          for (const conn of depConnections.outputs) {
            if (!visited.has(conn.toNode)) {
              dependents.add(conn.toNode);
              queue.push(conn.toNode);
            }
          }
        }
      }
    }

    return Array.from(dependents);
  }

  /**
   * Get nodes that have no dependencies (start nodes)
   */
  getStartNodes() {
    const startNodes = [];
    for (const [nodeId, connections] of this.connections.entries()) {
      if (connections.inputs.length === 0) {
        startNodes.push(nodeId);
      }
    }
    return startNodes;
  }

  /**
   * Get nodes that have no outputs (end nodes)
   */
  getEndNodes() {
    const endNodes = [];
    for (const [nodeId, connections] of this.connections.entries()) {
      if (connections.outputs.length === 0) {
        endNodes.push(nodeId);
      }
    }
    return endNodes;
  }

  /**
   * Serialize the graph to ComfyUI workflow JSON format
   * @returns {Object} ComfyUI-compatible workflow JSON
   */
  toWorkflowJson() {
    const workflow = {};
    
    for (const [nodeId, node] of this.nodes.entries()) {
      workflow[nodeId] = {
        class_type: node.class_type,
        inputs: { ...node.inputs },
        outputs: node.outputs || {},
        properties: node.properties || {},
        widgets_values: node.widgets_values || []
      };
    }
    
    return workflow;
  }

  /**
   * Serialize the graph (generic format)
   */
  serialize() {
    const nodes = [];
    const connections = [];

    for (const [id, node] of this.nodes.entries()) {
      if (node.serialize && typeof node.serialize === 'function') {
        nodes.push(node.serialize());
      } else {
        nodes.push({
          id,
          class_type: node.class_type,
          inputs: node.inputs,
          outputs: node.outputs,
          properties: node.properties
        });
      }
    }

    for (const [nodeId, conns] of this.connections.entries()) {
      for (const conn of conns.outputs) {
        connections.push({
          from: conn.fromNode,
          fromOutput: conn.fromOutput,
          to: conn.toNode,
          toInput: conn.toInput
        });
      }
    }

    return { nodes, connections };
  }

  /**
   * Clear the graph
   */
  clear() {
    this.nodes.clear();
    this.connections.clear();
    this.executionOrder = [];
  }

  /**
   * Validate the graph structure
   * @returns {Object} { valid: boolean, errors: Array }
   */
  validate() {
    const errors = [];
    
    // Check for cycles
    const cycleInfo = this.detectCycles();
    if (cycleInfo.hasCycle) {
      errors.push({
        type: 'cycle',
        message: 'Graph contains cycles',
        cycle: cycleInfo.cycle
      });
    }
    
    // Check for disconnected nodes (nodes with no inputs and no outputs)
    for (const [nodeId, connections] of this.connections.entries()) {
      if (connections.inputs.length === 0 && connections.outputs.length === 0) {
        const node = this.nodes.get(nodeId);
        // Only warn if it's not an input/output node
        if (node && !node.class_type?.includes('Input') && !node.class_type?.includes('Output')) {
          errors.push({
            type: 'disconnected',
            message: `Node ${nodeId} is disconnected`,
            nodeId
          });
        }
      }
    }
    
    // Check for missing nodes in connections
    for (const [nodeId, connections] of this.connections.entries()) {
      for (const conn of connections.inputs) {
        if (!this.nodes.has(conn.fromNode)) {
          errors.push({
            type: 'missing_node',
            message: `Connection references non-existent source node: ${conn.fromNode}`,
            nodeId,
            missingNode: conn.fromNode
          });
        }
      }
      for (const conn of connections.outputs) {
        if (!this.nodes.has(conn.toNode)) {
          errors.push({
            type: 'missing_node',
            message: `Connection references non-existent target node: ${conn.toNode}`,
            nodeId,
            missingNode: conn.toNode
          });
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get subgraph containing a node and all its dependencies
   * @param {string} nodeId - Node ID
   * @returns {WorkflowGraph} New graph containing subgraph
   */
  getSubgraph(nodeId) {
    const subgraph = new WorkflowGraph();
    const nodesToInclude = new Set([nodeId, ...this.getDependencies(nodeId, true)]);
    
    // Add nodes
    for (const id of nodesToInclude) {
      const node = this.nodes.get(id);
      if (node) {
        subgraph.addNode({ ...node });
      }
    }
    
    // Add connections
    for (const id of nodesToInclude) {
      const connections = this.connections.get(id);
      if (connections) {
        for (const conn of connections.outputs) {
          if (nodesToInclude.has(conn.toNode)) {
            subgraph.addConnection(
              conn.fromNode,
              conn.fromOutput,
              conn.toNode,
              conn.toInput
            );
          }
        }
      }
    }
    
    return subgraph;
  }

  /**
   * Get graph statistics
   */
  getStats() {
    const startNodes = this.getStartNodes();
    const endNodes = this.getEndNodes();
    const cycleInfo = this.detectCycles();
    
    return {
      nodeCount: this.nodes.size,
      connectionCount: Array.from(this.connections.values())
        .reduce((sum, c) => sum + c.outputs.length, 0),
      startNodes: startNodes.length,
      endNodes: endNodes.length,
      hasCycles: cycleInfo.hasCycle,
      maxDepth: this.calculateMaxDepth(),
      avgConnections: this.nodes.size > 0 
        ? Array.from(this.connections.values())
            .reduce((sum, c) => sum + c.inputs.length + c.outputs.length, 0) / this.nodes.size
        : 0
    };
  }

  /**
   * Calculate maximum depth of the graph
   * @returns {number} Maximum depth
   */
  calculateMaxDepth() {
    const depths = new Map();
    const startNodes = this.getStartNodes();
    
    // Initialize start nodes with depth 0
    for (const nodeId of startNodes) {
      depths.set(nodeId, 0);
    }
    
    // Calculate depths using topological order
    try {
      const order = this.topologicalSort();
      
      for (const nodeId of order) {
        const connections = this.connections.get(nodeId);
        if (!connections) continue;
        
        const currentDepth = depths.get(nodeId) || 0;
        
        for (const conn of connections.outputs) {
          const targetDepth = depths.get(conn.toNode) || 0;
          depths.set(conn.toNode, Math.max(targetDepth, currentDepth + 1));
        }
      }
      
      return Math.max(...Array.from(depths.values()), 0);
    } catch (error) {
      return -1; // Graph has cycles
    }
  }
}

module.exports = WorkflowGraph;

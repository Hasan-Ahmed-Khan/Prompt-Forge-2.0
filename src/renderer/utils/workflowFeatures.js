/**
 * Advanced Workflow Features
 * Provides workflow variables, conditional execution, loops, subroutines, and optimization
 */

/**
 * Workflow Variables Manager
 * Manages global parameters and variables that can be used across the workflow
 */
export class WorkflowVariablesManager {
  constructor() {
    this.variables = new Map();
    this.listeners = new Set();
  }

  /**
   * Set a variable value
   */
  setVariable(name, value, type = 'string') {
    this.variables.set(name, { value, type, updatedAt: Date.now() });
    this.notifyListeners();
  }

  /**
   * Get a variable value
   */
  getVariable(name) {
    return this.variables.get(name)?.value;
  }

  /**
   * Get all variables
   */
  getAllVariables() {
    return Array.from(this.variables.entries()).map(([name, data]) => ({
      name,
      ...data,
    }));
  }

  /**
   * Delete a variable
   */
  deleteVariable(name) {
    this.variables.delete(name);
    this.notifyListeners();
  }

  /**
   * Clear all variables
   */
  clearVariables() {
    this.variables.clear();
    this.notifyListeners();
  }

  /**
   * Subscribe to variable changes
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notify all listeners of changes
   */
  notifyListeners() {
    this.listeners.forEach(callback => callback(this.getAllVariables()));
  }

  /**
   * Resolve variable references in a string
   * Example: "Hello {{name}}" with name="World" -> "Hello World"
   */
  resolveVariables(text) {
    if (typeof text !== 'string') return text;

    return text.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
      const value = this.getVariable(varName);
      return value !== undefined ? String(value) : match;
    });
  }

  /**
   * Export variables to JSON
   */
  exportVariables() {
    return {
      timestamp: new Date().toISOString(),
      variables: Object.fromEntries(this.variables),
    };
  }

  /**
   * Import variables from JSON
   */
  importVariables(data) {
    if (data.variables) {
      this.variables = new Map(Object.entries(data.variables));
      this.notifyListeners();
    }
  }
}

/**
 * Conditional Execution Node
 * Evaluates conditions and routes execution accordingly
 */
export const ConditionalNode = {
  name: 'Conditional',
  category: 'control_flow',
  color: '#ff6b6b',
  description: 'Execute different branches based on conditions',
  inputs: [
    { id: 'input', name: 'input', type: '*' },
    { id: 'condition', name: 'condition', type: 'STRING' },
  ],
  outputs: [
    { id: 'true_output', name: 'TRUE', type: '*' },
    { id: 'false_output', name: 'FALSE', type: '*' },
  ],
  properties: [
    {
      id: 'operator',
      name: 'Operator',
      type: 'select',
      value: 'equals',
      options: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains', 'exists'],
    },
    {
      id: 'compare_value',
      name: 'Compare Value',
      type: 'string',
      value: '',
    },
  ],
  execute: (inputs, properties) => {
    const { input, condition } = inputs;
    const { operator, compare_value } = properties;

    let result = false;

    switch (operator) {
      case 'equals':
        result = input == compare_value;
        break;
      case 'not_equals':
        result = input != compare_value;
        break;
      case 'greater_than':
        result = Number(input) > Number(compare_value);
        break;
      case 'less_than':
        result = Number(input) < Number(compare_value);
        break;
      case 'contains':
        result = String(input).includes(String(compare_value));
        break;
      case 'exists':
        result = input !== null && input !== undefined;
        break;
    }

    return result
      ? { true_output: input, false_output: null }
      : { true_output: null, false_output: input };
  },
};

/**
 * Loop Node
 * Iterates over a range or array
 */
export const LoopNode = {
  name: 'Loop',
  category: 'control_flow',
  color: '#ff6b6b',
  description: 'Iterate over a range or array',
  inputs: [
    { id: 'input', name: 'input', type: '*' },
  ],
  outputs: [
    { id: 'item', name: 'ITEM', type: '*' },
    { id: 'index', name: 'INDEX', type: 'INT' },
    { id: 'complete', name: 'COMPLETE', type: '*' },
  ],
  properties: [
    {
      id: 'loop_type',
      name: 'Loop Type',
      type: 'select',
      value: 'range',
      options: ['range', 'array', 'count'],
    },
    {
      id: 'start',
      name: 'Start',
      type: 'int',
      value: 0,
    },
    {
      id: 'end',
      name: 'End',
      type: 'int',
      value: 10,
    },
    {
      id: 'step',
      name: 'Step',
      type: 'int',
      value: 1,
    },
  ],
  execute: async (inputs, properties, context) => {
    const { input } = inputs;
    const { loop_type, start, end, step } = properties;

    const results = [];

    if (loop_type === 'range') {
      for (let i = start; i < end; i += step) {
        results.push({ item: i, index: i - start });
      }
    } else if (loop_type === 'array' && Array.isArray(input)) {
      input.forEach((item, index) => {
        results.push({ item, index });
      });
    } else if (loop_type === 'count') {
      for (let i = 0; i < end; i++) {
        results.push({ item: input, index: i });
      }
    }

    return { results, complete: true };
  },
};

/**
 * Subroutine/Function Node
 * Encapsulates a reusable workflow segment
 */
export class SubroutineManager {
  constructor() {
    this.subroutines = new Map();
  }

  /**
   * Register a subroutine
   */
  registerSubroutine(name, workflow, inputs, outputs) {
    this.subroutines.set(name, {
      name,
      workflow,
      inputs,
      outputs,
      createdAt: Date.now(),
    });
  }

  /**
   * Get a subroutine
   */
  getSubroutine(name) {
    return this.subroutines.get(name);
  }

  /**
   * Execute a subroutine
   */
  async executeSubroutine(name, inputValues, executor) {
    const subroutine = this.getSubroutine(name);
    if (!subroutine) {
      throw new Error(`Subroutine "${name}" not found`);
    }

    // Create a copy of the workflow with input values
    const workflowCopy = JSON.parse(JSON.stringify(subroutine.workflow));

    // Map input values to workflow nodes
    Object.entries(inputValues).forEach(([inputName, value]) => {
      const inputMapping = subroutine.inputs.find(i => i.name === inputName);
      if (inputMapping) {
        // Set the value in the corresponding node
        const node = workflowCopy.nodes[inputMapping.nodeId];
        if (node) {
          node.data.properties.find(p => p.id === inputMapping.propertyId).value = value;
        }
      }
    });

    // Execute the workflow
    const result = await executor(workflowCopy);

    // Extract output values
    const outputValues = {};
    subroutine.outputs.forEach(output => {
      const node = result.nodes[output.nodeId];
      if (node && node.result) {
        outputValues[output.name] = node.result[output.outputId];
      }
    });

    return outputValues;
  }

  /**
   * List all subroutines
   */
  listSubroutines() {
    return Array.from(this.subroutines.values());
  }

  /**
   * Delete a subroutine
   */
  deleteSubroutine(name) {
    this.subroutines.delete(name);
  }
}

/**
 * Workflow Optimizer
 * Analyzes and optimizes workflow structure
 */
export class WorkflowOptimizer {
  /**
   * Analyze workflow for optimization opportunities
   */
  analyzeWorkflow(nodes, edges) {
    const issues = [];
    const suggestions = [];

    // Check for disconnected nodes
    const connectedNodeIds = new Set();
    edges.forEach(edge => {
      connectedNodeIds.add(edge.source);
      connectedNodeIds.add(edge.target);
    });

    nodes.forEach(node => {
      if (!connectedNodeIds.has(node.id) && node.data.inputs?.length > 0) {
        issues.push({
          type: 'disconnected_node',
          severity: 'warning',
          nodeId: node.id,
          message: `Node "${node.data.label}" is not connected`,
        });
      }
    });

    // Check for duplicate nodes with same configuration
    const nodeConfigs = new Map();
    nodes.forEach(node => {
      const config = JSON.stringify({
        type: node.type,
        properties: node.data.properties,
      });

      if (nodeConfigs.has(config)) {
        suggestions.push({
          type: 'duplicate_node',
          severity: 'info',
          nodeIds: [nodeConfigs.get(config), node.id],
          message: 'Duplicate nodes detected - consider reusing outputs',
        });
      } else {
        nodeConfigs.set(config, node.id);
      }
    });

    // Check for long execution chains
    const chains = this.findExecutionChains(nodes, edges);
    chains.forEach(chain => {
      if (chain.length > 10) {
        suggestions.push({
          type: 'long_chain',
          severity: 'info',
          nodeIds: chain,
          message: `Long execution chain (${chain.length} nodes) - consider breaking into subroutines`,
        });
      }
    });

    // Check for parallel execution opportunities
    const parallelGroups = this.findParallelGroups(nodes, edges);
    if (parallelGroups.length > 0) {
      suggestions.push({
        type: 'parallel_execution',
        severity: 'info',
        groups: parallelGroups,
        message: `${parallelGroups.length} groups of nodes can be executed in parallel`,
      });
    }

    return { issues, suggestions };
  }

  /**
   * Find execution chains in the workflow
   */
  findExecutionChains(nodes, edges) {
    const chains = [];
    const visited = new Set();

    const dfs = (nodeId, chain) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      chain.push(nodeId);

      const outgoingEdges = edges.filter(e => e.source === nodeId);
      if (outgoingEdges.length === 0) {
        chains.push([...chain]);
      } else {
        outgoingEdges.forEach(edge => {
          dfs(edge.target, chain);
        });
      }

      chain.pop();
    };

    // Find root nodes (no incoming edges)
    const rootNodes = nodes.filter(node =>
      !edges.some(e => e.target === node.id)
    );

    rootNodes.forEach(node => {
      dfs(node.id, []);
    });

    return chains;
  }

  /**
   * Find groups of nodes that can be executed in parallel
   */
  findParallelGroups(nodes, edges) {
    const groups = [];
    const nodeDepths = new Map();

    // Calculate depth for each node
    const calculateDepth = (nodeId, visited = new Set()) => {
      if (visited.has(nodeId)) return 0;
      if (nodeDepths.has(nodeId)) return nodeDepths.get(nodeId);

      visited.add(nodeId);

      const incomingEdges = edges.filter(e => e.target === nodeId);
      if (incomingEdges.length === 0) {
        nodeDepths.set(nodeId, 0);
        return 0;
      }

      const maxDepth = Math.max(
        ...incomingEdges.map(e => calculateDepth(e.source, visited))
      );

      const depth = maxDepth + 1;
      nodeDepths.set(nodeId, depth);
      return depth;
    };

    nodes.forEach(node => calculateDepth(node.id));

    // Group nodes by depth
    const depthGroups = new Map();
    nodeDepths.forEach((depth, nodeId) => {
      if (!depthGroups.has(depth)) {
        depthGroups.set(depth, []);
      }
      depthGroups.get(depth).push(nodeId);
    });

    // Find groups with multiple nodes (parallel execution opportunities)
    depthGroups.forEach((nodeIds, depth) => {
      if (nodeIds.length > 1) {
        groups.push({
          depth,
          nodeIds,
          count: nodeIds.length,
        });
      }
    });

    return groups;
  }

  /**
   * Auto-layout workflow nodes
   */
  autoLayout(nodes, edges, options = {}) {
    const {
      horizontalSpacing = 300,
      verticalSpacing = 150,
      startX = 100,
      startY = 100,
    } = options;

    // Calculate node depths
    const nodeDepths = new Map();
    const calculateDepth = (nodeId, visited = new Set()) => {
      if (visited.has(nodeId)) return 0;
      if (nodeDepths.has(nodeId)) return nodeDepths.get(nodeId);

      visited.add(nodeId);

      const incomingEdges = edges.filter(e => e.target === nodeId);
      if (incomingEdges.length === 0) {
        nodeDepths.set(nodeId, 0);
        return 0;
      }

      const maxDepth = Math.max(
        ...incomingEdges.map(e => calculateDepth(e.source, visited))
      );

      const depth = maxDepth + 1;
      nodeDepths.set(nodeId, depth);
      return depth;
    };

    nodes.forEach(node => calculateDepth(node.id));

    // Group nodes by depth
    const depthGroups = new Map();
    nodeDepths.forEach((depth, nodeId) => {
      if (!depthGroups.has(depth)) {
        depthGroups.set(depth, []);
      }
      depthGroups.get(depth).push(nodeId);
    });

    // Position nodes
    const layoutedNodes = nodes.map(node => {
      const depth = nodeDepths.get(node.id) || 0;
      const nodesAtDepth = depthGroups.get(depth) || [];
      const indexAtDepth = nodesAtDepth.indexOf(node.id);

      return {
        ...node,
        position: {
          x: startX + depth * horizontalSpacing,
          y: startY + indexAtDepth * verticalSpacing,
        },
      };
    });

    return layoutedNodes;
  }

  /**
   * Optimize workflow by removing redundant nodes
   */
  optimizeWorkflow(nodes, edges) {
    // Remove disconnected nodes
    const connectedNodeIds = new Set();
    edges.forEach(edge => {
      connectedNodeIds.add(edge.source);
      connectedNodeIds.add(edge.target);
    });

    const optimizedNodes = nodes.filter(node =>
      connectedNodeIds.has(node.id) || node.data.outputs?.length === 0
    );

    return { nodes: optimizedNodes, edges };
  }
}

/**
 * Workflow Analytics
 * Tracks and analyzes workflow execution metrics
 */
export class WorkflowAnalytics {
  constructor() {
    this.executions = [];
    this.metrics = new Map();
  }

  /**
   * Record a workflow execution
   */
  recordExecution(workflowId, duration, nodeMetrics, success = true, error = null) {
    const execution = {
      id: `exec-${Date.now()}`,
      workflowId,
      timestamp: Date.now(),
      duration,
      nodeMetrics,
      success,
      error,
    };

    this.executions.push(execution);

    // Update aggregate metrics
    if (!this.metrics.has(workflowId)) {
      this.metrics.set(workflowId, {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        totalDuration: 0,
        avgDuration: 0,
        minDuration: Infinity,
        maxDuration: 0,
      });
    }

    const metrics = this.metrics.get(workflowId);
    metrics.totalExecutions++;
    if (success) {
      metrics.successfulExecutions++;
    } else {
      metrics.failedExecutions++;
    }
    metrics.totalDuration += duration;
    metrics.avgDuration = metrics.totalDuration / metrics.totalExecutions;
    metrics.minDuration = Math.min(metrics.minDuration, duration);
    metrics.maxDuration = Math.max(metrics.maxDuration, duration);

    this.metrics.set(workflowId, metrics);
  }

  /**
   * Get metrics for a workflow
   */
  getWorkflowMetrics(workflowId) {
    return this.metrics.get(workflowId);
  }

  /**
   * Get all executions for a workflow
   */
  getWorkflowExecutions(workflowId, limit = 10) {
    return this.executions
      .filter(e => e.workflowId === workflowId)
      .slice(-limit)
      .reverse();
  }

  /**
   * Get performance trends
   */
  getPerformanceTrends(workflowId, timeWindow = 3600000) {
    const now = Date.now();
    const recentExecutions = this.executions.filter(
      e => e.workflowId === workflowId && now - e.timestamp < timeWindow
    );

    if (recentExecutions.length === 0) return null;

    const durations = recentExecutions.map(e => e.duration);
    const successRate = recentExecutions.filter(e => e.success).length / recentExecutions.length;

    return {
      executionCount: recentExecutions.length,
      avgDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      successRate,
      timeWindow,
    };
  }

  /**
   * Export analytics data
   */
  exportAnalytics() {
    return {
      timestamp: new Date().toISOString(),
      executions: this.executions,
      metrics: Object.fromEntries(this.metrics),
    };
  }

  /**
   * Clear analytics data
   */
  clearAnalytics() {
    this.executions = [];
    this.metrics.clear();
  }
}

export default {
  WorkflowVariablesManager,
  ConditionalNode,
  LoopNode,
  SubroutineManager,
  WorkflowOptimizer,
  WorkflowAnalytics,
};

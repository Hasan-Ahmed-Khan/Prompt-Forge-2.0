/**
 * WorkflowOptimizer - Optimizes workflow structure and provides auto-layout
 * Analyzes workflows for performance improvements and visual organization
 */

class WorkflowOptimizer {
  constructor(nodeRegistry) {
    this.nodeRegistry = nodeRegistry;
  }

  /**
   * Optimize workflow structure
   * @param {Object} workflow - Workflow to optimize
   * @param {Object} options - Optimization options
   * @returns {Object} Optimized workflow with suggestions
   */
  optimize(workflow, options = {}) {
    const {
      removeRedundant = true,
      consolidateNodes = true,
      optimizeConnections = true,
      autoLayout = false,
    } = options;

    let optimizedWorkflow = { ...workflow };
    const suggestions = [];
    const changes = [];

    // Remove redundant nodes
    if (removeRedundant) {
      const redundancyResult = this.removeRedundantNodes(optimizedWorkflow);
      optimizedWorkflow = redundancyResult.workflow;
      suggestions.push(...redundancyResult.suggestions);
      changes.push(...redundancyResult.changes);
    }

    // Consolidate identical nodes
    if (consolidateNodes) {
      const consolidationResult = this.consolidateIdenticalNodes(optimizedWorkflow);
      optimizedWorkflow = consolidationResult.workflow;
      suggestions.push(...consolidationResult.suggestions);
      changes.push(...consolidationResult.changes);
    }

    // Optimize connection paths
    if (optimizeConnections) {
      const connectionResult = this.optimizeConnectionPaths(optimizedWorkflow);
      optimizedWorkflow = connectionResult.workflow;
      suggestions.push(...connectionResult.suggestions);
    }

    // Auto-layout nodes
    if (autoLayout) {
      optimizedWorkflow = this.autoLayoutNodes(optimizedWorkflow);
      changes.push({ type: 'layout', message: 'Applied automatic layout' });
    }

    return {
      workflow: optimizedWorkflow,
      suggestions,
      changes,
      stats: this.calculateStats(workflow, optimizedWorkflow),
    };
  }

  /**
   * Remove redundant nodes that don't affect output
   * @param {Object} workflow - Workflow
   * @returns {Object} Result with optimized workflow
   */
  removeRedundantNodes(workflow) {
    const suggestions = [];
    const changes = [];
    const optimized = { ...workflow };

    // Find output nodes
    const outputNodes = this.findOutputNodes(workflow);
    
    // Find all nodes that contribute to outputs
    const contributingNodes = new Set();
    outputNodes.forEach(nodeId => {
      this.findDependencies(nodeId, workflow, contributingNodes);
    });

    // Remove non-contributing nodes
    Object.keys(workflow).forEach(nodeId => {
      if (!contributingNodes.has(nodeId) && !outputNodes.includes(nodeId)) {
        delete optimized[nodeId];
        changes.push({
          type: 'removed',
          nodeId,
          reason: 'Node does not contribute to any output',
        });
      }
    });

    if (changes.length > 0) {
      suggestions.push({
        type: 'redundancy',
        severity: 'medium',
        message: `Removed ${changes.length} redundant nodes`,
        changes,
      });
    }

    return { workflow: optimized, suggestions, changes };
  }

  /**
   * Consolidate identical nodes
   * @param {Object} workflow - Workflow
   * @returns {Object} Result with optimized workflow
   */
  consolidateIdenticalNodes(workflow) {
    const suggestions = [];
    const changes = [];
    const optimized = JSON.parse(JSON.stringify(workflow));

    // Group nodes by their configuration
    const nodeGroups = new Map();
    
    Object.entries(workflow).forEach(([nodeId, node]) => {
      const key = this.getNodeSignature(node);
      if (!nodeGroups.has(key)) {
        nodeGroups.set(key, []);
      }
      nodeGroups.get(key).push(nodeId);
    });

    // Find groups with duplicates
    nodeGroups.forEach((nodeIds, signature) => {
      if (nodeIds.length > 1) {
        // Keep the first node, redirect others
        const keepNodeId = nodeIds[0];
        const removeNodeIds = nodeIds.slice(1);

        removeNodeIds.forEach(removeId => {
          // Update all connections pointing to removed node
          Object.entries(optimized).forEach(([targetId, targetNode]) => {
            if (targetNode.inputs) {
              Object.entries(targetNode.inputs).forEach(([inputName, inputValue]) => {
                if (Array.isArray(inputValue) && inputValue[0] === removeId) {
                  optimized[targetId].inputs[inputName] = [keepNodeId, inputValue[1]];
                }
              });
            }
          });

          // Remove the duplicate node
          delete optimized[removeId];

          changes.push({
            type: 'consolidated',
            removedNodeId: removeId,
            replacedWith: keepNodeId,
            reason: 'Identical node configuration',
          });
        });

        suggestions.push({
          type: 'consolidation',
          severity: 'low',
          message: `Consolidated ${removeNodeIds.length} duplicate nodes into ${keepNodeId}`,
          nodes: nodeIds,
        });
      }
    });

    return { workflow: optimized, suggestions, changes };
  }

  /**
   * Optimize connection paths by adding reroute nodes where beneficial
   * @param {Object} workflow - Workflow
   * @returns {Object} Result with suggestions
   */
  optimizeConnectionPaths(workflow) {
    const suggestions = [];

    // Find nodes with many outgoing connections
    const connectionCounts = new Map();
    
    Object.entries(workflow).forEach(([nodeId, node]) => {
      if (node.inputs) {
        Object.values(node.inputs).forEach(inputValue => {
          if (Array.isArray(inputValue)) {
            const sourceId = inputValue[0];
            connectionCounts.set(sourceId, (connectionCounts.get(sourceId) || 0) + 1);
          }
        });
      }
    });

    // Suggest reroute nodes for highly connected nodes
    connectionCounts.forEach((count, nodeId) => {
      if (count > 5) {
        suggestions.push({
          type: 'connection_optimization',
          severity: 'low',
          message: `Node ${nodeId} has ${count} outgoing connections. Consider using reroute nodes for better organization.`,
          nodeId,
          connectionCount: count,
        });
      }
    });

    return { workflow, suggestions };
  }

  /**
   * Auto-layout nodes using hierarchical layout algorithm
   * @param {Object} workflow - Workflow
   * @returns {Object} Workflow with updated positions
   */
  autoLayoutNodes(workflow) {
    const optimized = JSON.parse(JSON.stringify(workflow));

    // Calculate node levels (depth in dependency graph)
    const levels = this.calculateNodeLevels(workflow);

    // Group nodes by level
    const levelGroups = new Map();
    Object.entries(levels).forEach(([nodeId, level]) => {
      if (!levelGroups.has(level)) {
        levelGroups.set(level, []);
      }
      levelGroups.get(level).push(nodeId);
    });

    // Layout parameters
    const HORIZONTAL_SPACING = 300;
    const VERTICAL_SPACING = 150;
    const START_X = 100;
    const START_Y = 100;

    // Position nodes level by level
    const sortedLevels = Array.from(levelGroups.keys()).sort((a, b) => a - b);
    
    sortedLevels.forEach(level => {
      const nodesInLevel = levelGroups.get(level);
      const x = START_X + (level * HORIZONTAL_SPACING);

      nodesInLevel.forEach((nodeId, index) => {
        const y = START_Y + (index * VERTICAL_SPACING);
        
        if (!optimized[nodeId].pos) {
          optimized[nodeId].pos = [0, 0];
        }
        
        optimized[nodeId].pos = [x, y];
      });
    });

    return optimized;
  }

  /**
   * Calculate node levels (depth in dependency graph)
   * @param {Object} workflow - Workflow
   * @returns {Object} Map of nodeId to level
   */
  calculateNodeLevels(workflow) {
    const levels = {};
    const visited = new Set();

    const calculateLevel = (nodeId) => {
      if (visited.has(nodeId)) {
        return levels[nodeId] || 0;
      }

      visited.add(nodeId);
      const node = workflow[nodeId];

      if (!node || !node.inputs) {
        levels[nodeId] = 0;
        return 0;
      }

      let maxDependencyLevel = -1;

      Object.values(node.inputs).forEach(inputValue => {
        if (Array.isArray(inputValue)) {
          const sourceId = inputValue[0];
          if (workflow[sourceId]) {
            const depLevel = calculateLevel(sourceId);
            maxDependencyLevel = Math.max(maxDependencyLevel, depLevel);
          }
        }
      });

      levels[nodeId] = maxDependencyLevel + 1;
      return levels[nodeId];
    };

    Object.keys(workflow).forEach(nodeId => {
      calculateLevel(nodeId);
    });

    return levels;
  }

  /**
   * Find output nodes in workflow
   * @param {Object} workflow - Workflow
   * @returns {Array} List of output node IDs
   */
  findOutputNodes(workflow) {
    const outputNodes = [];

    Object.entries(workflow).forEach(([nodeId, node]) => {
      const nodeClass = this.nodeRegistry.getNode(node.class_type);
      
      // Check if node is an output node
      if (nodeClass && nodeClass.OUTPUT_NODE) {
        outputNodes.push(nodeId);
      }

      // Also check for common output node types
      if (node.class_type.includes('Save') || node.class_type.includes('Preview')) {
        outputNodes.push(nodeId);
      }
    });

    return outputNodes;
  }

  /**
   * Find all dependencies of a node recursively
   * @param {string} nodeId - Node ID
   * @param {Object} workflow - Workflow
   * @param {Set} visited - Set of visited nodes
   */
  findDependencies(nodeId, workflow, visited = new Set()) {
    if (visited.has(nodeId)) return;
    
    visited.add(nodeId);
    const node = workflow[nodeId];

    if (!node || !node.inputs) return;

    Object.values(node.inputs).forEach(inputValue => {
      if (Array.isArray(inputValue)) {
        const sourceId = inputValue[0];
        if (workflow[sourceId]) {
          this.findDependencies(sourceId, workflow, visited);
        }
      }
    });
  }

  /**
   * Generate signature for node (for duplicate detection)
   * @param {Object} node - Node
   * @returns {string} Node signature
   */
  getNodeSignature(node) {
    // Create a signature based on node type and non-connection inputs
    const inputs = {};
    
    if (node.inputs) {
      Object.entries(node.inputs).forEach(([key, value]) => {
        // Only include direct values, not connections
        if (!Array.isArray(value)) {
          inputs[key] = value;
        }
      });
    }

    return JSON.stringify({
      class_type: node.class_type,
      inputs,
    });
  }

  /**
   * Calculate statistics comparing original and optimized workflows
   * @param {Object} original - Original workflow
   * @param {Object} optimized - Optimized workflow
   * @returns {Object} Statistics
   */
  calculateStats(original, optimized) {
    const originalNodeCount = Object.keys(original).length;
    const optimizedNodeCount = Object.keys(optimized).length;

    const originalConnections = this.countConnections(original);
    const optimizedConnections = this.countConnections(optimized);

    return {
      originalNodeCount,
      optimizedNodeCount,
      nodesRemoved: originalNodeCount - optimizedNodeCount,
      originalConnections,
      optimizedConnections,
      connectionsReduced: originalConnections - optimizedConnections,
      reductionPercentage: ((originalNodeCount - optimizedNodeCount) / originalNodeCount * 100).toFixed(2),
    };
  }

  /**
   * Count total connections in workflow
   * @param {Object} workflow - Workflow
   * @returns {number} Connection count
   */
  countConnections(workflow) {
    let count = 0;

    Object.values(workflow).forEach(node => {
      if (node.inputs) {
        Object.values(node.inputs).forEach(inputValue => {
          if (Array.isArray(inputValue)) {
            count++;
          }
        });
      }
    });

    return count;
  }

  /**
   * Suggest performance improvements
   * @param {Object} workflow - Workflow
   * @returns {Array} List of suggestions
   */
  suggestImprovements(workflow) {
    const suggestions = [];

    // Check for long dependency chains
    const levels = this.calculateNodeLevels(workflow);
    const maxLevel = Math.max(...Object.values(levels));

    if (maxLevel > 15) {
      suggestions.push({
        type: 'performance',
        severity: 'high',
        message: `Workflow has deep dependency chain (${maxLevel} levels). Consider simplifying or using caching.`,
      });
    }

    // Check for nodes with many connections
    const connectionCounts = new Map();
    Object.entries(workflow).forEach(([nodeId, node]) => {
      if (node.inputs) {
        Object.values(node.inputs).forEach(inputValue => {
          if (Array.isArray(inputValue)) {
            const sourceId = inputValue[0];
            connectionCounts.set(sourceId, (connectionCounts.get(sourceId) || 0) + 1);
          }
        });
      }
    });

    connectionCounts.forEach((count, nodeId) => {
      if (count > 10) {
        suggestions.push({
          type: 'complexity',
          severity: 'medium',
          message: `Node ${nodeId} has ${count} outgoing connections. Consider using intermediate nodes.`,
          nodeId,
        });
      }
    });

    // Check for potential caching opportunities
    const nodeTypes = new Map();
    Object.entries(workflow).forEach(([nodeId, node]) => {
      const type = node.class_type;
      if (!nodeTypes.has(type)) {
        nodeTypes.set(type, []);
      }
      nodeTypes.get(type).push(nodeId);
    });

    // Suggest caching for expensive operations
    const expensiveTypes = ['KSampler', 'VAEDecode', 'VAEEncode', 'ControlNetApply'];
    expensiveTypes.forEach(type => {
      const nodes = nodeTypes.get(type) || [];
      if (nodes.length > 2) {
        suggestions.push({
          type: 'performance',
          severity: 'low',
          message: `Multiple ${type} nodes detected. Enable caching to improve re-execution performance.`,
          nodeType: type,
          count: nodes.length,
        });
      }
    });

    return suggestions;
  }
}

module.exports = WorkflowOptimizer;

/**
 * Workflow Executor
 * Executes workflow graphs with caching and progress tracking
 * Supports ComfyUI-style node execution
 */

const EventEmitter = require('events');
const WorkflowGraph = require('./WorkflowGraph');

class WorkflowExecutor extends EventEmitter {
  constructor(options = {}) {
    super();
    this.graph = options.graph || null;
    this.cache = options.cache || null;
    this.nodeRegistry = options.nodeRegistry || null;
    this.executionContext = options.executionContext || null;
    this.pythonBridge = options.pythonBridge || null;
    
    this.results = new Map();
    this.nodeOutputs = new Map(); // Store outputs by node ID
    this.isExecuting = false;
    this.shouldStop = false;
    this.shouldInterrupt = false;
    this.currentNode = null;
    this.executionStartTime = null;
    this.nodeExecutionTimes = new Map();
    this.errors = [];
  }

  /**
   * Set the workflow graph
   * @param {WorkflowGraph|Object} graphOrJson - WorkflowGraph instance or JSON
   */
  setGraph(graphOrJson) {
    if (graphOrJson instanceof WorkflowGraph) {
      this.graph = graphOrJson;
    } else {
      this.graph = new WorkflowGraph(graphOrJson);
    }
  }

  /**
   * Execute the entire workflow
   * @param {Object} initialInputs - Initial input values
   * @returns {Promise<Map>} Map of node results
   */
  async execute(initialInputs = {}) {
    if (this.isExecuting) {
      throw new Error('Workflow is already executing');
    }

    if (!this.graph) {
      throw new Error('No workflow graph set');
    }

    try {
      this.isExecuting = true;
      this.shouldStop = false;
      this.shouldInterrupt = false;
      this.results.clear();
      this.nodeOutputs.clear();
      this.errors = [];
      this.executionStartTime = Date.now();
      this.nodeExecutionTimes.clear();

      // Validate graph before execution
      const validation = this.graph.validate();
      if (!validation.valid) {
        const error = new Error('Workflow validation failed');
        error.validationErrors = validation.errors;
        throw error;
      }

      this.emit('start', { 
        nodeCount: this.graph.nodes.size,
        timestamp: this.executionStartTime
      });

      // Calculate execution order
      const executionOrder = this.graph.topologicalSort();
      
      // Execute nodes in order
      for (let i = 0; i < executionOrder.length; i++) {
        // Check for interrupt
        if (this.shouldInterrupt) {
          this.emit('interrupted', { 
            nodeId: this.currentNode,
            completedNodes: i,
            totalNodes: executionOrder.length
          });
          break;
        }

        if (this.shouldStop) {
          this.emit('stopped', {
            completedNodes: i,
            totalNodes: executionOrder.length
          });
          break;
        }

        const nodeId = executionOrder[i];
        const nodeData = this.graph.getNode(nodeId);
        
        this.currentNode = nodeId;
        
        try {
          const result = await this.executeNode(nodeId, initialInputs);
          
          this.emit('nodeComplete', { 
            nodeId, 
            className: nodeData.class_type,
            result,
            progress: (i + 1) / executionOrder.length,
            executionTime: this.nodeExecutionTimes.get(nodeId)
          });

        } catch (error) {
          this.errors.push({
            nodeId,
            className: nodeData.class_type,
            error: error.message,
            stack: error.stack
          });
          
          this.emit('nodeError', { 
            nodeId, 
            className: nodeData.class_type,
            error: error.message,
            stack: error.stack
          });
          
          // Stop execution on error
          throw error;
        }
      }

      const executionTime = Date.now() - this.executionStartTime;
      
      this.emit('complete', { 
        results: this.nodeOutputs,
        executionTime,
        nodeCount: executionOrder.length,
        errors: this.errors
      });
      
      return this.nodeOutputs;

    } catch (error) {
      const executionTime = Date.now() - this.executionStartTime;
      
      this.emit('error', { 
        error: error.message,
        stack: error.stack,
        currentNode: this.currentNode,
        executionTime,
        errors: this.errors
      });
      
      throw error;
    } finally {
      this.isExecuting = false;
      this.currentNode = null;
    }
  }

  /**
   * Execute a single node
   * Requirements: 19.5 - Check cache before execution, store results after
   * @param {string} nodeId - Node ID
   * @param {Object} initialInputs - Initial input values
   * @returns {Promise<*>} Node execution result
   */
  async executeNode(nodeId, initialInputs = {}) {
    const nodeData = this.graph.getNode(nodeId);
    if (!nodeData) {
      throw new Error(`Node ${nodeId} not found in graph`);
    }

    const nodeStartTime = Date.now();
    
    this.emit('nodeStart', { 
      nodeId, 
      className: nodeData.class_type,
      progress: this.getProgress().progress
    });

    try {
      // Gather inputs for this node
      const nodeInputs = await this.resolveNodeInputs(nodeId, initialInputs);
      
      // Check cache before execution (Requirement 19.5)
      let result = null;
      let cacheHit = false;
      let cacheKey = null;
      
      if (this.cache) {
        // Generate cache key using cache's method if available
        if (this.cache.generateKey) {
          cacheKey = this.cache.generateKey(nodeId, nodeInputs);
        } else {
          cacheKey = this.generateCacheKey(nodeId, nodeInputs);
        }
        
        // Try to get from cache
        result = this.cache.get(cacheKey);
        
        if (result !== null) {
          cacheHit = true;
          
          // Log cache hit (Requirement 19.5)
          this.emit('cacheHit', { 
            nodeId, 
            className: nodeData.class_type,
            cacheKey 
          });
          
          console.log(`[Cache] HIT for node ${nodeId} (${nodeData.class_type})`);
        } else {
          // Log cache miss (Requirement 19.5)
          this.emit('cacheMiss', { 
            nodeId, 
            className: nodeData.class_type,
            cacheKey 
          });
          
          console.log(`[Cache] MISS for node ${nodeId} (${nodeData.class_type})`);
        }
      }

      // Execute if not cached
      if (result === null) {
        result = await this.runNode(nodeData, nodeInputs);
        
        // Store in cache after successful execution (Requirement 19.5)
        if (this.cache && result !== null) {
          const dependencies = this.graph.getDependencies(nodeId);
          
          // Check if cache supports dependency tracking
          if (this.cache.set.length > 2) {
            // DependencyAwareCache - pass dependencies
            this.cache.set(cacheKey, result, dependencies);
            console.log(`[Cache] STORED node ${nodeId} with ${dependencies.length} dependencies`);
          } else {
            // BasicCache or LRUCache - no dependencies
            this.cache.set(cacheKey, result);
            console.log(`[Cache] STORED node ${nodeId}`);
          }
        }
      }

      // Store result
      this.results.set(nodeId, result);
      this.nodeOutputs.set(nodeId, result);
      
      const executionTime = Date.now() - nodeStartTime;
      this.nodeExecutionTimes.set(nodeId, executionTime);
      
      this.emit('nodeProgress', {
        nodeId,
        className: nodeData.class_type,
        cacheHit,
        executionTime
      });

      return result;

    } catch (error) {
      const executionTime = Date.now() - nodeStartTime;
      this.nodeExecutionTimes.set(nodeId, executionTime);
      
      error.nodeId = nodeId;
      error.nodeClass = nodeData.class_type;
      error.executionTime = executionTime;
      
      throw error;
    }
  }

  /**
   * Run a node using the node registry
   * @param {Object} nodeData - Node data from graph
   * @param {Object} inputs - Resolved inputs
   * @returns {Promise<*>} Node result
   */
  async runNode(nodeData, inputs) {
    if (!this.nodeRegistry) {
      throw new Error('NodeRegistry not available');
    }

    const NodeClass = this.nodeRegistry.getNode(nodeData.class_type);
    if (!NodeClass) {
      throw new Error(`Node class not found: ${nodeData.class_type}`);
    }

    // Create node instance
    const nodeInstance = new NodeClass();
    
    // Get the function name to call
    const functionName = NodeClass.FUNCTION || 'execute';
    
    if (!nodeInstance[functionName]) {
      throw new Error(`Node ${nodeData.class_type} does not have function: ${functionName}`);
    }

    // Execute the node
    const result = await nodeInstance[functionName](inputs, this.executionContext);
    
    return result;
  }

  /**
   * Resolve inputs for a node from connections and initial inputs
   * @param {string} nodeId - Node ID
   * @param {Object} initialInputs - Initial input values
   * @returns {Promise<Object>} Resolved inputs
   */
  async resolveNodeInputs(nodeId, initialInputs) {
    const nodeData = this.graph.getNode(nodeId);
    const nodeInputs = {};
    
    // Start with node's own input values (from workflow JSON)
    if (nodeData.inputs) {
      for (const [key, value] of Object.entries(nodeData.inputs)) {
        // Skip connection arrays, they'll be resolved below
        if (!Array.isArray(value) || value.length < 2) {
          nodeInputs[key] = value;
        }
      }
    }
    
    // Add initial inputs
    Object.assign(nodeInputs, initialInputs);
    
    // Resolve connections
    const connections = this.graph.getConnections(nodeId);

    for (const conn of connections.inputs) {
      const sourceResult = this.nodeOutputs.get(conn.fromNode);
      
      if (sourceResult === undefined) {
        throw new Error(
          `Missing result from node ${conn.fromNode} (${this.graph.getNode(conn.fromNode)?.class_type})`
        );
      }

      // Handle different output formats
      if (Array.isArray(sourceResult)) {
        // Multiple outputs - use index
        const outputIndex = parseInt(conn.fromOutput) || 0;
        nodeInputs[conn.toInput] = sourceResult[outputIndex];
      } else if (typeof sourceResult === 'object' && sourceResult !== null) {
        // Object with named outputs
        if (conn.fromOutput in sourceResult) {
          nodeInputs[conn.toInput] = sourceResult[conn.fromOutput];
        } else {
          // Use the whole object
          nodeInputs[conn.toInput] = sourceResult;
        }
      } else {
        // Single output value
        nodeInputs[conn.toInput] = sourceResult;
      }
    }

    return nodeInputs;
  }

  /**
   * Generate cache key for a node execution
   * @param {string} nodeId - Node ID
   * @param {Object} inputs - Node inputs
   * @returns {string} Cache key
   */
  generateCacheKey(nodeId, inputs) {
    const nodeData = this.graph.getNode(nodeId);
    
    // Create a deterministic key
    const keyData = {
      nodeId,
      className: nodeData.class_type,
      inputs: this.serializeInputsForCache(inputs)
    };
    
    return JSON.stringify(keyData);
  }

  /**
   * Serialize inputs for cache key generation
   * @param {Object} inputs - Node inputs
   * @returns {Object} Serialized inputs
   */
  serializeInputsForCache(inputs) {
    const serialized = {};
    
    for (const [key, value] of Object.entries(inputs)) {
      if (value === null || value === undefined) {
        serialized[key] = null;
      } else if (typeof value === 'object') {
        // For objects, create a hash or simplified representation
        serialized[key] = JSON.stringify(value);
      } else {
        serialized[key] = value;
      }
    }
    
    return serialized;
  }

  /**
   * Interrupt execution gracefully
   */
  interrupt() {
    if (!this.isExecuting) {
      return;
    }
    
    this.shouldInterrupt = true;
    this.emit('interrupting', { currentNode: this.currentNode });
  }

  /**
   * Stop execution immediately
   */
  stop() {
    this.shouldStop = true;
    this.shouldInterrupt = true;
    this.emit('stopping', { currentNode: this.currentNode });
  }

  /**
   * Cancel execution (alias for interrupt)
   */
  cancel() {
    this.interrupt();
  }

  /**
   * Get execution progress
   * @returns {Object} Progress information
   */
  getProgress() {
    if (!this.isExecuting) {
      return { 
        executing: false,
        progress: 0,
        completed: 0,
        total: 0
      };
    }

    const executionOrder = this.graph.executionOrder;
    const currentIndex = executionOrder.indexOf(this.currentNode);
    const elapsedTime = Date.now() - this.executionStartTime;
    
    // Estimate remaining time
    let estimatedTimeRemaining = null;
    if (currentIndex > 0) {
      const avgTimePerNode = elapsedTime / currentIndex;
      const remainingNodes = executionOrder.length - currentIndex;
      estimatedTimeRemaining = avgTimePerNode * remainingNodes;
    }
    
    return {
      executing: true,
      currentNode: this.currentNode,
      currentNodeClass: this.graph.getNode(this.currentNode)?.class_type,
      progress: currentIndex / executionOrder.length,
      completed: currentIndex,
      total: executionOrder.length,
      elapsedTime,
      estimatedTimeRemaining
    };
  }

  /**
   * Get result for a specific node
   * @param {string} nodeId - Node ID
   * @returns {*} Node result
   */
  getNodeResult(nodeId) {
    return this.nodeOutputs.get(nodeId);
  }

  /**
   * Get all results
   * @returns {Map} Map of all node results
   */
  getAllResults() {
    return new Map(this.nodeOutputs);
  }

  /**
   * Get execution statistics
   * @returns {Object} Execution statistics
   */
  getStatistics() {
    const totalTime = this.executionStartTime 
      ? Date.now() - this.executionStartTime 
      : 0;
    
    const executionTimes = Array.from(this.nodeExecutionTimes.values());
    const avgExecutionTime = executionTimes.length > 0
      ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length
      : 0;
    
    return {
      totalExecutionTime: totalTime,
      nodeCount: this.nodeExecutionTimes.size,
      averageNodeTime: avgExecutionTime,
      slowestNodes: this.getSlowestNodes(5),
      cacheStats: this.cache ? this.cache.getStats() : null,
      errorCount: this.errors.length,
      errors: this.errors
    };
  }

  /**
   * Get slowest executing nodes
   * @param {number} limit - Number of nodes to return
   * @returns {Array} Array of {nodeId, className, time}
   */
  getSlowestNodes(limit = 5) {
    const nodes = Array.from(this.nodeExecutionTimes.entries())
      .map(([nodeId, time]) => ({
        nodeId,
        className: this.graph.getNode(nodeId)?.class_type,
        time
      }))
      .sort((a, b) => b.time - a.time)
      .slice(0, limit);
    
    return nodes;
  }

  /**
   * Clear results and reset state
   */
  clearResults() {
    this.results.clear();
    this.nodeOutputs.clear();
    this.nodeExecutionTimes.clear();
    this.errors = [];
    this.currentNode = null;
    this.executionStartTime = null;
  }

  /**
   * Reset executor state
   */
  reset() {
    this.clearResults();
    this.shouldStop = false;
    this.shouldInterrupt = false;
    this.isExecuting = false;
  }

  /**
   * Clear the execution cache manually
   * Requirements: 19.5 - Manual cache clearing functionality
   */
  clearCache() {
    if (this.cache) {
      this.cache.clear();
      this.emit('cacheCleared', { 
        timestamp: Date.now() 
      });
      console.log('[Cache] Cache cleared manually');
    }
  }

  /**
   * Invalidate cache for specific nodes
   * @param {string|Array} nodeIds - Node ID or array of node IDs to invalidate
   */
  invalidateCache(nodeIds) {
    if (!this.cache) {
      return;
    }

    const ids = Array.isArray(nodeIds) ? nodeIds : [nodeIds];
    
    if (this.cache.invalidate) {
      // DependencyAwareCache - use invalidate method
      for (const nodeId of ids) {
        this.cache.invalidate(nodeId);
        console.log(`[Cache] Invalidated node ${nodeId} and dependents`);
      }
      
      this.emit('cacheInvalidated', { 
        nodeIds: ids,
        timestamp: Date.now() 
      });
    } else {
      // BasicCache or LRUCache - clear entire cache
      console.log('[Cache] Cache does not support selective invalidation, clearing all');
      this.clearCache();
    }
  }

  /**
   * Get cache statistics
   * @returns {Object|null} Cache statistics or null if no cache
   */
  getCacheStats() {
    return this.cache ? this.cache.getStats() : null;
  }

  /**
   * Set cache instance
   * @param {Object} cache - Cache instance (BasicCache, LRUCache, or DependencyAwareCache)
   */
  setCache(cache) {
    this.cache = cache;
  }
}

module.exports = WorkflowExecutor;

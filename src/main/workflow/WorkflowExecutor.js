/**
 * WorkflowExecutor - Executes ComfyUI-compatible workflows
 * Implements DAG execution with topological sorting, caching, and partial re-execution
 * Enhanced with debugging, profiling, and advanced execution features
 */

const ExecutionContext = require('./ExecutionContext');
const WorkflowDebugger = require('./WorkflowDebugger');
const PerformanceProfiler = require('./PerformanceProfiler');
const DataFormatConverter = require('./DataFormatConverter');
const EventEmitter = require('events');

class WorkflowExecutor extends EventEmitter {
  constructor(nodeRegistry, options = {}) {
    super();
    this.nodeRegistry = nodeRegistry;
    this.modelRegistry = options.modelRegistry;
    this.hardwareUtils = options.hardwareUtils;
    this.pythonBridge = options.pythonBridge;
    this.cache = new Map();
    this.enableCaching = options.enableCaching !== false;
    
    // Debugging and profiling
    this.debugger = new WorkflowDebugger();
    this.profiler = new PerformanceProfiler(this.hardwareUtils);
    this.formatConverter = new DataFormatConverter();
    this.enableDebugging = options.enableDebugging || false;
    this.enableProfiling = options.enableProfiling !== false;
    
    // Execution control
    this.isCancelled = false;
    this.concurrentExecutions = new Map();
    this.maxConcurrentExecutions = options.maxConcurrentExecutions || 1;
    
    // Forward debugger events
    this.debugger.on('execution-paused', (data) => this.emit('execution-paused', data));
    this.debugger.on('execution-resumed', (data) => this.emit('execution-resumed', data));
    this.debugger.on('node-start', (data) => this.emit('node-start', data));
    this.debugger.on('node-complete', (data) => this.emit('node-complete', data));
    this.debugger.on('node-error', (data) => this.emit('node-error', data));
    
    // Forward profiler events
    this.profiler.on('profiling-started', (data) => this.emit('profiling-started', data));
    this.profiler.on('profiling-stopped', (data) => this.emit('profiling-stopped', data));
    this.profiler.on('node-profiled', (data) => this.emit('node-profiled', data));
  }

  /**
   * Execute a workflow
   * @param {Object} workflow - ComfyUI workflow JSON
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution results
   */
  async execute(workflow, options = {}) {
    const promptId = options.promptId || require('uuid').v4();
    
    // Check concurrent execution limit
    if (this.concurrentExecutions.size >= this.maxConcurrentExecutions) {
      throw new Error('Maximum concurrent executions reached');
    }
    
    this.concurrentExecutions.set(promptId, { status: 'running', startTime: Date.now() });
    this.isCancelled = false;
    
    // Start profiling
    if (this.enableProfiling) {
      this.profiler.startProfiling(promptId);
    }
    
    // Reset debugger for new execution
    if (this.enableDebugging) {
      this.debugger.reset();
    }

    const context = new ExecutionContext({
      promptId,
      workflow,
      modelRegistry: this.modelRegistry,
      hardwareUtils: this.hardwareUtils,
      pythonBridge: this.pythonBridge,
      metadata: options.metadata || {},
      progressCallback: options.progressCallback,
    });

    try {
      // Emit execution start
      this.emit('execution-started', { promptId, workflow });
      
      // Build dependency graph
      const graph = this.buildDependencyGraph(workflow);

      // Topological sort
      const executionOrder = this.topologicalSort(graph);

      // Execute nodes in order
      const results = {};
      const totalNodes = executionOrder.length;

      for (let i = 0; i < executionOrder.length; i++) {
        // Check if execution was cancelled
        if (this.isCancelled) {
          throw new Error('Execution cancelled by user');
        }
        
        const nodeId = executionOrder[i];
        const node = workflow[nodeId];
        
        // Check node mode (bypass/mute)
        if (this.shouldSkipNode(node)) {
          this.emit('node-skipped', { nodeId, mode: node.mode });
          continue;
        }

        // Report progress
        const progress = Math.round(((i + 1) / totalNodes) * 100);
        if (context.progressCallback) {
          context.progressCallback(progress, nodeId);
        }
        
        this.emit('execution-progress', { promptId, progress, nodeId, totalNodes });

        // Check for breakpoint
        if (this.enableDebugging && this.debugger.shouldPause(nodeId)) {
          this.debugger.pause();
          await this.debugger.waitForResume();
        }

        // Check if we can use cached result
        const cacheKey = this.getCacheKey(nodeId, node, results);
        if (this.enableCaching && this.cache.has(cacheKey)) {
          results[nodeId] = this.cache.get(cacheKey);
          this.emit('node-cached', { nodeId });
          continue;
        }

        // Execute node with debugging and profiling
        try {
          const nodeResult = await this.executeNodeWithInstrumentation(
            nodeId,
            node,
            results,
            context
          );
          results[nodeId] = nodeResult;

          // Cache result
          if (this.enableCaching) {
            this.cache.set(cacheKey, nodeResult);
          }
        } catch (error) {
          // Record error in debugger
          if (this.enableDebugging) {
            this.debugger.onNodeError(nodeId, error);
          }
          
          throw new Error(`Error executing node ${nodeId} (${node.class_type}): ${error.message}`);
        }
      }

      // Cleanup context
      await context.cleanup();
      
      // Stop profiling
      if (this.enableProfiling) {
        const profile = this.profiler.stopProfiling(promptId);
        this.emit('profiling-complete', { promptId, profile });
      }
      
      // Emit execution complete
      this.emit('execution-completed', { promptId, results });
      
      this.concurrentExecutions.delete(promptId);

      return results;
    } catch (error) {
      await context.cleanup();
      
      // Stop profiling on error
      if (this.enableProfiling) {
        this.profiler.stopProfiling(promptId);
      }
      
      this.emit('execution-failed', { promptId, error: error.message });
      this.concurrentExecutions.delete(promptId);
      
      throw error;
    }
  }
  
  /**
   * Execute node with debugging and profiling instrumentation
   * @param {string} nodeId - Node ID
   * @param {Object} nodeData - Node data
   * @param {Object} results - Current results
   * @param {Object} context - Execution context
   * @returns {Promise<Array>} Node outputs
   */
  async executeNodeWithInstrumentation(nodeId, nodeData, results, context) {
    // Start debugging
    if (this.enableDebugging) {
      const resolvedInputs = this.resolveInputs(nodeData.inputs, results);
      this.debugger.onNodeStart(nodeId, resolvedInputs);
    }
    
    // Start profiling
    if (this.enableProfiling) {
      this.profiler.startNode(nodeId, nodeData.class_type);
    }
    
    try {
      // Execute the node
      const outputs = await this.executeNode(nodeId, nodeData, results, context);
      
      // Record completion
      if (this.enableDebugging) {
        this.debugger.onNodeComplete(nodeId, outputs);
      }
      
      if (this.enableProfiling) {
        this.profiler.endNode(nodeId, {
          outputCount: outputs.length,
          outputTypes: outputs.map(o => typeof o),
        });
      }
      
      return outputs;
    } catch (error) {
      // Record error
      if (this.enableDebugging) {
        this.debugger.onNodeError(nodeId, error);
      }
      
      if (this.enableProfiling) {
        this.profiler.endNode(nodeId, { error: error.message });
      }
      
      throw error;
    }
  }
  
  /**
   * Check if node should be skipped based on mode
   * @param {Object} node - Node data
   * @returns {boolean} True if should skip
   */
  shouldSkipNode(node) {
    // mode=2: bypass (skip execution but pass through inputs)
    // mode=4: mute (skip execution completely)
    return node.mode === 2 || node.mode === 4;
  }
  
  /**
   * Cancel current execution
   */
  cancel() {
    this.isCancelled = true;
    this.emit('execution-cancelled');
  }

  /**
   * Execute a single node
   * @param {string} nodeId - Node ID
   * @param {Object} nodeData - Node data from workflow
   * @param {Object} results - Results from previous nodes
   * @param {Object} context - Execution context
   * @returns {Promise<Array>} Node outputs
   */
  async executeNode(nodeId, nodeData, results, context) {
    const nodeClass = this.nodeRegistry.getNode(nodeData.class_type);
    if (!nodeClass) {
      throw new Error(`Unknown node type: ${nodeData.class_type}`);
    }

    // Create node instance
    const nodeInstance = this.nodeRegistry.createNode(nodeData.class_type);
    nodeInstance.setContext(context);

    // Resolve inputs with automatic format conversion
    const resolvedInputs = this.resolveInputs(nodeData.inputs, results, nodeClass);

    // Validate inputs
    const validation = nodeInstance.validateInputs(resolvedInputs);
    if (!validation.valid) {
      throw new Error(`Invalid inputs: ${validation.errors.join(', ')}`);
    }

    // Get input types to determine execution order
    const inputTypes = nodeClass.INPUT_TYPES();
    const orderedInputs = [];

    // Add required inputs first
    for (const name of Object.keys(inputTypes.required || {})) {
      orderedInputs.push(resolvedInputs[name]);
    }

    // Add optional inputs
    for (const name of Object.keys(inputTypes.optional || {})) {
      if (name in resolvedInputs) {
        orderedInputs.push(resolvedInputs[name]);
      }
    }

    // Execute node
    await nodeInstance.beforeExecute();
    
    try {
      const outputs = await nodeInstance.execute(...orderedInputs);
      await nodeInstance.afterExecute();
      
      // Ensure outputs is an array
      return Array.isArray(outputs) ? outputs : [outputs];
    } catch (error) {
      await nodeInstance.onError(error);
      throw error;
    }
  }

  /**
   * Resolve node inputs from workflow connections
   * @param {Object} inputs - Node inputs
   * @param {Object} results - Results from previous nodes
   * @param {Object} nodeClass - Node class for type checking
   * @returns {Object} Resolved inputs
   */
  resolveInputs(inputs, results, nodeClass = null) {
    const resolved = {};

    for (const [name, value] of Object.entries(inputs)) {
      if (Array.isArray(value) && value.length === 2) {
        // Connection: [nodeId, outputIndex]
        const [sourceNodeId, outputIndex] = value;
        
        if (!(sourceNodeId in results)) {
          throw new Error(`Source node ${sourceNodeId} not executed yet`);
        }

        const sourceOutputs = results[sourceNodeId];
        if (outputIndex >= sourceOutputs.length) {
          throw new Error(`Output index ${outputIndex} out of range for node ${sourceNodeId}`);
        }

        let resolvedValue = sourceOutputs[outputIndex];
        
        // Attempt automatic format conversion if node class is provided
        if (nodeClass && nodeClass.INPUT_TYPES) {
          const inputTypes = nodeClass.INPUT_TYPES();
          const expectedType = this.getExpectedInputType(name, inputTypes);
          const actualType = this.inferDataType(resolvedValue);
          
          if (expectedType && actualType && expectedType !== actualType) {
            // Check if conversion is possible
            if (this.formatConverter.canConvert(actualType, expectedType)) {
              try {
                resolvedValue = this.formatConverter.convert(resolvedValue, actualType, expectedType);
                this.emit('format-converted', {
                  from: actualType,
                  to: expectedType,
                  inputName: name,
                });
              } catch (error) {
                console.warn(`Format conversion failed: ${error.message}`);
              }
            }
          }
        }

        resolved[name] = resolvedValue;
      } else {
        // Direct value
        resolved[name] = value;
      }
    }

    return resolved;
  }
  
  /**
   * Get expected input type from INPUT_TYPES specification
   * @param {string} inputName - Input name
   * @param {Object} inputTypes - INPUT_TYPES object
   * @returns {string|null} Expected type
   */
  getExpectedInputType(inputName, inputTypes) {
    // Check required inputs
    if (inputTypes.required && inputTypes.required[inputName]) {
      const spec = inputTypes.required[inputName];
      if (typeof spec === 'string') {
        return spec;
      }
      if (Array.isArray(spec) && spec.length > 0) {
        return Array.isArray(spec[0]) ? 'SELECT' : spec[0];
      }
    }
    
    // Check optional inputs
    if (inputTypes.optional && inputTypes.optional[inputName]) {
      const spec = inputTypes.optional[inputName];
      if (typeof spec === 'string') {
        return spec;
      }
      if (Array.isArray(spec) && spec.length > 0) {
        return Array.isArray(spec[0]) ? 'SELECT' : spec[0];
      }
    }
    
    return null;
  }
  
  /**
   * Infer data type from value
   * @param {*} value - Data value
   * @returns {string} Inferred type
   */
  inferDataType(value) {
    if (value === null || value === undefined) {
      return '*';
    }
    
    if (typeof value === 'string') {
      return 'STRING';
    }
    
    if (typeof value === 'number') {
      return Number.isInteger(value) ? 'INT' : 'FLOAT';
    }
    
    if (typeof value === 'boolean') {
      return 'BOOLEAN';
    }
    
    if (typeof value === 'object') {
      // Check for specific data structures
      if (value.type) {
        return value.type;
      }
      
      if (value.data || value.path) {
        if (value.frames) {
          return 'VIDEO';
        }
        if (value.sample_rate) {
          return 'AUDIO';
        }
        if (value.width && value.height) {
          return 'IMAGE';
        }
      }
    }
    
    return '*';
  }

  /**
   * Build dependency graph from workflow
   * @param {Object} workflow - Workflow JSON
   * @returns {Map} Dependency graph
   */
  buildDependencyGraph(workflow) {
    const graph = new Map();

    for (const [nodeId, node] of Object.entries(workflow)) {
      if (!graph.has(nodeId)) {
        graph.set(nodeId, { dependencies: [], dependents: [] });
      }

      // Find dependencies from inputs
      if (node.inputs) {
        for (const inputValue of Object.values(node.inputs)) {
          if (Array.isArray(inputValue) && inputValue.length === 2) {
            const [sourceNodeId] = inputValue;
            
            // Add dependency
            graph.get(nodeId).dependencies.push(sourceNodeId);

            // Add dependent
            if (!graph.has(sourceNodeId)) {
              graph.set(sourceNodeId, { dependencies: [], dependents: [] });
            }
            graph.get(sourceNodeId).dependents.push(nodeId);
          }
        }
      }
    }

    return graph;
  }

  /**
   * Topological sort using Kahn's algorithm
   * @param {Map} graph - Dependency graph
   * @returns {Array} Sorted node IDs
   */
  topologicalSort(graph) {
    const inDegree = new Map();
    const queue = [];
    const result = [];

    // Calculate in-degree for each node
    for (const [nodeId, data] of graph.entries()) {
      inDegree.set(nodeId, data.dependencies.length);
      if (data.dependencies.length === 0) {
        queue.push(nodeId);
      }
    }

    // Process nodes with no dependencies
    while (queue.length > 0) {
      const nodeId = queue.shift();
      result.push(nodeId);

      // Reduce in-degree for dependents
      const dependents = graph.get(nodeId).dependents;
      for (const dependent of dependents) {
        const newInDegree = inDegree.get(dependent) - 1;
        inDegree.set(dependent, newInDegree);

        if (newInDegree === 0) {
          queue.push(dependent);
        }
      }
    }

    // Check for cycles
    if (result.length !== graph.size) {
      throw new Error('Workflow contains a cycle');
    }

    return result;
  }

  /**
   * Get cache key for a node
   * @param {string} nodeId - Node ID
   * @param {Object} node - Node data
   * @param {Object} results - Current results
   * @returns {string} Cache key
   */
  getCacheKey(nodeId, node, results) {
    const inputHash = this.hashInputs(node.inputs, results);
    return `${nodeId}:${node.class_type}:${inputHash}`;
  }

  /**
   * Hash node inputs for caching
   * @param {Object} inputs - Node inputs
   * @param {Object} results - Current results
   * @returns {string} Input hash
   */
  hashInputs(inputs, results) {
    const resolved = {};

    for (const [name, value] of Object.entries(inputs)) {
      if (Array.isArray(value) && value.length === 2) {
        const [sourceNodeId, outputIndex] = value;
        // Use a hash of the source output
        resolved[name] = `${sourceNodeId}:${outputIndex}`;
      } else {
        resolved[name] = value;
      }
    }

    return JSON.stringify(resolved);
  }

  /**
   * Identify changed nodes for partial re-execution
   * @param {Object} oldWorkflow - Previous workflow
   * @param {Object} newWorkflow - New workflow
   * @returns {Set} Set of changed node IDs
   */
  identifyChangedNodes(oldWorkflow, newWorkflow) {
    const changed = new Set();

    // Check for new or modified nodes
    for (const [nodeId, node] of Object.entries(newWorkflow)) {
      if (!(nodeId in oldWorkflow)) {
        changed.add(nodeId);
      } else {
        const oldNode = oldWorkflow[nodeId];
        if (JSON.stringify(node) !== JSON.stringify(oldNode)) {
          changed.add(nodeId);
        }
      }
    }

    // Check for deleted nodes
    for (const nodeId of Object.keys(oldWorkflow)) {
      if (!(nodeId in newWorkflow)) {
        changed.add(nodeId);
      }
    }

    return changed;
  }

  /**
   * Get all downstream nodes affected by changes
   * @param {Set} changedNodes - Changed node IDs
   * @param {Map} graph - Dependency graph
   * @returns {Set} Set of affected node IDs
   */
  getAffectedNodes(changedNodes, graph) {
    const affected = new Set(changedNodes);
    const queue = Array.from(changedNodes);

    while (queue.length > 0) {
      const nodeId = queue.shift();
      const dependents = graph.get(nodeId)?.dependents || [];

      for (const dependent of dependents) {
        if (!affected.has(dependent)) {
          affected.add(dependent);
          queue.push(dependent);
        }
      }
    }

    return affected;
  }

  /**
   * Clear execution cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      enabled: this.enableCaching,
    };
  }
  
  /**
   * Get debugger instance
   * @returns {WorkflowDebugger} Debugger
   */
  getDebugger() {
    return this.debugger;
  }
  
  /**
   * Get profiler instance
   * @returns {PerformanceProfiler} Profiler
   */
  getProfiler() {
    return this.profiler;
  }
  
  /**
   * Enable/disable debugging
   * @param {boolean} enabled - Enable debugging
   */
  setDebugging(enabled) {
    this.enableDebugging = enabled;
  }
  
  /**
   * Enable/disable profiling
   * @param {boolean} enabled - Enable profiling
   */
  setProfiling(enabled) {
    this.enableProfiling = enabled;
  }
  
  /**
   * Get execution statistics
   * @returns {Object} Statistics
   */
  getExecutionStats() {
    return {
      concurrentExecutions: this.concurrentExecutions.size,
      maxConcurrentExecutions: this.maxConcurrentExecutions,
      cacheStats: this.getCacheStats(),
      debuggerStats: this.enableDebugging ? this.debugger.getStatistics() : null,
      profilerStats: this.enableProfiling ? this.profiler.getAllProfiles() : null,
    };
  }
  
  /**
   * Batch execute multiple workflows
   * @param {Array} workflows - Array of {workflow, options} objects
   * @returns {Promise<Array>} Array of results
   */
  async batchExecute(workflows) {
    const results = [];
    const errors = [];
    
    this.emit('batch-execution-started', { count: workflows.length });
    
    for (let i = 0; i < workflows.length; i++) {
      const { workflow, options = {} } = workflows[i];
      
      try {
        const result = await this.execute(workflow, {
          ...options,
          promptId: options.promptId || `batch-${i}-${Date.now()}`,
        });
        
        results.push({ success: true, result });
      } catch (error) {
        results.push({ success: false, error: error.message });
        errors.push({ index: i, error: error.message });
      }
      
      this.emit('batch-execution-progress', {
        completed: i + 1,
        total: workflows.length,
        successCount: results.filter(r => r.success).length,
        errorCount: errors.length,
      });
    }
    
    this.emit('batch-execution-completed', {
      total: workflows.length,
      successful: results.filter(r => r.success).length,
      failed: errors.length,
    });
    
    return results;
  }
  
  /**
   * Get memory usage and cleanup if needed
   * @returns {Object} Memory info
   */
  async performMemoryCleanup() {
    const memoryBefore = process.memoryUsage();
    
    // Clear old cache entries
    if (this.cache.size > 1000) {
      const entriesToKeep = 500;
      const entries = Array.from(this.cache.entries());
      this.cache.clear();
      
      // Keep most recent entries
      entries.slice(-entriesToKeep).forEach(([key, value]) => {
        this.cache.set(key, value);
      });
    }
    
    // Cleanup profiler
    if (this.enableProfiling) {
      this.profiler.cleanup();
    }
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    const memoryAfter = process.memoryUsage();
    
    return {
      before: memoryBefore,
      after: memoryAfter,
      freed: memoryBefore.heapUsed - memoryAfter.heapUsed,
    };
  }
}

module.exports = WorkflowExecutor;

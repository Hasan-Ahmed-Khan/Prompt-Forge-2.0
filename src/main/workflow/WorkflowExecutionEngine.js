/**
 * WorkflowExecutionEngine
 * Implements ComfyUI's execution model with topological sorting and caching
 * 
 * Key Features:
 * - Topological sort for dependency-based execution
 * - Hash-based caching for efficient re-execution
 * - VRAM management and model loading
 * - Progress tracking via WebSocket
 * - Asynchronous queue processing
 */

const crypto = require('crypto');
const EventEmitter = require('events');

class WorkflowExecutionEngine extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.nodeRegistry = options.nodeRegistry;
    this.pythonBridge = options.pythonBridge;
    this.verbose = options.verbose || false;
    
    // Execution cache: hash -> output data
    this.executionCache = new Map();
    
    // Model cache: model_name -> { data, vram: boolean, lastUsed: timestamp }
    this.modelCache = new Map();
    
    // VRAM budget (in bytes)
    this.vramBudget = options.vramBudget || 8 * 1024 * 1024 * 1024; // 8GB default
    this.currentVramUsage = 0;
    
    // Execution queue
    this.executionQueue = [];
    this.isExecuting = false;
    
    // Statistics
    this.stats = {
      totalExecutions: 0,
      cacheHits: 0,
      cacheMisses: 0,
      nodesExecuted: 0,
      nodesSkipped: 0
    };
  }

  /**
   * Queue a workflow for execution
   * @param {Object} workflow - Workflow to execute
   * @param {Object} options - Execution options
   * @returns {Promise} Execution promise
   */
  async queuePrompt(workflow, options = {}) {
    return new Promise((resolve, reject) => {
      const queueItem = {
        workflow,
        options,
        resolve,
        reject,
        priority: options.priority || 0,
        timestamp: Date.now()
      };

      if (options.queueFront) {
        // Insert at front (Ctrl+Shift+Enter behavior)
        this.executionQueue.unshift(queueItem);
      } else {
        // Add to end (normal Queue)
        this.executionQueue.push(queueItem);
      }

      this.emit('queue_updated', {
        queueLength: this.executionQueue.length,
        position: options.queueFront ? 0 : this.executionQueue.length - 1
      });

      // Start processing if not already running
      if (!this.isExecuting) {
        this.processQueue();
      }
    });
  }

  /**
   * Process the execution queue
   */
  async processQueue() {
    if (this.isExecuting || this.executionQueue.length === 0) {
      return;
    }

    this.isExecuting = true;

    while (this.executionQueue.length > 0) {
      const queueItem = this.executionQueue.shift();
      
      this.emit('execution_start', {
        queueLength: this.executionQueue.length
      });

      try {
        const result = await this.executeWorkflow(
          queueItem.workflow,
          queueItem.options
        );
        queueItem.resolve(result);
      } catch (error) {
        queueItem.reject(error);
        this.emit('execution_error', { error });
      }

      this.emit('execution_complete', {
        queueLength: this.executionQueue.length
      });
    }

    this.isExecuting = false;
  }

  /**
   * Execute a workflow with full ComfyUI execution model
   * @param {Object} workflow - Workflow to execute
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async executeWorkflow(workflow, options = {}) {
    const startTime = Date.now();
    this.stats.totalExecutions++;

    // Step 1: Build the DAG (Directed Acyclic Graph)
    const dag = this.buildDAG(workflow);

    // Step 2: Prune the graph (remove unnecessary nodes)
    const prunedDAG = this.pruneGraph(dag, options.outputNodes);

    // Step 3: Topological sort (build execution plan)
    const executionPlan = this.topologicalSort(prunedDAG);

    if (this.verbose) {
      console.log(`Execution plan: ${executionPlan.length} nodes`);
      console.log(`Order: ${executionPlan.join(' → ')}`);
    }

    // Step 4: Execute nodes in order with caching
    const outputs = {};
    const nodeOutputs = new Map();

    for (let i = 0; i < executionPlan.length; i++) {
      const nodeId = executionPlan[i];
      const node = prunedDAG.nodes.get(nodeId);

      // Emit progress
      this.emit('executing', {
        nodeId,
        progress: (i / executionPlan.length) * 100,
        total: executionPlan.length,
        current: i + 1
      });

      // Execute node with caching
      const nodeOutput = await this.executeNodeWithCache(
        node,
        nodeOutputs,
        prunedDAG
      );

      nodeOutputs.set(nodeId, nodeOutput);

      // Store outputs from terminal nodes
      if (node.isOutput) {
        outputs[nodeId] = nodeOutput;
      }

      // Emit node complete
      this.emit('node_complete', {
        nodeId,
        cached: nodeOutput._cached || false
      });
    }

    const executionTime = Date.now() - startTime;

    return {
      success: true,
      outputs,
      executionTime,
      stats: {
        nodesExecuted: this.stats.nodesExecuted,
        nodesSkipped: this.stats.nodesSkipped,
        cacheHitRate: this.stats.cacheHits / (this.stats.cacheHits + this.stats.cacheMisses)
      }
    };
  }

  /**
   * Build DAG from workflow
   * @param {Object} workflow - Workflow object
   * @returns {Object} DAG representation
   */
  buildDAG(workflow) {
    const dag = {
      nodes: new Map(),
      edges: []
    };

    // Add nodes
    workflow.nodes.forEach(node => {
      dag.nodes.set(node.id, {
        id: node.id,
        type: node.type,
        inputs: node.inputs || [],
        outputs: node.outputs || [],
        widgetValues: node.widgetValues || [],
        properties: node.properties || {},
        mode: node.mode || 0, // 0 = active, 4 = bypassed
        isOutput: this.isOutputNode(node.type)
      });
    });

    // Add edges from links
    workflow.links.forEach(link => {
      dag.edges.push({
        id: link.id,
        from: link.sourceNodeId,
        to: link.targetNodeId,
        fromSlot: link.sourceSlot,
        toSlot: link.targetSlot,
        type: link.type
      });
    });

    return dag;
  }

  /**
   * Prune graph to only include nodes needed for outputs
   * @param {Object} dag - DAG to prune
   * @param {Array} outputNodes - Specific output nodes (optional)
   * @returns {Object} Pruned DAG
   */
  pruneGraph(dag, outputNodes = null) {
    // Find terminal nodes (output nodes or specified nodes)
    const terminals = outputNodes || 
      Array.from(dag.nodes.values())
        .filter(n => n.isOutput)
        .map(n => n.id);

    if (terminals.length === 0) {
      // No output nodes, include all
      return dag;
    }

    // Backward traversal to find all required nodes
    const required = new Set();
    const visited = new Set();

    const traverse = (nodeId) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      required.add(nodeId);

      // Find all edges that feed into this node
      const incomingEdges = dag.edges.filter(e => e.to === nodeId);
      incomingEdges.forEach(edge => {
        traverse(edge.from);
      });
    };

    terminals.forEach(nodeId => traverse(nodeId));

    // Create pruned DAG
    const prunedDAG = {
      nodes: new Map(),
      edges: []
    };

    required.forEach(nodeId => {
      prunedDAG.nodes.set(nodeId, dag.nodes.get(nodeId));
    });

    dag.edges.forEach(edge => {
      if (required.has(edge.from) && required.has(edge.to)) {
        prunedDAG.edges.push(edge);
      }
    });

    if (this.verbose) {
      console.log(`Pruned: ${dag.nodes.size} → ${prunedDAG.nodes.size} nodes`);
    }

    return prunedDAG;
  }

  /**
   * Topological sort using DFS
   * @param {Object} dag - DAG to sort
   * @returns {Array} Sorted node IDs
   */
  topologicalSort(dag) {
    const visited = new Set();
    const visiting = new Set();
    const sorted = [];

    // Build adjacency list
    const adjacency = new Map();
    dag.nodes.forEach((node, id) => {
      adjacency.set(id, []);
    });

    dag.edges.forEach(edge => {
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
      sorted.push(nodeId);
    };

    // Visit all nodes
    dag.nodes.forEach((node, id) => {
      if (!visited.has(id)) {
        visit(id);
      }
    });

    // Reverse to get correct execution order
    return sorted.reverse();
  }

  /**
   * Execute a node with caching
   * @param {Object} node - Node to execute
   * @param {Map} nodeOutputs - Previous node outputs
   * @param {Object} dag - DAG
   * @returns {Promise<Object>} Node output
   */
  async executeNodeWithCache(node, nodeOutputs, dag) {
    // Skip bypassed nodes
    if (node.mode === 4) {
      this.stats.nodesSkipped++;
      return { _bypassed: true };
    }

    // Generate hash for this node
    const hash = this.generateNodeHash(node, nodeOutputs, dag);

    // Check cache
    if (this.executionCache.has(hash)) {
      this.stats.cacheHits++;
      this.stats.nodesSkipped++;
      
      if (this.verbose) {
        console.log(`Cache HIT for node ${node.id} (${node.type})`);
      }

      const cached = this.executionCache.get(hash);
      return { ...cached, _cached: true };
    }

    // Cache miss - execute node
    this.stats.cacheMisses++;
    this.stats.nodesExecuted++;

    if (this.verbose) {
      console.log(`Cache MISS for node ${node.id} (${node.type}) - executing`);
    }

    // Gather inputs from previous nodes
    const inputs = this.gatherNodeInputs(node, nodeOutputs, dag);

    // Execute node
    const output = await this.executeNode(node, inputs);

    // Store in cache
    this.executionCache.set(hash, output);

    return output;
  }

  /**
   * Generate hash for node (for caching)
   * @param {Object} node - Node
   * @param {Map} nodeOutputs - Previous outputs
   * @param {Object} dag - DAG
   * @returns {string} Hash
   */
  generateNodeHash(node, nodeOutputs, dag) {
    const hashData = {
      type: node.type,
      widgetValues: node.widgetValues,
      properties: node.properties,
      inputHashes: {}
    };

    // Get hashes from input nodes
    const incomingEdges = dag.edges.filter(e => e.to === node.id);
    incomingEdges.forEach(edge => {
      const inputOutput = nodeOutputs.get(edge.from);
      if (inputOutput && inputOutput._hash) {
        hashData.inputHashes[edge.fromSlot] = inputOutput._hash;
      }
    });

    const hashString = JSON.stringify(hashData);
    const hash = crypto.createHash('sha256').update(hashString).digest('hex');

    return hash;
  }

  /**
   * Gather inputs for a node from previous outputs
   * @param {Object} node - Node
   * @param {Map} nodeOutputs - Previous outputs
   * @param {Object} dag - DAG
   * @returns {Object} Inputs
   */
  gatherNodeInputs(node, nodeOutputs, dag) {
    const inputs = {};

    // Add widget values as inputs
    const NodeClass = this.nodeRegistry.getNode(node.type);
    if (NodeClass && NodeClass.INPUT_TYPES) {
      const inputTypes = NodeClass.INPUT_TYPES();
      const required = inputTypes.required || {};
      const inputNames = Object.keys(required);

      node.widgetValues.forEach((value, index) => {
        if (index < inputNames.length) {
          inputs[inputNames[index]] = value;
        }
      });
    }

    // Add linked inputs
    const incomingEdges = dag.edges.filter(e => e.to === node.id);
    incomingEdges.forEach(edge => {
      const sourceNode = dag.nodes.get(edge.from);
      const sourceOutput = nodeOutputs.get(edge.from);

      if (sourceOutput && sourceNode) {
        const inputName = node.inputs[edge.toSlot]?.name || `input_${edge.toSlot}`;
        const outputName = sourceNode.outputs[edge.fromSlot]?.name || `output_${edge.fromSlot}`;
        
        inputs[inputName] = sourceOutput[outputName] || sourceOutput;
      }
    });

    return inputs;
  }

  /**
   * Execute a single node
   * @param {Object} node - Node to execute
   * @param {Object} inputs - Node inputs
   * @returns {Promise<Object>} Node output
   */
  async executeNode(node, inputs) {
    const NodeClass = this.nodeRegistry.getNode(node.type);

    if (!NodeClass) {
      // Use Python bridge for unknown nodes
      if (this.pythonBridge) {
        return await this.pythonBridge.execute(node.type, inputs);
      }
      throw new Error(`Node type not found: ${node.type}`);
    }

    // Create node instance
    const nodeInstance = new NodeClass();

    // Set Python bridge if available
    if (nodeInstance.setPythonBridge && this.pythonBridge) {
      nodeInstance.setPythonBridge(this.pythonBridge);
    }

    // Execute node
    const output = await nodeInstance.execute(inputs);

    // Add hash to output
    const hash = crypto.createHash('sha256')
      .update(JSON.stringify({ type: node.type, inputs, output }))
      .digest('hex');
    
    output._hash = hash;

    return output;
  }

  /**
   * Check if node is an output node
   * @param {string} nodeType - Node type
   * @returns {boolean} Is output node
   */
  isOutputNode(nodeType) {
    const outputTypes = [
      'SaveImage',
      'PreviewImage',
      'SaveVideo',
      'SaveAnimatedWEBP',
      'SaveAnimatedPNG'
    ];
    return outputTypes.includes(nodeType);
  }

  /**
   * Clear execution cache
   */
  clearCache() {
    this.executionCache.clear();
    this.stats.cacheHits = 0;
    this.stats.cacheMisses = 0;
    this.emit('cache_cleared');
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getCacheStats() {
    return {
      cacheSize: this.executionCache.size,
      cacheHits: this.stats.cacheHits,
      cacheMisses: this.stats.cacheMisses,
      hitRate: this.stats.cacheHits / (this.stats.cacheHits + this.stats.cacheMisses) || 0,
      nodesExecuted: this.stats.nodesExecuted,
      nodesSkipped: this.stats.nodesSkipped
    };
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getQueueStatus() {
    return {
      queueLength: this.executionQueue.length,
      isExecuting: this.isExecuting,
      totalExecutions: this.stats.totalExecutions
    };
  }
}

module.exports = WorkflowExecutionEngine;

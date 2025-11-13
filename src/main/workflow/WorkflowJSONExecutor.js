/**
 * WorkflowJSONExecutor
 * Executes ComfyUI workflow JSON files
 */

const WorkflowJSONLoader = require('./WorkflowJSONLoader');
const WorkflowExecutionEngine = require('./WorkflowExecutionEngine');
const NodeRegistry = require('./NodeRegistry');

class WorkflowJSONExecutor {
  constructor(options = {}) {
    this.nodeRegistry = options.nodeRegistry || new NodeRegistry();
    this.pythonBridge = options.pythonBridge || null;
    this.verbose = options.verbose || false;
    
    // Create execution engine with ComfyUI execution model
    this.executionEngine = new WorkflowExecutionEngine({
      nodeRegistry: this.nodeRegistry,
      pythonBridge: this.pythonBridge,
      verbose: this.verbose,
      vramBudget: options.vramBudget
    });
    
    // Forward events
    this.executionEngine.on('executing', (data) => this.emit?.('executing', data));
    this.executionEngine.on('node_complete', (data) => this.emit?.('node_complete', data));
    this.executionEngine.on('execution_start', (data) => this.emit?.('execution_start', data));
    this.executionEngine.on('execution_complete', (data) => this.emit?.('execution_complete', data));
  }

  /**
   * Execute workflow from JSON file
   * @param {string} filePath - Path to workflow JSON file
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async executeFromFile(filePath, options = {}) {
    if (this.verbose) {
      console.log(`Loading workflow from: ${filePath}`);
    }

    // Load and parse workflow
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    
    return this.executeWorkflow(workflow, options);
  }

  /**
   * Execute workflow from JSON string
   * @param {string} jsonString - Workflow JSON string
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async executeFromString(jsonString, options = {}) {
    const workflow = WorkflowJSONLoader.parseWorkflow(jsonString);
    return this.executeWorkflow(workflow, options);
  }

  /**
   * Execute parsed workflow
   * @param {Object} workflow - Parsed workflow object
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async executeWorkflow(workflow, options = {}) {
    // Validate compatibility
    const validation = WorkflowJSONLoader.validateCompatibility(workflow, this.nodeRegistry);
    
    if (!validation.valid && !options.ignoreValidation) {
      if (this.verbose) {
        console.warn('Workflow validation warnings:', validation.errors);
        console.warn('Missing nodes will use Python bridge if available');
      }
    }

    if (validation.warnings.length > 0 && this.verbose) {
      console.warn('Workflow warnings:', validation.warnings);
    }

    if (this.verbose) {
      console.log(`Executing workflow with ${workflow.nodes.length} nodes`);
    }

    // Use execution engine with ComfyUI execution model
    const result = await this.executionEngine.executeWorkflow(workflow, options);

    return {
      ...result,
      workflow: {
        version: workflow.version,
        nodeCount: workflow.nodes.length,
        linkCount: workflow.links.length
      },
      cacheStats: this.executionEngine.getCacheStats()
    };
  }

  /**
   * Convert workflow to executor format
   * @param {Object} workflow - Parsed workflow
   * @param {Object} graph - Execution graph
   * @returns {Object} Executor-compatible workflow
   */
  convertToExecutorFormat(workflow, graph) {
    const nodes = {};
    const connections = [];

    // Convert nodes
    workflow.nodes.forEach(node => {
      // Get node class
      const NodeClass = this.nodeRegistry.getNode(node.type);
      
      if (!NodeClass) {
        if (this.verbose) {
          console.warn(`Node type not found: ${node.type}, skipping node ${node.id}`);
        }
        return;
      }

      // Extract widget values as inputs
      const widgetInputs = WorkflowJSONLoader.extractWidgetValues(node, NodeClass);

      nodes[node.id] = {
        id: node.id,
        type: node.type,
        class: node.type,
        inputs: widgetInputs,
        mode: node.mode
      };
    });

    // Convert connections from edges
    graph.edges.forEach(edge => {
      connections.push({
        from: edge.from,
        to: edge.to,
        fromOutput: edge.fromOutput,
        toInput: edge.toInput
      });
    });

    return {
      nodes,
      connections,
      executionOrder: graph.executionOrder
    };
  }

  /**
   * Validate workflow before execution
   * @param {string} filePath - Path to workflow JSON file
   * @returns {Object} Validation result
   */
  validateWorkflow(filePath) {
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    const validation = WorkflowJSONLoader.validateCompatibility(workflow, this.nodeRegistry);
    const stats = WorkflowJSONLoader.getStatistics(workflow);

    return {
      ...validation,
      statistics: stats
    };
  }

  /**
   * Get workflow information without executing
   * @param {string} filePath - Path to workflow JSON file
   * @returns {Object} Workflow information
   */
  getWorkflowInfo(filePath) {
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    const stats = WorkflowJSONLoader.getStatistics(workflow);
    const graph = WorkflowJSONLoader.toExecutionGraph(workflow);

    return {
      version: workflow.version,
      statistics: stats,
      executionOrder: graph.executionOrder,
      nodes: workflow.nodes.map(n => ({
        id: n.id,
        type: n.type,
        inputs: n.inputs.length,
        outputs: n.outputs.length
      }))
    };
  }

  /**
   * Execute workflow with progress tracking
   * @param {string} filePath - Path to workflow JSON file
   * @param {Function} progressCallback - Progress callback (nodeId, progress)
   * @returns {Promise<Object>} Execution result
   */
  async executeWithProgress(filePath, progressCallback) {
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
    
    const totalNodes = graph.executionOrder.length;
    let completedNodes = 0;

    // Wrap execution with progress tracking
    const executorWorkflow = this.convertToExecutorFormat(workflow, graph);
    
    // Create executor with progress tracking
    const executor = new WorkflowExecutor({
      nodeRegistry: this.nodeRegistry,
      pythonBridge: this.pythonBridge,
      verbose: this.verbose
    });

    // Execute with progress
    const result = await executor.execute(executorWorkflow, {
      onNodeComplete: (nodeId) => {
        completedNodes++;
        const progress = (completedNodes / totalNodes) * 100;
        if (progressCallback) {
          progressCallback(nodeId, progress);
        }
      }
    });

    return result;
  }

  /**
   * Set Python bridge
   * @param {Object} bridge - Python bridge instance
   */
  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }

  /**
   * Set node registry
   * @param {NodeRegistry} registry - Node registry instance
   */
  setNodeRegistry(registry) {
    this.nodeRegistry = registry;
    this.executionEngine.nodeRegistry = registry;
  }

  /**
   * Queue a workflow for execution (ComfyUI "Queue Prompt" behavior)
   * @param {string} filePath - Path to workflow JSON file
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async queuePrompt(filePath, options = {}) {
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    return this.executionEngine.queuePrompt(workflow, options);
  }

  /**
   * Queue a workflow at the front (ComfyUI "Queue Front" behavior)
   * @param {string} filePath - Path to workflow JSON file
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Execution result
   */
  async queueFront(filePath, options = {}) {
    const workflow = WorkflowJSONLoader.loadFromFile(filePath);
    return this.executionEngine.queuePrompt(workflow, { ...options, queueFront: true });
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getQueueStatus() {
    return this.executionEngine.getQueueStatus();
  }

  /**
   * Clear execution cache
   */
  clearCache() {
    this.executionEngine.clearCache();
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getCacheStats() {
    return this.executionEngine.getCacheStats();
  }
}

module.exports = WorkflowJSONExecutor;

/**
 * WorkflowService - Integrated service for workflow execution with debugging and profiling
 * Provides a unified interface for all workflow operations
 */

const WorkflowExecutor = require('./WorkflowExecutor');
const WorkflowValidator = require('./WorkflowValidator');
const WorkflowQueue = require('./WorkflowQueue');
const ExecutionHistory = require('./ExecutionHistory');
const WorkflowWebSocket = require('./WorkflowWebSocket');
const WorkflowTemplateManager = require('./WorkflowTemplateManager');
const WorkflowOptimizer = require('./WorkflowOptimizer');
const CrossModalResourceManager = require('./CrossModalResourceManager');
const EventEmitter = require('events');

class WorkflowService extends EventEmitter {
  constructor(nodeRegistry, options = {}) {
    super();
    
    this.nodeRegistry = nodeRegistry;
    this.modelRegistry = options.modelRegistry;
    this.hardwareUtils = options.hardwareUtils;
    this.pythonBridge = options.pythonBridge;
    
    // Initialize components
    this.executor = new WorkflowExecutor(nodeRegistry, {
      modelRegistry: this.modelRegistry,
      hardwareUtils: this.hardwareUtils,
      pythonBridge: this.pythonBridge,
      enableCaching: options.enableCaching !== false,
      enableDebugging: options.enableDebugging || false,
      enableProfiling: options.enableProfiling !== false,
      maxConcurrentExecutions: options.maxConcurrentExecutions || 1,
    });
    
    this.validator = new WorkflowValidator(nodeRegistry);
    this.queue = new WorkflowQueue();
    this.history = new ExecutionHistory();
    this.templateManager = new WorkflowTemplateManager(this.validator, this.modelRegistry);
    this.optimizer = new WorkflowOptimizer(nodeRegistry);
    this.crossModalResourceManager = new CrossModalResourceManager({
      hardwareUtils: this.hardwareUtils,
      modelRegistry: this.modelRegistry,
      maxConcurrentExecutions: options.maxConcurrentExecutions || 2,
    });
    this.websocket = null; // Will be initialized with server
    
    // Initialize databases
    this.history.initialize();
    this.templateManager.initialize();
    
    // Setup event forwarding
    this.setupEventForwarding();
  }

  /**
   * Setup event forwarding from components
   */
  setupEventForwarding() {
    // Forward executor events
    this.executor.on('execution-started', (data) => {
      this.emit('execution-started', data);
      if (this.websocket) {
        this.websocket.sendExecutionStarted(data.promptId, data.workflow);
      }
    });
    
    this.executor.on('execution-progress', (data) => {
      this.queue.updateProgress(data.progress, data.nodeId);
      this.emit('execution-progress', data);
      if (this.websocket) {
        this.websocket.sendExecutionProgress(
          data.promptId,
          data.progress,
          data.nodeId,
          data.totalNodes
        );
      }
    });
    
    this.executor.on('node-start', (data) => {
      this.emit('node-start', data);
      if (this.websocket) {
        this.websocket.sendNodeStart(data.promptId || 'unknown', data.nodeId, data.inputs);
      }
    });
    
    this.executor.on('node-complete', (data) => {
      this.emit('node-complete', data);
      if (this.websocket) {
        this.websocket.sendNodeComplete(
          data.promptId || 'unknown',
          data.nodeId,
          data.outputs,
          data.duration
        );
      }
    });
    
    this.executor.on('node-cached', (data) => {
      this.emit('node-cached', data);
      if (this.websocket) {
        this.websocket.sendNodeCached(data.promptId || 'unknown', data.nodeId);
      }
    });
    
    this.executor.on('node-error', (data) => {
      this.emit('node-error', data);
      if (this.websocket) {
        this.websocket.sendNodeError(
          data.promptId || 'unknown',
          data.nodeId,
          data.error.message
        );
      }
    });
    
    this.executor.on('execution-completed', (data) => {
      this.queue.completeExecution(data.results);
      this.history.saveExecution(this.queue.currentExecution);
      this.history.saveResults(data.promptId, data.results);
      this.emit('execution-completed', data);
      if (this.websocket) {
        this.websocket.sendExecutionCompleted(data.promptId, data.results);
      }
    });
    
    this.executor.on('execution-failed', (data) => {
      this.queue.failExecution(new Error(data.error));
      this.history.saveExecution(this.queue.currentExecution);
      this.emit('execution-failed', data);
      if (this.websocket) {
        this.websocket.sendExecutionFailed(data.promptId, data.error);
      }
    });
    
    this.executor.on('execution-cancelled', (data) => {
      this.emit('execution-cancelled', data);
      if (this.websocket) {
        this.websocket.sendExecutionCancelled(data.promptId);
      }
    });
    
    this.executor.on('profiling-complete', (data) => {
      this.emit('profiling-complete', data);
      if (this.websocket) {
        this.websocket.sendProfilingData(data.promptId, data.profile);
      }
    });
    
    // Forward queue events
    this.queue.on('ready-for-execution', async (item) => {
      try {
        await this.executor.execute(item.workflow, {
          promptId: item.prompt_id,
          ...item.options,
        });
      } catch (error) {
        console.error('Execution error:', error);
      }
    });
    
    this.queue.on('queue-updated', (data) => {
      this.emit('queue-updated', data);
      if (this.websocket) {
        this.websocket.sendQueueStatus(this.queue.getStatus());
      }
    });
  }

  /**
   * Initialize WebSocket server
   * @param {Object} server - HTTP server instance
   */
  initializeWebSocket(server) {
    this.websocket = new WorkflowWebSocket(server);
    console.log('WebSocket server initialized');
  }

  /**
   * Submit workflow for execution
   * @param {Object} workflow - Workflow to execute
   * @param {Object} options - Execution options
   * @returns {Object} Queue item info
   */
  async submitWorkflow(workflow, options = {}) {
    // Validate workflow first
    const validation = this.validator.validate(workflow);
    
    if (!validation.valid) {
      throw new Error(`Workflow validation failed: ${validation.errors.join(', ')}`);
    }
    
    // Add to queue
    const queueItem = this.queue.enqueue(workflow, options);
    
    // Save to history
    this.history.saveExecution({
      prompt_id: queueItem.prompt_id,
      workflow,
      status: 'queued',
      options,
      queuedAt: Date.now(),
    });
    
    return queueItem;
  }

  /**
   * Validate workflow
   * @param {Object} workflow - Workflow to validate
   * @returns {Object} Validation result
   */
  validateWorkflow(workflow) {
    return this.validator.validate(workflow);
  }

  /**
   * Cancel execution
   * @param {string} promptId - Prompt ID to cancel
   * @returns {boolean} True if cancelled
   */
  cancelExecution(promptId) {
    const cancelled = this.queue.cancel(promptId);
    
    if (cancelled) {
      this.executor.cancel();
      this.history.updateExecution(promptId, {
        status: 'cancelled',
        completedAt: Date.now(),
      });
    }
    
    return cancelled;
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getQueueStatus() {
    return this.queue.getStatus();
  }

  /**
   * Get execution history
   * @param {Object} options - Query options
   * @returns {Array} History items
   */
  getHistory(options = {}) {
    return this.history.getHistory(options);
  }

  /**
   * Get specific execution
   * @param {string} promptId - Prompt ID
   * @returns {Object} Execution data
   */
  getExecution(promptId) {
    const execution = this.history.getExecution(promptId);
    if (!execution) return null;
    
    const results = this.history.getResults(promptId);
    return { ...execution, results };
  }

  /**
   * Get debugger instance
   * @returns {WorkflowDebugger} Debugger
   */
  getDebugger() {
    return this.executor.getDebugger();
  }

  /**
   * Get profiler instance
   * @returns {PerformanceProfiler} Profiler
   */
  getProfiler() {
    return this.executor.getProfiler();
  }

  /**
   * Enable/disable debugging
   * @param {boolean} enabled - Enable debugging
   */
  setDebugging(enabled) {
    this.executor.setDebugging(enabled);
  }

  /**
   * Enable/disable profiling
   * @param {boolean} enabled - Enable profiling
   */
  setProfiling(enabled) {
    this.executor.setProfiling(enabled);
  }

  /**
   * Add breakpoint
   * @param {string} nodeId - Node ID
   */
  addBreakpoint(nodeId) {
    this.executor.getDebugger().addBreakpoint(nodeId);
  }

  /**
   * Remove breakpoint
   * @param {string} nodeId - Node ID
   */
  removeBreakpoint(nodeId) {
    this.executor.getDebugger().removeBreakpoint(nodeId);
  }

  /**
   * Pause execution
   */
  pauseExecution() {
    this.executor.getDebugger().pause();
  }

  /**
   * Resume execution
   */
  resumeExecution() {
    this.executor.getDebugger().resume();
  }

  /**
   * Step to next node
   */
  stepNext() {
    this.executor.getDebugger().stepNext();
  }

  /**
   * Get execution statistics
   * @returns {Object} Statistics
   */
  getStatistics() {
    return {
      executor: this.executor.getExecutionStats(),
      queue: this.queue.getStatus(),
      history: this.history.getStatistics(),
    };
  }

  /**
   * Get profile for execution
   * @param {string} promptId - Prompt ID
   * @returns {Object} Profile data
   */
  getProfile(promptId) {
    return this.executor.getProfiler().getProfileSummary(promptId);
  }

  /**
   * Get optimization suggestions
   * @param {string} promptId - Prompt ID
   * @returns {Array} Suggestions
   */
  getOptimizationSuggestions(promptId) {
    return this.executor.getProfiler().getOptimizationSuggestions(promptId);
  }

  /**
   * Export profile data
   * @param {string} promptId - Prompt ID
   * @returns {Object} Exportable profile
   */
  exportProfile(promptId) {
    return this.executor.getProfiler().exportProfile(promptId);
  }

  /**
   * Perform memory cleanup
   * @returns {Object} Cleanup results
   */
  async performMemoryCleanup() {
    const executorCleanup = await this.executor.performMemoryCleanup();
    const historyCleanup = this.history.cleanup(30); // Keep 30 days
    const profilerCleanup = this.executor.getProfiler().cleanup();
    
    return {
      executor: executorCleanup,
      historyDeleted: historyCleanup,
      profilesDeleted: profilerCleanup,
    };
  }

  /**
   * Clear queue
   */
  clearQueue() {
    this.queue.clear();
  }

  /**
   * Batch execute workflows
   * @param {Array} workflows - Array of workflows
   * @returns {Promise<Array>} Results
   */
  async batchExecute(workflows) {
    return this.executor.batchExecute(workflows);
  }

  /**
   * Save workflow as template
   * @param {Object} workflow - Workflow to save
   * @param {Object} metadata - Template metadata
   * @returns {Object} Saved template info
   */
  saveTemplate(workflow, metadata) {
    return this.templateManager.saveTemplate(workflow, metadata);
  }

  /**
   * Load template
   * @param {string} templateId - Template ID
   * @param {string} version - Optional version
   * @returns {Object} Template with workflow
   */
  loadTemplate(templateId, version = null) {
    return this.templateManager.loadTemplate(templateId, version);
  }

  /**
   * Get all templates
   * @param {Object} filters - Filter options
   * @returns {Array} List of templates
   */
  getTemplates(filters = {}) {
    return this.templateManager.getTemplates(filters);
  }

  /**
   * Get template by ID
   * @param {string} templateId - Template ID
   * @returns {Object} Template metadata
   */
  getTemplate(templateId) {
    return this.templateManager.getTemplate(templateId);
  }

  /**
   * Delete template
   * @param {string} templateId - Template ID
   * @returns {boolean} Success
   */
  deleteTemplate(templateId) {
    return this.templateManager.deleteTemplate(templateId);
  }

  /**
   * Export template
   * @param {string} templateId - Template ID
   * @param {string} version - Optional version
   * @returns {Object} Exportable template package
   */
  exportTemplate(templateId, version = null) {
    return this.templateManager.exportTemplate(templateId, version);
  }

  /**
   * Import template
   * @param {Object} templatePackage - Template package
   * @returns {Object} Imported template info
   */
  importTemplate(templatePackage) {
    return this.templateManager.importTemplate(templatePackage);
  }

  /**
   * Compare template versions
   * @param {string} templateId - Template ID
   * @param {string} version1 - First version
   * @param {string} version2 - Second version
   * @returns {Object} Diff result
   */
  compareTemplateVersions(templateId, version1, version2) {
    return this.templateManager.compareVersions(templateId, version1, version2);
  }

  /**
   * Get template versions
   * @param {string} templateId - Template ID
   * @returns {Array} List of versions
   */
  getTemplateVersions(templateId) {
    return this.templateManager.getVersions(templateId);
  }

  /**
   * Toggle template favorite
   * @param {string} templateId - Template ID
   * @returns {boolean} New favorite status
   */
  toggleTemplateFavorite(templateId) {
    return this.templateManager.toggleFavorite(templateId);
  }

  /**
   * Update template metadata
   * @param {string} templateId - Template ID
   * @param {Object} metadata - Metadata to update
   */
  updateTemplateMetadata(templateId, metadata) {
    return this.templateManager.updateMetadata(templateId, metadata);
  }

  /**
   * Generate template thumbnail
   * @param {string} templateId - Template ID
   * @param {string} imagePath - Path to result image
   */
  generateTemplateThumbnail(templateId, imagePath) {
    return this.templateManager.generateThumbnail(templateId, imagePath);
  }

  /**
   * Get template analytics
   * @param {string} templateId - Template ID
   * @param {Object} options - Query options
   * @returns {Array} Analytics events
   */
  getTemplateAnalytics(templateId, options = {}) {
    return this.templateManager.getAnalytics(templateId, options);
  }

  /**
   * Get template categories
   * @returns {Array} List of categories with counts
   */
  getTemplateCategories() {
    return this.templateManager.getCategories();
  }

  /**
   * Backup templates
   * @param {string} backupPath - Path to backup file
   * @returns {Object} Backup info
   */
  backupTemplates(backupPath) {
    return this.templateManager.backupTemplates(backupPath);
  }

  /**
   * Restore templates
   * @param {string} backupPath - Path to backup file
   * @returns {Object} Restore info
   */
  restoreTemplates(backupPath) {
    return this.templateManager.restoreTemplates(backupPath);
  }

  /**
   * Optimize workflow
   * @param {Object} workflow - Workflow to optimize
   * @param {Object} options - Optimization options
   * @returns {Object} Optimized workflow with suggestions
   */
  optimizeWorkflow(workflow, options = {}) {
    return this.optimizer.optimize(workflow, options);
  }

  /**
   * Auto-layout workflow
   * @param {Object} workflow - Workflow to layout
   * @returns {Object} Workflow with updated positions
   */
  autoLayoutWorkflow(workflow) {
    return this.optimizer.autoLayoutNodes(workflow);
  }

  /**
   * Get workflow improvement suggestions
   * @param {Object} workflow - Workflow to analyze
   * @returns {Array} List of suggestions
   */
  getWorkflowSuggestions(workflow) {
    return this.optimizer.suggestImprovements(workflow);
  }

  /**
   * Shutdown service
   */
  async shutdown() {
    // Close WebSocket
    if (this.websocket) {
      this.websocket.close();
    }
    
    // Clear queue
    this.queue.clear();
    
    // Close databases
    this.history.close();
    this.templateManager.close();
    
    // Clear caches
    this.executor.clearCache();
    
    console.log('Workflow service shut down');
  }
}

module.exports = WorkflowService;

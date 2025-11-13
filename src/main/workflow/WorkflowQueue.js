/**
 * WorkflowQueue - Manages workflow execution queue with prioritization
 * ComfyUI-compatible prompt queue manager with concurrent execution support
 */

const { v4: uuidv4 } = require('uuid');
const EventEmitter = require('events');

class WorkflowQueue extends EventEmitter {
  constructor(options = {}) {
    super();
    this.queue = [];
    this.history = [];
    this.currentExecutions = new Map(); // promptId -> execution item
    this.isProcessing = false;
    
    // Configuration
    this.maxConcurrentExecutions = options.maxConcurrentExecutions || 1;
    this.enablePriorityScheduling = options.enablePriorityScheduling !== false;
    this.maxQueueSize = options.maxQueueSize || 100;
    this.maxHistorySize = options.maxHistorySize || 100;
    
    // Statistics
    this.stats = {
      totalQueued: 0,
      totalCompleted: 0,
      totalFailed: 0,
      totalCancelled: 0,
      averageExecutionTime: 0,
    };
  }

  /**
   * Add workflow to queue
   * @param {Object} workflow - ComfyUI-format workflow JSON
   * @param {Object} options - Execution options
   * @returns {Object} Queue item with prompt_id
   */
  enqueue(workflow, options = {}) {
    // Check queue size limit
    if (this.queue.length >= this.maxQueueSize) {
      throw new Error(`Queue is full (max: ${this.maxQueueSize})`);
    }

    const promptId = uuidv4();
    const queueItem = {
      prompt_id: promptId,
      workflow,
      options: {
        priority: options.priority || 0,
        client_id: options.client_id || null,
        extra_data: options.extra_data || {},
        estimatedDuration: options.estimatedDuration || null,
        resourceRequirements: options.resourceRequirements || {},
      },
      status: 'queued',
      queuedAt: Date.now(),
      startedAt: null,
      completedAt: null,
      progress: 0,
      currentNode: null,
      results: null,
      error: null,
    };

    // Insert based on priority (higher priority first) if enabled
    if (this.enablePriorityScheduling) {
      const insertIndex = this.queue.findIndex(
        item => item.options.priority < queueItem.options.priority
      );
      
      if (insertIndex === -1) {
        this.queue.push(queueItem);
      } else {
        this.queue.splice(insertIndex, 0, queueItem);
      }
    } else {
      // FIFO if priority scheduling disabled
      this.queue.push(queueItem);
    }

    this.stats.totalQueued++;

    this.emit('queue-updated', {
      type: 'added',
      prompt_id: promptId,
      queue_length: this.queue.length,
      position: this.getQueuePosition(promptId),
    });

    // Start processing if slots available
    this.processNext();

    return {
      prompt_id: promptId,
      number: this.queue.length,
      position: this.getQueuePosition(promptId),
    };
  }

  /**
   * Get next item from queue
   * @returns {Object|null} Next queue item
   */
  dequeue() {
    if (this.queue.length === 0) {
      return null;
    }
    return this.queue.shift();
  }

  /**
   * Process next item in queue (supports concurrent execution)
   */
  async processNext() {
    // Check if we can start more executions
    if (this.currentExecutions.size >= this.maxConcurrentExecutions) {
      return;
    }

    if (this.queue.length === 0) {
      return;
    }

    const item = this.dequeue();
    
    if (!item) {
      return;
    }

    // Add to current executions
    this.currentExecutions.set(item.prompt_id, item);
    item.status = 'running';
    item.startedAt = Date.now();

    this.emit('execution-started', {
      prompt_id: item.prompt_id,
      workflow: item.workflow,
      concurrent_count: this.currentExecutions.size,
    });

    try {
      // Execution will be handled by WorkflowExecutor
      // This is just the queue management
      this.emit('ready-for-execution', item);
    } catch (error) {
      item.status = 'failed';
      item.error = error.message;
      item.completedAt = Date.now();
      
      this.emit('execution-error', {
        prompt_id: item.prompt_id,
        error: error.message,
      });
      
      // Remove from current executions
      this.currentExecutions.delete(item.prompt_id);
    }

    // Try to start more executions if slots available
    if (this.queue.length > 0 && this.currentExecutions.size < this.maxConcurrentExecutions) {
      setImmediate(() => this.processNext());
    }
  }

  /**
   * Mark execution as complete
   * @param {string} promptId - Prompt ID (optional, uses current if not provided)
   * @param {Object} results - Execution results
   */
  completeExecution(results, promptId = null) {
    const execution = promptId 
      ? this.currentExecutions.get(promptId)
      : Array.from(this.currentExecutions.values())[0];

    if (!execution) {
      return;
    }

    execution.status = 'completed';
    execution.completedAt = Date.now();
    execution.results = results;
    execution.progress = 100;

    // Calculate execution time
    const executionTime = execution.completedAt - execution.startedAt;
    
    // Update statistics
    this.stats.totalCompleted++;
    this.stats.averageExecutionTime = 
      (this.stats.averageExecutionTime * (this.stats.totalCompleted - 1) + executionTime) / 
      this.stats.totalCompleted;

    // Add to history
    this.history.unshift(execution);
    
    // Keep only last N items in history
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(0, this.maxHistorySize);
    }

    this.emit('execution-completed', {
      prompt_id: execution.prompt_id,
      results,
      execution_time: executionTime,
      concurrent_count: this.currentExecutions.size - 1,
    });

    // Remove from current executions
    this.currentExecutions.delete(execution.prompt_id);

    // Process next item if available
    if (this.queue.length > 0) {
      setImmediate(() => this.processNext());
    }
  }

  /**
   * Mark execution as failed
   * @param {Error} error - Error object
   * @param {string} promptId - Prompt ID (optional, uses current if not provided)
   */
  failExecution(error, promptId = null) {
    const execution = promptId 
      ? this.currentExecutions.get(promptId)
      : Array.from(this.currentExecutions.values())[0];

    if (!execution) {
      return;
    }

    execution.status = 'failed';
    execution.completedAt = Date.now();
    execution.error = error.message;

    // Update statistics
    this.stats.totalFailed++;

    // Add to history
    this.history.unshift(execution);
    
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(0, this.maxHistorySize);
    }

    this.emit('execution-failed', {
      prompt_id: execution.prompt_id,
      error: error.message,
      concurrent_count: this.currentExecutions.size - 1,
    });

    // Remove from current executions
    this.currentExecutions.delete(execution.prompt_id);

    // Process next item
    if (this.queue.length > 0) {
      setImmediate(() => this.processNext());
    }
  }

  /**
   * Update execution progress
   * @param {number} progress - Progress percentage (0-100)
   * @param {string} currentNode - Current node being executed
   * @param {string} promptId - Prompt ID (optional)
   */
  updateProgress(progress, currentNode, promptId = null) {
    const execution = promptId 
      ? this.currentExecutions.get(promptId)
      : Array.from(this.currentExecutions.values())[0];

    if (!execution) {
      return;
    }

    execution.progress = progress;
    execution.currentNode = currentNode;

    this.emit('execution-progress', {
      prompt_id: execution.prompt_id,
      progress,
      currentNode,
    });
  }

  /**
   * Cancel a queued or running execution
   * @param {string} promptId - Prompt ID to cancel
   * @returns {boolean} True if cancelled
   */
  cancel(promptId) {
    // Check if it's currently executing
    if (this.currentExecutions.has(promptId)) {
      this.emit('execution-cancelled', { prompt_id: promptId });
      this.failExecution(new Error('Execution cancelled by user'), promptId);
      this.stats.totalCancelled++;
      return true;
    }

    // Check if it's in the queue
    const index = this.queue.findIndex(item => item.prompt_id === promptId);
    if (index !== -1) {
      const item = this.queue.splice(index, 1)[0];
      item.status = 'cancelled';
      item.completedAt = Date.now();
      this.history.unshift(item);
      this.stats.totalCancelled++;
      
      this.emit('queue-updated', {
        type: 'cancelled',
        prompt_id: promptId,
        queue_length: this.queue.length,
      });
      
      return true;
    }

    return false;
  }

  /**
   * Clear all queued items
   */
  clear() {
    const count = this.queue.length;
    this.queue = [];
    
    this.emit('queue-cleared', { count });
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getStatus() {
    const currentExecutions = Array.from(this.currentExecutions.values()).map(exec => ({
      prompt_id: exec.prompt_id,
      progress: exec.progress,
      currentNode: exec.currentNode,
      startedAt: exec.startedAt,
    }));

    return {
      queue_running: this.currentExecutions.size > 0,
      queue_pending: this.queue.length,
      current_executions: currentExecutions,
      concurrent_count: this.currentExecutions.size,
      max_concurrent: this.maxConcurrentExecutions,
      priority_scheduling: this.enablePriorityScheduling,
    };
  }

  /**
   * Get queue position for a prompt
   * @param {string} promptId - Prompt ID
   * @returns {number} Position in queue (0-based, -1 if not found)
   */
  getQueuePosition(promptId) {
    return this.queue.findIndex(item => item.prompt_id === promptId);
  }

  /**
   * Get estimated wait time for a prompt
   * @param {string} promptId - Prompt ID
   * @returns {number} Estimated wait time in ms
   */
  getEstimatedWaitTime(promptId) {
    const position = this.getQueuePosition(promptId);
    if (position === -1) {
      return 0;
    }

    // Use average execution time if available
    const avgTime = this.stats.averageExecutionTime || 60000; // Default 1 minute
    
    // Account for concurrent executions
    const slotsAvailable = this.maxConcurrentExecutions - this.currentExecutions.size;
    const effectivePosition = Math.max(0, position - slotsAvailable);
    
    return Math.ceil(effectivePosition / this.maxConcurrentExecutions) * avgTime;
  }

  /**
   * Set maximum concurrent executions
   * @param {number} max - Maximum concurrent executions
   */
  setMaxConcurrentExecutions(max) {
    if (max < 1) {
      throw new Error('Max concurrent executions must be at least 1');
    }
    
    this.maxConcurrentExecutions = max;
    
    // Try to start more executions if limit increased
    if (this.queue.length > 0 && this.currentExecutions.size < max) {
      this.processNext();
    }
  }

  /**
   * Enable or disable priority scheduling
   * @param {boolean} enabled - Enable priority scheduling
   */
  setPriorityScheduling(enabled) {
    this.enablePriorityScheduling = enabled;
    
    // Re-sort queue if enabling priority scheduling
    if (enabled && this.queue.length > 0) {
      this.queue.sort((a, b) => b.options.priority - a.options.priority);
    }
  }

  /**
   * Change priority of queued item
   * @param {string} promptId - Prompt ID
   * @param {number} newPriority - New priority value
   * @returns {boolean} True if priority changed
   */
  changePriority(promptId, newPriority) {
    const index = this.queue.findIndex(item => item.prompt_id === promptId);
    if (index === -1) {
      return false;
    }

    const item = this.queue[index];
    item.options.priority = newPriority;

    // Re-sort queue if priority scheduling enabled
    if (this.enablePriorityScheduling) {
      this.queue.sort((a, b) => b.options.priority - a.options.priority);
    }

    this.emit('queue-updated', {
      type: 'priority-changed',
      prompt_id: promptId,
      new_priority: newPriority,
      new_position: this.getQueuePosition(promptId),
    });

    return true;
  }

  /**
   * Get queue statistics
   * @returns {Object} Queue statistics
   */
  getStatistics() {
    return {
      ...this.stats,
      current_queue_length: this.queue.length,
      current_executions: this.currentExecutions.size,
      history_length: this.history.length,
      success_rate: this.stats.totalCompleted > 0 
        ? (this.stats.totalCompleted / (this.stats.totalCompleted + this.stats.totalFailed)) * 100
        : 0,
    };
  }

  /**
   * Pause queue processing
   */
  pause() {
    this.isProcessing = false;
    this.emit('queue-paused');
  }

  /**
   * Resume queue processing
   */
  resume() {
    this.isProcessing = true;
    this.emit('queue-resumed');
    this.processNext();
  }

  /**
   * Get execution history
   * @param {number} limit - Maximum number of items to return
   * @returns {Array} History items
   */
  getHistory(limit = 50) {
    return this.history.slice(0, limit);
  }

  /**
   * Get specific execution from history
   * @param {string} promptId - Prompt ID
   * @returns {Object|null} History item
   */
  getHistoryItem(promptId) {
    return this.history.find(item => item.prompt_id === promptId) || null;
  }
}

module.exports = WorkflowQueue;

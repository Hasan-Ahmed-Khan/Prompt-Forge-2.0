/**
 * QueueManager - Comprehensive workflow execution queue management
 * Implements enqueue/dequeue operations, priority-based ordering, status tracking, and persistence
 * Requirements: 17.1, 17.2, 17.4
 */

const { v4: uuidv4 } = require('uuid');
const EventEmitter = require('events');
const fs = require('fs').promises;
const path = require('path');

class QueueManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Queue storage
    this.queue = []; // Pending items
    this.currentExecutions = new Map(); // promptId -> execution item
    this.history = []; // Completed/failed items
    
    // Configuration
    this.maxConcurrentExecutions = options.maxConcurrentExecutions || 1;
    this.maxQueueSize = options.maxQueueSize || 100;
    this.maxHistorySize = options.maxHistorySize || 1000;
    this.enablePriorityScheduling = options.enablePriorityScheduling !== false;
    this.persistencePath = options.persistencePath || null;
    this.autoPersist = options.autoPersist !== false;
    
    // State
    this.isPaused = false;
    this.isProcessing = false;
    
    // Statistics
    this.stats = {
      totalQueued: 0,
      totalCompleted: 0,
      totalFailed: 0,
      totalCancelled: 0,
      averageExecutionTime: 0,
      totalExecutionTime: 0,
    };
    
    // Load persisted queue if available
    if (this.persistencePath && this.autoPersist) {
      this.loadQueue().catch(err => {
        console.warn('Failed to load persisted queue:', err.message);
      });
    }
  }

  /**
   * Enqueue a workflow for execution
   * Requirements: 17.1
   * @param {Object} workflow - ComfyUI workflow JSON
   * @param {Object} options - Execution options
   * @returns {Object} Queue item info
   */
  enqueue(workflow, options = {}) {
    // Check queue size limit
    if (this.queue.length >= this.maxQueueSize) {
      throw new Error(`Queue is full (max: ${this.maxQueueSize})`);
    }

    // Validate workflow
    if (!workflow || typeof workflow !== 'object') {
      throw new Error('Invalid workflow: must be an object');
    }

    const promptId = options.promptId || uuidv4();
    const queueItem = {
      prompt_id: promptId,
      workflow,
      options: {
        priority: options.priority || 0,
        client_id: options.client_id || null,
        extra_data: options.extra_data || {},
        metadata: options.metadata || {},
        estimatedDuration: options.estimatedDuration || null,
        resourceRequirements: options.resourceRequirements || {},
        retryOnFailure: options.retryOnFailure || false,
        maxRetries: options.maxRetries || 0,
      },
      status: 'queued',
      queuedAt: Date.now(),
      startedAt: null,
      completedAt: null,
      progress: 0,
      currentNode: null,
      results: null,
      error: null,
      retryCount: 0,
    };

    // Insert based on priority if enabled
    if (this.enablePriorityScheduling) {
      this._insertByPriority(queueItem);
    } else {
      // FIFO
      this.queue.push(queueItem);
    }

    this.stats.totalQueued++;

    this.emit('queue-updated', {
      type: 'added',
      prompt_id: promptId,
      queue_length: this.queue.length,
      position: this.getQueuePosition(promptId),
    });

    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }

    // Start processing if not paused and slots available
    if (!this.isPaused) {
      this.processNext();
    }

    return {
      prompt_id: promptId,
      number: this.stats.totalQueued,
      position: this.getQueuePosition(promptId),
      queue_length: this.queue.length,
    };
  }

  /**
   * Dequeue next item from queue
   * Requirements: 17.1
   * @returns {Object|null} Next queue item or null if empty
   */
  dequeue() {
    if (this.queue.length === 0) {
      return null;
    }
    
    const item = this.queue.shift();
    
    this.emit('queue-updated', {
      type: 'dequeued',
      prompt_id: item.prompt_id,
      queue_length: this.queue.length,
    });
    
    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }
    
    return item;
  }

  /**
   * Get queue status
   * Requirements: 17.2
   * @returns {Object} Queue status information
   */
  getStatus() {
    const currentExecutions = Array.from(this.currentExecutions.values()).map(exec => ({
      prompt_id: exec.prompt_id,
      status: exec.status,
      progress: exec.progress,
      currentNode: exec.currentNode,
      startedAt: exec.startedAt,
      elapsedTime: exec.startedAt ? Date.now() - exec.startedAt : 0,
    }));

    const queueItems = this.queue.map((item, index) => ({
      prompt_id: item.prompt_id,
      priority: item.options.priority,
      position: index,
      queuedAt: item.queuedAt,
      waitTime: Date.now() - item.queuedAt,
      estimatedWaitTime: this.getEstimatedWaitTime(item.prompt_id),
    }));

    return {
      queue_running: this.currentExecutions.size > 0,
      queue_pending: this.queue.length,
      is_paused: this.isPaused,
      current_executions: currentExecutions,
      queued_items: queueItems,
      concurrent_count: this.currentExecutions.size,
      max_concurrent: this.maxConcurrentExecutions,
      priority_scheduling: this.enablePriorityScheduling,
      statistics: this.getStatistics(),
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
   * @returns {number} Estimated wait time in milliseconds
   */
  getEstimatedWaitTime(promptId) {
    const position = this.getQueuePosition(promptId);
    if (position === -1) {
      return 0;
    }

    // Use average execution time if available, otherwise default to 60 seconds
    const avgTime = this.stats.averageExecutionTime || 60000;
    
    // Account for concurrent executions
    const slotsAvailable = Math.max(0, this.maxConcurrentExecutions - this.currentExecutions.size);
    const effectivePosition = Math.max(0, position - slotsAvailable);
    
    // Calculate batches needed
    const batchesNeeded = Math.ceil(effectivePosition / this.maxConcurrentExecutions);
    
    return batchesNeeded * avgTime;
  }

  /**
   * Get queue statistics
   * Requirements: 17.2
   * @returns {Object} Queue statistics
   */
  getStatistics() {
    const totalProcessed = this.stats.totalCompleted + this.stats.totalFailed;
    const successRate = totalProcessed > 0 
      ? (this.stats.totalCompleted / totalProcessed) * 100 
      : 0;

    return {
      totalQueued: this.stats.totalQueued,
      totalCompleted: this.stats.totalCompleted,
      totalFailed: this.stats.totalFailed,
      totalCancelled: this.stats.totalCancelled,
      totalProcessed,
      successRate,
      averageExecutionTime: this.stats.averageExecutionTime,
      totalExecutionTime: this.stats.totalExecutionTime,
      currentQueueLength: this.queue.length,
      currentExecutions: this.currentExecutions.size,
      historyLength: this.history.length,
    };
  }

  /**
   * Persist queue to disk
   * Requirements: 17.4
   * @private
   */
  async _persistQueue() {
    if (!this.persistencePath) {
      return;
    }

    try {
      const data = {
        queue: this.queue,
        stats: this.stats,
        timestamp: Date.now(),
        version: '1.0',
      };

      const dir = path.dirname(this.persistencePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(this.persistencePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      console.error('Failed to persist queue:', error);
      throw error;
    }
  }

  /**
   * Load queue from disk
   * Requirements: 17.4
   * @returns {Promise<void>}
   */
  async loadQueue() {
    if (!this.persistencePath) {
      return;
    }

    try {
      const fileContent = await fs.readFile(this.persistencePath, 'utf8');
      const data = JSON.parse(fileContent);

      if (data.queue && Array.isArray(data.queue)) {
        this.queue = data.queue;
        
        // Update queued items status
        this.queue.forEach(item => {
          if (item.status === 'running') {
            // Reset running items to queued
            item.status = 'queued';
            item.startedAt = null;
          }
        });
      }

      if (data.stats) {
        this.stats = { ...this.stats, ...data.stats };
      }

      this.emit('queue-loaded', {
        queue_length: this.queue.length,
        stats: this.stats,
      });
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error('Failed to load queue:', error);
      }
      // File doesn't exist or is invalid, start with empty queue
    }
  }

  /**
   * Save queue to disk manually
   * Requirements: 17.4
   * @returns {Promise<void>}
   */
  async saveQueue() {
    return this._persistQueue();
  }

  /**
   * Insert item into queue by priority
   * @private
   * @param {Object} queueItem - Queue item to insert
   */
  _insertByPriority(queueItem) {
    // Find insertion point (higher priority first)
    const insertIndex = this.queue.findIndex(
      item => item.options.priority < queueItem.options.priority
    );
    
    if (insertIndex === -1) {
      // Lower priority than all items or empty queue
      this.queue.push(queueItem);
    } else {
      // Insert at found position
      this.queue.splice(insertIndex, 0, queueItem);
    }
  }

  /**
   * Get queue item by prompt ID
   * @param {string} promptId - Prompt ID
   * @returns {Object|null} Queue item or null if not found
   */
  getQueueItem(promptId) {
    // Check queue
    const queueItem = this.queue.find(item => item.prompt_id === promptId);
    if (queueItem) {
      return { ...queueItem, location: 'queue' };
    }

    // Check current executions
    const executingItem = this.currentExecutions.get(promptId);
    if (executingItem) {
      return { ...executingItem, location: 'executing' };
    }

    // Check history
    const historyItem = this.history.find(item => item.prompt_id === promptId);
    if (historyItem) {
      return { ...historyItem, location: 'history' };
    }

    return null;
  }

  /**
   * Get all queue items
   * @returns {Array} Array of queue items
   */
  getQueue() {
    return this.queue.map((item, index) => ({
      ...item,
      position: index,
      estimatedWaitTime: this.getEstimatedWaitTime(item.prompt_id),
    }));
  }

  /**
   * Get current executions
   * @returns {Array} Array of currently executing items
   */
  getCurrentExecutions() {
    return Array.from(this.currentExecutions.values());
  }

  /**
   * Get execution history
   * @param {number} limit - Maximum number of items to return
   * @param {Object} filter - Filter options
   * @returns {Array} History items
   */
  getHistory(limit = 50, filter = {}) {
    let filtered = this.history;

    // Apply filters
    if (filter.status) {
      filtered = filtered.filter(item => item.status === filter.status);
    }

    if (filter.startDate) {
      filtered = filtered.filter(item => item.queuedAt >= filter.startDate);
    }

    if (filter.endDate) {
      filtered = filtered.filter(item => item.queuedAt <= filter.endDate);
    }

    return filtered.slice(0, limit);
  }

  /**
   * Clear execution history
   * @param {Object} options - Clear options
   */
  clearHistory(options = {}) {
    const beforeLength = this.history.length;

    if (options.olderThan) {
      // Clear items older than specified timestamp
      this.history = this.history.filter(item => item.queuedAt > options.olderThan);
    } else if (options.status) {
      // Clear items with specific status
      this.history = this.history.filter(item => item.status !== options.status);
    } else {
      // Clear all history
      this.history = [];
    }

    const clearedCount = beforeLength - this.history.length;

    this.emit('history-cleared', {
      cleared_count: clearedCount,
      remaining_count: this.history.length,
    });

    return clearedCount;
  }

  /**
   * Process next item in queue (supports concurrent execution)
   * Requirements: 17.5
   * @returns {Promise<void>}
   */
  async processNext() {
    // Don't process if paused
    if (this.isPaused) {
      return;
    }

    // Check if we can start more executions
    if (this.currentExecutions.size >= this.maxConcurrentExecutions) {
      return;
    }

    // Check if queue is empty
    if (this.queue.length === 0) {
      return;
    }

    // Prevent concurrent processing
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      // Start as many executions as we have slots for
      while (
        this.queue.length > 0 && 
        this.currentExecutions.size < this.maxConcurrentExecutions &&
        !this.isPaused
      ) {
        const item = this.dequeue();
        
        if (!item) {
          break;
        }

        // Add to current executions
        this.currentExecutions.set(item.prompt_id, item);
        item.status = 'running';
        item.startedAt = Date.now();

        this.emit('execution-started', {
          prompt_id: item.prompt_id,
          workflow: item.workflow,
          concurrent_count: this.currentExecutions.size,
          queue_remaining: this.queue.length,
        });

        // Emit ready-for-execution event
        // The actual execution will be handled by WorkflowExecutor
        this.emit('ready-for-execution', item);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Update execution progress
   * Requirements: 17.5
   * @param {string} promptId - Prompt ID
   * @param {number} progress - Progress percentage (0-100)
   * @param {string} currentNode - Current node being executed
   */
  updateProgress(promptId, progress, currentNode = null) {
    const execution = this.currentExecutions.get(promptId);

    if (!execution) {
      return;
    }

    execution.progress = Math.min(100, Math.max(0, progress));
    if (currentNode) {
      execution.currentNode = currentNode;
    }

    this.emit('execution-progress', {
      prompt_id: promptId,
      progress: execution.progress,
      currentNode: execution.currentNode,
      elapsedTime: Date.now() - execution.startedAt,
    });
  }

  /**
   * Mark execution as complete
   * Requirements: 17.5
   * @param {string} promptId - Prompt ID
   * @param {Object} results - Execution results
   */
  completeExecution(promptId, results) {
    const execution = this.currentExecutions.get(promptId);

    if (!execution) {
      console.warn(`Execution ${promptId} not found in current executions`);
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
    this.stats.totalExecutionTime += executionTime;
    this.stats.averageExecutionTime = 
      this.stats.totalExecutionTime / this.stats.totalCompleted;

    // Add to history
    this._addToHistory(execution);

    this.emit('execution-completed', {
      prompt_id: promptId,
      results,
      execution_time: executionTime,
      concurrent_count: this.currentExecutions.size - 1,
      queue_remaining: this.queue.length,
    });

    // Remove from current executions
    this.currentExecutions.delete(promptId);

    // Process next item if available
    if (this.queue.length > 0 && !this.isPaused) {
      setImmediate(() => this.processNext());
    }
  }

  /**
   * Mark execution as failed
   * Requirements: 17.5
   * @param {string} promptId - Prompt ID
   * @param {Error|string} error - Error object or message
   * @param {boolean} shouldRetry - Whether to retry the execution
   */
  failExecution(promptId, error, shouldRetry = false) {
    const execution = this.currentExecutions.get(promptId);

    if (!execution) {
      console.warn(`Execution ${promptId} not found in current executions`);
      return;
    }

    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : null;

    execution.error = errorMessage;
    execution.errorStack = errorStack;
    execution.retryCount = (execution.retryCount || 0) + 1;

    // Check if we should retry
    const canRetry = 
      shouldRetry && 
      execution.options.retryOnFailure && 
      execution.retryCount < execution.options.maxRetries;

    if (canRetry) {
      // Re-queue for retry
      execution.status = 'queued';
      execution.startedAt = null;
      execution.progress = 0;
      execution.currentNode = null;

      // Add back to queue with same priority
      if (this.enablePriorityScheduling) {
        this._insertByPriority(execution);
      } else {
        this.queue.unshift(execution); // Add to front for immediate retry
      }

      this.emit('execution-retry', {
        prompt_id: promptId,
        error: errorMessage,
        retry_count: execution.retryCount,
        max_retries: execution.options.maxRetries,
      });

      // Remove from current executions
      this.currentExecutions.delete(promptId);

      // Process next (which might be this retry)
      if (!this.isPaused) {
        setImmediate(() => this.processNext());
      }
    } else {
      // Mark as failed
      execution.status = 'failed';
      execution.completedAt = Date.now();

      // Update statistics
      this.stats.totalFailed++;

      // Add to history
      this._addToHistory(execution);

      this.emit('execution-failed', {
        prompt_id: promptId,
        error: errorMessage,
        retry_count: execution.retryCount,
        concurrent_count: this.currentExecutions.size - 1,
        queue_remaining: this.queue.length,
      });

      // Remove from current executions
      this.currentExecutions.delete(promptId);

      // Process next item
      if (this.queue.length > 0 && !this.isPaused) {
        setImmediate(() => this.processNext());
      }
    }
  }

  /**
   * Add execution to history
   * @private
   * @param {Object} execution - Execution item
   */
  _addToHistory(execution) {
    // Add to beginning of history
    this.history.unshift(execution);
    
    // Keep only last N items in history
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(0, this.maxHistorySize);
    }

    // Persist if enabled
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue after history update:', err.message);
      });
    }
  }

  /**
   * Set maximum concurrent executions
   * @param {number} max - Maximum concurrent executions
   */
  setMaxConcurrentExecutions(max) {
    if (max < 1) {
      throw new Error('Max concurrent executions must be at least 1');
    }
    
    const oldMax = this.maxConcurrentExecutions;
    this.maxConcurrentExecutions = max;
    
    this.emit('config-updated', {
      setting: 'maxConcurrentExecutions',
      old_value: oldMax,
      new_value: max,
    });
    
    // Try to start more executions if limit increased
    if (max > oldMax && this.queue.length > 0 && !this.isPaused) {
      this.processNext();
    }
  }

  /**
   * Reorder queue item to new position
   * Requirements: 17.3
   * @param {string} promptId - Prompt ID to reorder
   * @param {number} newPosition - New position (0-based index)
   * @returns {boolean} True if reordered successfully
   */
  reorder(promptId, newPosition) {
    const currentIndex = this.queue.findIndex(item => item.prompt_id === promptId);
    
    if (currentIndex === -1) {
      return false;
    }

    // Validate new position
    if (newPosition < 0 || newPosition >= this.queue.length) {
      throw new Error(`Invalid position: ${newPosition}. Must be between 0 and ${this.queue.length - 1}`);
    }

    // Remove from current position
    const [item] = this.queue.splice(currentIndex, 1);
    
    // Insert at new position
    this.queue.splice(newPosition, 0, item);

    this.emit('queue-updated', {
      type: 'reordered',
      prompt_id: promptId,
      old_position: currentIndex,
      new_position: newPosition,
      queue_length: this.queue.length,
    });

    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }

    return true;
  }

  /**
   * Change priority of a queued item
   * Requirements: 17.3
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
    const oldPriority = item.options.priority;
    item.options.priority = newPriority;

    // Re-sort queue if priority scheduling enabled
    if (this.enablePriorityScheduling) {
      // Remove and re-insert
      this.queue.splice(index, 1);
      this._insertByPriority(item);
    }

    this.emit('queue-updated', {
      type: 'priority-changed',
      prompt_id: promptId,
      old_priority: oldPriority,
      new_priority: newPriority,
      new_position: this.getQueuePosition(promptId),
    });

    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }

    return true;
  }

  /**
   * Cancel a queued or running execution
   * Requirements: 17.3
   * @param {string} promptId - Prompt ID to cancel
   * @returns {boolean} True if cancelled
   */
  cancel(promptId) {
    // Check if it's currently executing
    if (this.currentExecutions.has(promptId)) {
      const execution = this.currentExecutions.get(promptId);
      execution.status = 'cancelled';
      execution.completedAt = Date.now();
      execution.error = 'Execution cancelled by user';

      // Add to history
      this._addToHistory(execution);

      // Update statistics
      this.stats.totalCancelled++;

      this.emit('execution-cancelled', {
        prompt_id: promptId,
        was_running: true,
        concurrent_count: this.currentExecutions.size - 1,
      });

      // Remove from current executions
      this.currentExecutions.delete(promptId);

      // Process next item
      if (this.queue.length > 0 && !this.isPaused) {
        setImmediate(() => this.processNext());
      }

      return true;
    }

    // Check if it's in the queue
    const index = this.queue.findIndex(item => item.prompt_id === promptId);
    if (index !== -1) {
      const item = this.queue.splice(index, 1)[0];
      item.status = 'cancelled';
      item.completedAt = Date.now();
      item.error = 'Cancelled before execution';

      // Add to history
      this._addToHistory(item);

      // Update statistics
      this.stats.totalCancelled++;
      
      this.emit('queue-updated', {
        type: 'cancelled',
        prompt_id: promptId,
        was_running: false,
        queue_length: this.queue.length,
      });

      // Persist queue
      if (this.autoPersist) {
        this._persistQueue().catch(err => {
          console.warn('Failed to persist queue:', err.message);
        });
      }
      
      return true;
    }

    return false;
  }

  /**
   * Cancel all queued items (not currently executing)
   * Requirements: 17.3
   * @returns {number} Number of items cancelled
   */
  cancelAll() {
    const cancelledItems = [...this.queue];
    const count = cancelledItems.length;

    // Mark all as cancelled and add to history
    cancelledItems.forEach(item => {
      item.status = 'cancelled';
      item.completedAt = Date.now();
      item.error = 'Cancelled before execution';
      this._addToHistory(item);
    });

    // Clear queue
    this.queue = [];

    // Update statistics
    this.stats.totalCancelled += count;

    this.emit('queue-cleared', {
      type: 'cancelled',
      count,
    });

    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }

    return count;
  }

  /**
   * Pause queue processing
   * Requirements: 17.3
   */
  pause() {
    if (this.isPaused) {
      return;
    }

    this.isPaused = true;
    
    this.emit('queue-paused', {
      queue_length: this.queue.length,
      current_executions: this.currentExecutions.size,
    });
  }

  /**
   * Resume queue processing
   * Requirements: 17.3
   */
  resume() {
    if (!this.isPaused) {
      return;
    }

    this.isPaused = false;
    
    this.emit('queue-resumed', {
      queue_length: this.queue.length,
      current_executions: this.currentExecutions.size,
    });

    // Start processing if items in queue
    if (this.queue.length > 0) {
      this.processNext();
    }
  }

  /**
   * Clear all queued items (not currently executing)
   * Requirements: 17.3
   * @returns {number} Number of items cleared
   */
  clear() {
    const count = this.queue.length;
    this.queue = [];
    
    this.emit('queue-cleared', {
      type: 'cleared',
      count,
    });

    // Persist queue
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue:', err.message);
      });
    }

    return count;
  }

  /**
   * Enable or disable priority scheduling
   * @param {boolean} enabled - Enable priority scheduling
   */
  setPriorityScheduling(enabled) {
    const oldValue = this.enablePriorityScheduling;
    this.enablePriorityScheduling = enabled;
    
    // Re-sort queue if enabling priority scheduling
    if (enabled && !oldValue && this.queue.length > 0) {
      this.queue.sort((a, b) => b.options.priority - a.options.priority);
      
      this.emit('queue-updated', {
        type: 'resorted',
        reason: 'priority-scheduling-enabled',
        queue_length: this.queue.length,
      });
    }

    this.emit('config-updated', {
      setting: 'priorityScheduling',
      old_value: oldValue,
      new_value: enabled,
    });
  }

  /**
   * Get detailed information about a specific execution
   * @param {string} promptId - Prompt ID
   * @returns {Object|null} Detailed execution info
   */
  getExecutionInfo(promptId) {
    const item = this.getQueueItem(promptId);
    
    if (!item) {
      return null;
    }

    const info = {
      ...item,
      estimatedWaitTime: item.location === 'queue' ? this.getEstimatedWaitTime(promptId) : 0,
      elapsedTime: item.startedAt ? Date.now() - item.startedAt : 0,
      waitTime: item.queuedAt ? Date.now() - item.queuedAt : 0,
    };

    return info;
  }

  /**
   * Interrupt a currently running execution
   * This emits an interrupt event that should be handled by the executor
   * @param {string} promptId - Prompt ID to interrupt
   * @returns {boolean} True if interrupt signal sent
   */
  interrupt(promptId) {
    const execution = this.currentExecutions.get(promptId);
    
    if (!execution) {
      return false;
    }

    this.emit('execution-interrupt', {
      prompt_id: promptId,
    });

    return true;
  }

  /**
   * Interrupt all currently running executions
   * @returns {number} Number of executions interrupted
   */
  interruptAll() {
    const count = this.currentExecutions.size;
    
    for (const promptId of this.currentExecutions.keys()) {
      this.emit('execution-interrupt', {
        prompt_id: promptId,
      });
    }

    return count;
  }

  /**
   * Reset queue manager to initial state
   * Clears queue, history, and statistics
   */
  reset() {
    this.queue = [];
    this.currentExecutions.clear();
    this.history = [];
    this.isPaused = false;
    this.isProcessing = false;
    
    this.stats = {
      totalQueued: 0,
      totalCompleted: 0,
      totalFailed: 0,
      totalCancelled: 0,
      averageExecutionTime: 0,
      totalExecutionTime: 0,
    };

    this.emit('queue-reset');

    // Persist empty state
    if (this.autoPersist) {
      this._persistQueue().catch(err => {
        console.warn('Failed to persist queue after reset:', err.message);
      });
    }
  }

  /**
   * Get queue health status
   * @returns {Object} Health status information
   */
  getHealthStatus() {
    const totalProcessed = this.stats.totalCompleted + this.stats.totalFailed;
    const successRate = totalProcessed > 0 
      ? (this.stats.totalCompleted / totalProcessed) * 100 
      : 100;

    const avgWaitTime = this.queue.length > 0
      ? this.queue.reduce((sum, item) => sum + (Date.now() - item.queuedAt), 0) / this.queue.length
      : 0;

    return {
      healthy: successRate >= 80 && this.queue.length < this.maxQueueSize * 0.9,
      successRate,
      queueUtilization: (this.queue.length / this.maxQueueSize) * 100,
      concurrentUtilization: (this.currentExecutions.size / this.maxConcurrentExecutions) * 100,
      averageWaitTime: avgWaitTime,
      isPaused: this.isPaused,
      warnings: this._getHealthWarnings(successRate, avgWaitTime),
    };
  }

  /**
   * Get health warnings
   * @private
   * @param {number} successRate - Success rate percentage
   * @param {number} avgWaitTime - Average wait time in ms
   * @returns {Array} Array of warning messages
   */
  _getHealthWarnings(successRate, avgWaitTime) {
    const warnings = [];

    if (successRate < 80) {
      warnings.push(`Low success rate: ${successRate.toFixed(1)}%`);
    }

    if (this.queue.length >= this.maxQueueSize * 0.9) {
      warnings.push(`Queue nearly full: ${this.queue.length}/${this.maxQueueSize}`);
    }

    if (avgWaitTime > 300000) { // 5 minutes
      warnings.push(`High average wait time: ${(avgWaitTime / 1000).toFixed(0)}s`);
    }

    if (this.isPaused) {
      warnings.push('Queue processing is paused');
    }

    return warnings;
  }
}

module.exports = QueueManager;

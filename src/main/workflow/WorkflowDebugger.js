/**
 * WorkflowDebugger - Debugging capabilities for workflow execution
 * Provides breakpoints, step-by-step execution, and detailed inspection
 */

const EventEmitter = require('events');

class WorkflowDebugger extends EventEmitter {
  constructor() {
    super();
    this.breakpoints = new Set();
    this.isPaused = false;
    this.currentNode = null;
    this.stepMode = false; // Execute one node at a time
    this.nodeStates = new Map(); // Track state of each node
    this.executionStack = [];
    this.watchedVariables = new Map();
  }

  /**
   * Add a breakpoint at a specific node
   * @param {string} nodeId - Node ID to break at
   */
  addBreakpoint(nodeId) {
    this.breakpoints.add(nodeId);
    this.emit('breakpoint-added', { nodeId });
  }

  /**
   * Remove a breakpoint
   * @param {string} nodeId - Node ID
   */
  removeBreakpoint(nodeId) {
    this.breakpoints.delete(nodeId);
    this.emit('breakpoint-removed', { nodeId });
  }

  /**
   * Clear all breakpoints
   */
  clearBreakpoints() {
    this.breakpoints.clear();
    this.emit('breakpoints-cleared');
  }

  /**
   * Check if execution should pause at this node
   * @param {string} nodeId - Node ID
   * @returns {boolean} True if should pause
   */
  shouldPause(nodeId) {
    return this.breakpoints.has(nodeId) || this.stepMode;
  }

  /**
   * Pause execution
   */
  pause() {
    this.isPaused = true;
    this.emit('execution-paused', {
      nodeId: this.currentNode,
      stack: this.executionStack,
    });
  }

  /**
   * Resume execution
   */
  resume() {
    this.isPaused = false;
    this.stepMode = false;
    this.emit('execution-resumed');
  }

  /**
   * Step to next node
   */
  stepNext() {
    this.stepMode = true;
    this.isPaused = false;
    this.emit('step-next');
  }

  /**
   * Wait for resume or step
   * @returns {Promise<void>}
   */
  async waitForResume() {
    if (!this.isPaused) return;

    return new Promise((resolve) => {
      const resumeHandler = () => {
        this.removeListener('execution-resumed', resumeHandler);
        this.removeListener('step-next', resumeHandler);
        resolve();
      };

      this.once('execution-resumed', resumeHandler);
      this.once('step-next', resumeHandler);
    });
  }

  /**
   * Record node execution start
   * @param {string} nodeId - Node ID
   * @param {Object} inputs - Node inputs
   */
  onNodeStart(nodeId, inputs) {
    this.currentNode = nodeId;
    this.executionStack.push({
      nodeId,
      startTime: Date.now(),
      inputs: this.serializeForDebug(inputs),
    });

    this.nodeStates.set(nodeId, {
      status: 'executing',
      startTime: Date.now(),
      inputs: this.serializeForDebug(inputs),
    });

    this.emit('node-start', {
      nodeId,
      inputs: this.serializeForDebug(inputs),
    });
  }

  /**
   * Record node execution completion
   * @param {string} nodeId - Node ID
   * @param {*} outputs - Node outputs
   */
  onNodeComplete(nodeId, outputs) {
    const stackItem = this.executionStack[this.executionStack.length - 1];
    if (stackItem && stackItem.nodeId === nodeId) {
      stackItem.endTime = Date.now();
      stackItem.duration = stackItem.endTime - stackItem.startTime;
      stackItem.outputs = this.serializeForDebug(outputs);
    }

    const state = this.nodeStates.get(nodeId);
    if (state) {
      state.status = 'completed';
      state.endTime = Date.now();
      state.duration = state.endTime - state.startTime;
      state.outputs = this.serializeForDebug(outputs);
    }

    this.emit('node-complete', {
      nodeId,
      outputs: this.serializeForDebug(outputs),
      duration: state?.duration,
    });
  }

  /**
   * Record node execution error
   * @param {string} nodeId - Node ID
   * @param {Error} error - Error object
   */
  onNodeError(nodeId, error) {
    const state = this.nodeStates.get(nodeId);
    if (state) {
      state.status = 'error';
      state.error = {
        message: error.message,
        stack: error.stack,
      };
    }

    this.emit('node-error', {
      nodeId,
      error: {
        message: error.message,
        stack: error.stack,
      },
    });
  }

  /**
   * Get current execution state
   * @returns {Object} Execution state
   */
  getExecutionState() {
    return {
      isPaused: this.isPaused,
      currentNode: this.currentNode,
      stepMode: this.stepMode,
      breakpoints: Array.from(this.breakpoints),
      stack: this.executionStack,
      nodeStates: Object.fromEntries(this.nodeStates),
    };
  }

  /**
   * Get node state
   * @param {string} nodeId - Node ID
   * @returns {Object|null} Node state
   */
  getNodeState(nodeId) {
    return this.nodeStates.get(nodeId) || null;
  }

  /**
   * Watch a variable/output
   * @param {string} name - Variable name
   * @param {string} nodeId - Node ID
   * @param {number} outputIndex - Output index
   */
  watchVariable(name, nodeId, outputIndex) {
    this.watchedVariables.set(name, { nodeId, outputIndex });
    this.emit('variable-watched', { name, nodeId, outputIndex });
  }

  /**
   * Unwatch a variable
   * @param {string} name - Variable name
   */
  unwatchVariable(name) {
    this.watchedVariables.delete(name);
    this.emit('variable-unwatched', { name });
  }

  /**
   * Get watched variables with current values
   * @param {Object} results - Current execution results
   * @returns {Object} Watched variables with values
   */
  getWatchedVariables(results) {
    const watched = {};

    for (const [name, { nodeId, outputIndex }] of this.watchedVariables) {
      if (results[nodeId] && results[nodeId][outputIndex] !== undefined) {
        watched[name] = this.serializeForDebug(results[nodeId][outputIndex]);
      } else {
        watched[name] = { status: 'not_available' };
      }
    }

    return watched;
  }

  /**
   * Serialize data for debugging (handle circular references, large objects)
   * @param {*} data - Data to serialize
   * @returns {*} Serialized data
   */
  serializeForDebug(data) {
    const seen = new WeakSet();

    const serialize = (obj, depth = 0) => {
      if (depth > 5) return '[Max Depth Reached]';
      if (obj === null) return null;
      if (obj === undefined) return undefined;

      // Handle primitives
      if (typeof obj !== 'object') return obj;

      // Handle circular references
      if (seen.has(obj)) return '[Circular Reference]';
      seen.add(obj);

      // Handle arrays
      if (Array.isArray(obj)) {
        if (obj.length > 100) {
          return `[Array(${obj.length}) - truncated]`;
        }
        return obj.map(item => serialize(item, depth + 1));
      }

      // Handle buffers
      if (Buffer.isBuffer(obj)) {
        return `[Buffer(${obj.length} bytes)]`;
      }

      // Handle typed arrays
      if (ArrayBuffer.isView(obj)) {
        return `[${obj.constructor.name}(${obj.length})]`;
      }

      // Handle objects
      const serialized = {};
      const keys = Object.keys(obj);
      
      if (keys.length > 50) {
        return `[Object with ${keys.length} keys - truncated]`;
      }

      for (const key of keys) {
        try {
          serialized[key] = serialize(obj[key], depth + 1);
        } catch (e) {
          serialized[key] = '[Serialization Error]';
        }
      }

      return serialized;
    };

    return serialize(data);
  }

  /**
   * Reset debugger state
   */
  reset() {
    this.isPaused = false;
    this.currentNode = null;
    this.stepMode = false;
    this.nodeStates.clear();
    this.executionStack = [];
    this.emit('debugger-reset');
  }

  /**
   * Get execution statistics
   * @returns {Object} Statistics
   */
  getStatistics() {
    const stats = {
      totalNodes: this.nodeStates.size,
      completed: 0,
      executing: 0,
      error: 0,
      totalDuration: 0,
      avgDuration: 0,
      slowestNodes: [],
    };

    const durations = [];

    for (const [nodeId, state] of this.nodeStates) {
      if (state.status === 'completed') {
        stats.completed++;
        stats.totalDuration += state.duration;
        durations.push({ nodeId, duration: state.duration });
      } else if (state.status === 'executing') {
        stats.executing++;
      } else if (state.status === 'error') {
        stats.error++;
      }
    }

    if (stats.completed > 0) {
      stats.avgDuration = stats.totalDuration / stats.completed;
    }

    // Get slowest nodes
    stats.slowestNodes = durations
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10);

    return stats;
  }
}

module.exports = WorkflowDebugger;

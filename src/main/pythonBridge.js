const { spawn } = require('child_process');
const path = require('path');
const EventEmitter = require('events');
const fs = require('fs').promises;

/**
 * Python Bridge for executing ML workloads
 * Uses child_process to spawn Python processes and communicate via JSON
 * 
 * Features:
 * - Process lifecycle management (start, stop, restart, crash recovery)
 * - Request/response message protocol with timeout handling
 * - Automatic reconnection on crash
 * - Progress tracking and event emission
 * - Efficient serialization/deserialization
 */
class PythonBridge extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Process state
    this.pythonProcess = null;
    this.initialized = false;
    this.isShuttingDown = false;
    this.isRestarting = false;
    
    // Message handling
    this.messageQueue = [];
    this.pendingRequests = new Map();
    this.requestId = 0;
    this.messageBuffer = '';
    
    // Configuration
    this.options = {
      pythonPath: options.pythonPath || 'python',
      scriptPath: options.scriptPath || path.join(__dirname, '../python/runtime.py'),
      initTimeout: options.initTimeout || 30000,
      requestTimeout: options.requestTimeout || 300000,
      maxRestartAttempts: options.maxRestartAttempts || 3,
      restartDelay: options.restartDelay || 1000,
      ...options
    };
    
    // Crash recovery
    this.restartAttempts = 0;
    this.lastCrashTime = null;
    this.crashCount = 0;
    
    // Statistics
    this.stats = {
      requestsSent: 0,
      requestsCompleted: 0,
      requestsFailed: 0,
      messagesReceived: 0,
      crashes: 0,
      restarts: 0,
      uptime: 0,
      startTime: null
    };
  }

  /**
   * Initialize Python bridge and start Python runtime
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) {
      console.log('Python bridge already initialized');
      return;
    }

    if (this.isRestarting) {
      throw new Error('Python bridge is currently restarting');
    }

    return new Promise((resolve, reject) => {
      const { pythonPath, scriptPath, initTimeout } = this.options;
      
      console.log(`Starting Python runtime: ${pythonPath} ${scriptPath}`);
      
      // Spawn Python process
      try {
        this.pythonProcess = spawn(pythonPath, [scriptPath], {
          stdio: ['pipe', 'pipe', 'pipe'],
          env: {
            ...process.env,
            PYTHONUNBUFFERED: '1', // Disable Python output buffering
            PYTHONIOENCODING: 'utf-8'
          }
        });
      } catch (error) {
        console.error('Failed to spawn Python process:', error);
        reject(error);
        return;
      }

      let initBuffer = '';
      let initTimeout_id = null;

      // Handle stdout - process messages
      this.pythonProcess.stdout.on('data', (data) => {
        const message = data.toString();
        
        // Handle initialization
        if (!this.initialized) {
          initBuffer += message;
          if (initBuffer.includes('READY')) {
            this.initialized = true;
            this.stats.startTime = Date.now();
            this.restartAttempts = 0;
            
            console.log('Python runtime initialized successfully');
            this.emit('initialized');
            
            if (initTimeout_id) {
              clearTimeout(initTimeout_id);
            }
            
            resolve();
          }
          return;
        }

        // Handle regular messages
        this.handlePythonMessage(message);
      });

      // Handle stderr - log errors
      this.pythonProcess.stderr.on('data', (data) => {
        const errorMsg = data.toString();
        console.error('Python stderr:', errorMsg);
        this.emit('stderr', errorMsg);
      });

      // Handle process close
      this.pythonProcess.on('close', (code, signal) => {
        console.log(`Python process closed with code ${code}, signal ${signal}`);
        this.handleProcessClose(code, signal);
      });

      // Handle process error
      this.pythonProcess.on('error', (error) => {
        console.error('Python process error:', error);
        this.emit('error', error);
        
        if (!this.initialized) {
          if (initTimeout_id) {
            clearTimeout(initTimeout_id);
          }
          reject(error);
        }
      });

      // Set initialization timeout
      initTimeout_id = setTimeout(() => {
        if (!this.initialized) {
          const error = new Error(`Python initialization timeout after ${initTimeout}ms`);
          console.error(error.message);
          this.cleanup();
          reject(error);
        }
      }, initTimeout);
    });
  }

  /**
   * Handle Python process close event
   * @param {number} code - Exit code
   * @param {string} signal - Signal that caused termination
   */
  handleProcessClose(code, signal) {
    const wasInitialized = this.initialized;
    this.initialized = false;
    this.pythonProcess = null;

    // Update statistics
    if (this.stats.startTime) {
      this.stats.uptime += Date.now() - this.stats.startTime;
      this.stats.startTime = null;
    }

    // If we're shutting down intentionally, don't restart
    if (this.isShuttingDown) {
      console.log('Python process shut down cleanly');
      this.emit('shutdown');
      return;
    }

    // If process crashed, attempt recovery
    if (wasInitialized && !this.isRestarting) {
      this.stats.crashes++;
      this.lastCrashTime = Date.now();
      
      console.error(`Python process crashed (code: ${code}, signal: ${signal})`);
      this.emit('crash', { code, signal, attempts: this.restartAttempts });
      
      // Reject all pending requests
      this.rejectPendingRequests(new Error('Python process crashed'));
      
      // Attempt automatic restart
      this.attemptRestart();
    }
  }

  /**
   * Attempt to restart the Python process after a crash
   */
  async attemptRestart() {
    if (this.isRestarting) {
      return;
    }

    if (this.restartAttempts >= this.options.maxRestartAttempts) {
      const error = new Error(`Failed to restart Python process after ${this.restartAttempts} attempts`);
      console.error(error.message);
      this.emit('restart-failed', error);
      return;
    }

    this.isRestarting = true;
    this.restartAttempts++;
    this.stats.restarts++;

    console.log(`Attempting to restart Python process (attempt ${this.restartAttempts}/${this.options.maxRestartAttempts})`);
    this.emit('restarting', { attempt: this.restartAttempts });

    // Wait before restarting
    await new Promise(resolve => setTimeout(resolve, this.options.restartDelay));

    try {
      await this.initialize();
      console.log('Python process restarted successfully');
      this.emit('restarted');
    } catch (error) {
      console.error('Failed to restart Python process:', error);
      this.emit('restart-error', error);
      
      // Try again
      this.isRestarting = false;
      this.attemptRestart();
    } finally {
      this.isRestarting = false;
    }
  }

  /**
   * Manually restart the Python process
   * @returns {Promise<void>}
   */
  async restart() {
    console.log('Manually restarting Python process');
    this.restartAttempts = 0; // Reset counter for manual restart
    
    await this.stop();
    await new Promise(resolve => setTimeout(resolve, this.options.restartDelay));
    await this.initialize();
  }

  /**
   * Stop the Python process
   * @returns {Promise<void>}
   */
  async stop() {
    if (!this.pythonProcess) {
      return;
    }

    this.isShuttingDown = true;

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.warn('Python process did not exit gracefully, forcing kill');
        if (this.pythonProcess) {
          this.pythonProcess.kill('SIGKILL');
        }
        resolve();
      }, 5000);

      this.pythonProcess.once('close', () => {
        clearTimeout(timeout);
        this.isShuttingDown = false;
        resolve();
      });

      // Try graceful shutdown first
      if (this.pythonProcess && !this.pythonProcess.killed) {
        this.pythonProcess.kill('SIGTERM');
      }
    });
  }

  /**
   * Handle messages from Python process
   * @param {string} message - Raw message data from stdout
   */
  handlePythonMessage(message) {
    // Add to buffer
    this.messageBuffer += message;
    
    // Process complete lines
    const lines = this.messageBuffer.split('\n');
    
    // Keep the last incomplete line in the buffer
    this.messageBuffer = lines.pop() || '';
    
    // Process each complete line
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      
      try {
        const data = this.deserializeMessage(trimmed);
        this.stats.messagesReceived++;
        
        this.processMessage(data);
      } catch (error) {
        console.error('Failed to parse Python message:', error);
        console.error('Raw message:', trimmed);
        this.emit('parse-error', { error, message: trimmed });
      }
    }
  }

  /**
   * Process a parsed message from Python
   * @param {Object} data - Parsed message data
   */
  processMessage(data) {
    const { type, requestId } = data;

    switch (type) {
      case 'response':
        this.handleResponse(requestId, data);
        break;
      
      case 'progress':
        this.emit('progress', data);
        break;
      
      case 'log':
        console.log('Python:', data.message);
        this.emit('log', data);
        break;
      
      case 'preview':
        this.emit('preview', data);
        break;
      
      case 'node_start':
        this.emit('node-start', data);
        break;
      
      case 'node_complete':
        this.emit('node-complete', data);
        break;
      
      case 'error':
        console.error('Python error:', data.error);
        this.emit('python-error', data);
        break;
      
      default:
        console.warn('Unknown message type:', type);
        this.emit('unknown-message', data);
    }
  }

  /**
   * Handle response message
   * @param {number} requestId - Request ID
   * @param {Object} data - Response data
   */
  handleResponse(requestId, data) {
    const pending = this.pendingRequests.get(requestId);
    
    if (!pending) {
      console.warn(`Received response for unknown request ID: ${requestId}`);
      return;
    }

    // Clear timeout
    if (pending.timeout) {
      clearTimeout(pending.timeout);
    }

    // Remove from pending
    this.pendingRequests.delete(requestId);

    // Resolve or reject
    if (data.error) {
      this.stats.requestsFailed++;
      pending.reject(new Error(data.error));
    } else {
      this.stats.requestsCompleted++;
      pending.resolve(data.result);
    }
  }

  /**
   * Reject all pending requests
   * @param {Error} error - Error to reject with
   */
  rejectPendingRequests(error) {
    for (const [requestId, pending] of this.pendingRequests.entries()) {
      if (pending.timeout) {
        clearTimeout(pending.timeout);
      }
      pending.reject(error);
    }
    this.pendingRequests.clear();
  }

  /**
   * Serialize message for sending to Python
   * @param {Object} data - Data to serialize
   * @returns {string} Serialized message
   */
  serializeMessage(data) {
    // Use JSON for now, can be extended to support MessagePack or other formats
    return JSON.stringify(data);
  }

  /**
   * Deserialize message from Python
   * @param {string} message - Message to deserialize
   * @returns {Object} Deserialized data
   */
  deserializeMessage(message) {
    // Use JSON for now, can be extended to support MessagePack or other formats
    return JSON.parse(message);
  }

  /**
   * Send command to Python process
   * @param {string} command - Command name
   * @param {Object} params - Command parameters
   * @param {number} timeout - Optional custom timeout
   * @returns {Promise<any>} Command result
   */
  sendCommand(command, params = {}, timeout = null) {
    return new Promise((resolve, reject) => {
      if (!this.initialized || !this.pythonProcess) {
        reject(new Error('Python bridge not initialized'));
        return;
      }

      if (this.isShuttingDown) {
        reject(new Error('Python bridge is shutting down'));
        return;
      }

      const requestId = ++this.requestId;
      const requestTimeout = timeout || this.options.requestTimeout;

      // Create message
      const messageData = {
        requestId,
        command,
        params
      };

      const message = this.serializeMessage(messageData) + '\n';

      // Set up timeout
      const timeoutId = setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          this.stats.requestsFailed++;
          reject(new Error(`Python request timeout after ${requestTimeout}ms: ${command}`));
        }
      }, requestTimeout);

      // Store pending request
      this.pendingRequests.set(requestId, {
        resolve,
        reject,
        timeout: timeoutId,
        command,
        timestamp: Date.now()
      });

      // Send message
      try {
        this.pythonProcess.stdin.write(message, 'utf8', (error) => {
          if (error) {
            console.error('Failed to write to Python stdin:', error);
            
            const pending = this.pendingRequests.get(requestId);
            if (pending) {
              clearTimeout(pending.timeout);
              this.pendingRequests.delete(requestId);
              this.stats.requestsFailed++;
              reject(error);
            }
          }
        });

        this.stats.requestsSent++;
      } catch (error) {
        const pending = this.pendingRequests.get(requestId);
        if (pending) {
          clearTimeout(pending.timeout);
          this.pendingRequests.delete(requestId);
        }
        this.stats.requestsFailed++;
        reject(error);
      }
    });
  }

  /**
   * Execute a node in Python
   * @param {string} nodeClass - Node class name
   * @param {Object} inputs - Node inputs
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Node outputs
   */
  async executeNode(nodeClass, inputs, options = {}) {
    return this.sendCommand('execute_node', {
      nodeClass,
      inputs,
      options
    });
  }

  /**
   * Execute workflow
   */
  async executeWorkflow(workflow, options = {}) {
    return this.sendCommand('execute_workflow', { workflow, options });
  }

  /**
   * Scan for available models
   */
  async scanModels() {
    return this.sendCommand('scan_models');
  }

  /**
   * Load a specific model
   */
  async loadModel(modelPath, backend = 'auto') {
    return this.sendCommand('load_model', { modelPath, backend });
  }

  /**
   * Unload a model
   */
  async unloadModel(modelId) {
    return this.sendCommand('unload_model', { modelId });
  }

  /**
   * Get system information
   */
  async getSystemInfo() {
    return this.sendCommand('get_system_info');
  }

  /**
   * Get VRAM usage information
   * @returns {Promise<Object>} VRAM usage data
   */
  async getVRAMUsage() {
    return this.sendCommand('get_vram_usage');
  }

  /**
   * Check if Python bridge is healthy
   * @returns {boolean} Health status
   */
  isHealthy() {
    return this.initialized && 
           this.pythonProcess && 
           !this.pythonProcess.killed &&
           !this.isShuttingDown;
  }

  /**
   * Get bridge statistics
   * @returns {Object} Statistics
   */
  getStats() {
    const stats = { ...this.stats };
    
    if (this.stats.startTime) {
      stats.currentUptime = Date.now() - this.stats.startTime;
      stats.totalUptime = this.stats.uptime + stats.currentUptime;
    } else {
      stats.currentUptime = 0;
      stats.totalUptime = this.stats.uptime;
    }
    
    stats.pendingRequests = this.pendingRequests.size;
    stats.restartAttempts = this.restartAttempts;
    stats.isHealthy = this.isHealthy();
    
    return stats;
  }

  /**
   * Get pending request information
   * @returns {Array} Pending requests
   */
  getPendingRequests() {
    const pending = [];
    
    for (const [requestId, request] of this.pendingRequests.entries()) {
      pending.push({
        requestId,
        command: request.command,
        age: Date.now() - request.timestamp
      });
    }
    
    return pending;
  }

  /**
   * Cleanup and terminate Python process
   * @returns {Promise<void>}
   */
  async cleanup() {
    console.log('Cleaning up Python bridge');
    
    // Reject all pending requests
    this.rejectPendingRequests(new Error('Python bridge is shutting down'));
    
    // Stop the process
    await this.stop();
    
    // Clear state
    this.messageBuffer = '';
    this.requestId = 0;
    
    // Remove all listeners
    this.removeAllListeners();
  }
}

module.exports = PythonBridge;

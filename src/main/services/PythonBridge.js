/**
 * Python Bridge Service
 * Handles communication between JavaScript nodes and ComfyUI Python implementation
 */

const { spawn } = require('child_process');
const path = require('path');
const EventEmitter = require('events');

class PythonBridge extends EventEmitter {
  constructor() {
    super();
    this.pythonProcess = null;
    this.requestId = 0;
    this.pendingRequests = new Map();
    this.isInitialized = false;
    this.messageBuffer = '';
  }

  /**
   * Initialize the Python bridge
   */
  async initialize() {
    if (this.isInitialized) {
      return;
    }

    // Check if Python should be skipped
    if (process.env.SKIP_PYTHON === 'true') {
      console.log('Python bridge initialization skipped (SKIP_PYTHON=true)');
      throw new Error('Python bridge disabled by SKIP_PYTHON environment variable');
    }

    return new Promise((resolve, reject) => {
      const pythonScriptPath = path.join(__dirname, '../python/bridge.py');
      const comfyUIPath = path.join(__dirname, '../../../ComfyUI-master');

      try {
        // Spawn Python process
        this.pythonProcess = spawn('python', [pythonScriptPath, comfyUIPath], {
          stdio: ['pipe', 'pipe', 'pipe'],
          env: {
            ...process.env,
            PYTHONUNBUFFERED: '1'
          }
        });

        // Handle spawn errors
        this.pythonProcess.on('error', (error) => {
          console.error('Failed to start Python process:', error.message);
          reject(new Error(`Python not available: ${error.message}`));
        });

        // Handle stdout (responses from Python)
        this.pythonProcess.stdout.on('data', (data) => {
          this.handlePythonOutput(data);
        });

        // Handle stderr (errors from Python)
        this.pythonProcess.stderr.on('data', (data) => {
          const errorMsg = data.toString();
          console.error('Python Error:', errorMsg);
          // Don't emit error for every stderr message, some are just warnings
          if (errorMsg.includes('Traceback') || errorMsg.includes('Error:')) {
            this.emit('error', new Error(errorMsg));
          }
        });

        // Handle process exit
        this.pythonProcess.on('exit', (code) => {
          console.log(`Python process exited with code ${code}`);
          this.isInitialized = false;
          this.emit('exit', code);
          if (code !== 0 && code !== null) {
            reject(new Error(`Python process exited with code ${code}`));
          }
        });

        // Wait for initialization message (increased timeout for ComfyUI loading)
        const initTimeout = setTimeout(() => {
          if (this.pythonProcess) {
            this.pythonProcess.kill();
          }
          reject(new Error('Python bridge initialization timeout (30s)'));
        }, 30000);

        this.once('initialized', () => {
          clearTimeout(initTimeout);
          this.isInitialized = true;
          resolve();
        });
      } catch (error) {
        console.error('Python bridge initialization error:', error);
        reject(error);
      }
    });
  }

  /**
   * Handle output from Python process
   */
  handlePythonOutput(data) {
    this.messageBuffer += data.toString();
    
    // Process complete messages (separated by newlines)
    const messages = this.messageBuffer.split('\n');
    this.messageBuffer = messages.pop(); // Keep incomplete message in buffer

    for (const message of messages) {
      if (!message.trim()) continue;

      try {
        const response = JSON.parse(message);
        this.handleResponse(response);
      } catch (error) {
        console.error('Failed to parse Python response:', message, error);
      }
    }
  }

  /**
   * Handle a response from Python
   */
  handleResponse(response) {
    if (response.type === 'initialized') {
      this.emit('initialized');
      return;
    }

    if (response.type === 'progress') {
      this.emit('progress', response.data);
      return;
    }

    if (response.type === 'response') {
      const { requestId, success, result, error } = response;
      const pending = this.pendingRequests.get(requestId);

      if (pending) {
        this.pendingRequests.delete(requestId);
        if (success) {
          pending.resolve(result);
        } else {
          pending.reject(new Error(error));
        }
      }
    }
  }

  /**
   * Execute a node in Python
   * @param {string} nodeName - Name of the ComfyUI node
   * @param {object} inputs - Node inputs
   * @returns {Promise<object>} - Node outputs
   */
  async execute(nodeName, inputs) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      const requestId = ++this.requestId;

      // Store pending request
      this.pendingRequests.set(requestId, { resolve, reject });

      // Send request to Python
      const request = {
        type: 'execute',
        requestId,
        nodeName,
        inputs
      };

      try {
        this.pythonProcess.stdin.write(JSON.stringify(request) + '\n');
      } catch (error) {
        this.pendingRequests.delete(requestId);
        reject(error);
      }

      // Set timeout
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          reject(new Error(`Node execution timeout: ${nodeName}`));
        }
      }, 300000); // 5 minute timeout
    });
  }

  /**
   * Load a model
   */
  async loadModel(modelType, modelPath) {
    return this.execute('load_model', { modelType, modelPath });
  }

  /**
   * Get available models
   */
  async getAvailableModels(modelType) {
    return this.execute('get_available_models', { modelType });
  }

  /**
   * Shutdown the Python bridge
   */
  async shutdown() {
    if (this.pythonProcess) {
      this.pythonProcess.kill();
      this.pythonProcess = null;
      this.isInitialized = false;
    }
  }
}

// Singleton instance
let bridgeInstance = null;

module.exports = {
  PythonBridge,
  getInstance: () => {
    if (!bridgeInstance) {
      bridgeInstance = new PythonBridge();
    }
    return bridgeInstance;
  }
};

/**
 * WorkflowWebSocket - WebSocket handler for real-time workflow execution updates
 * Provides ComfyUI-compatible WebSocket events
 */

const WebSocket = require('ws');
const EventEmitter = require('events');

class WorkflowWebSocket extends EventEmitter {
  constructor(server) {
    super();
    this.wss = new WebSocket.Server({ server });
    this.clients = new Map();
    this.setupWebSocketServer();
  }

  /**
   * Setup WebSocket server
   */
  setupWebSocketServer() {
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      
      this.clients.set(clientId, {
        ws,
        clientId,
        subscribedPrompts: new Set(),
        connectedAt: Date.now(),
      });

      console.log(`WebSocket client connected: ${clientId}`);

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'status',
        data: {
          status: 'connected',
          clientId,
        },
      });

      // Handle messages from client
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleClientMessage(clientId, data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        console.log(`WebSocket client disconnected: ${clientId}`);
        this.clients.delete(clientId);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error(`WebSocket error for client ${clientId}:`, error);
      });
    });
  }

  /**
   * Handle message from client
   * @param {string} clientId - Client ID
   * @param {Object} data - Message data
   */
  handleClientMessage(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (data.type) {
      case 'subscribe':
        // Subscribe to specific prompt updates
        if (data.promptId) {
          client.subscribedPrompts.add(data.promptId);
          this.sendToClient(clientId, {
            type: 'subscribed',
            data: { promptId: data.promptId },
          });
        }
        break;

      case 'unsubscribe':
        // Unsubscribe from prompt updates
        if (data.promptId) {
          client.subscribedPrompts.delete(data.promptId);
          this.sendToClient(clientId, {
            type: 'unsubscribed',
            data: { promptId: data.promptId },
          });
        }
        break;

      case 'ping':
        // Respond to ping
        this.sendToClient(clientId, {
          type: 'pong',
          data: { timestamp: Date.now() },
        });
        break;

      default:
        console.warn(`Unknown message type: ${data.type}`);
    }
  }

  /**
   * Send execution started event
   * @param {string} promptId - Prompt ID
   * @param {Object} workflow - Workflow data
   */
  sendExecutionStarted(promptId, workflow) {
    this.broadcast({
      type: 'execution_start',
      data: {
        prompt_id: promptId,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send execution progress event
   * @param {string} promptId - Prompt ID
   * @param {number} progress - Progress percentage
   * @param {string} nodeId - Current node ID
   * @param {number} totalNodes - Total number of nodes
   */
  sendExecutionProgress(promptId, progress, nodeId, totalNodes) {
    this.broadcast({
      type: 'execution_progress',
      data: {
        prompt_id: promptId,
        progress,
        node: nodeId,
        total_nodes: totalNodes,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send node execution started event
   * @param {string} promptId - Prompt ID
   * @param {string} nodeId - Node ID
   * @param {Object} inputs - Node inputs
   */
  sendNodeStart(promptId, nodeId, inputs) {
    this.broadcast({
      type: 'executing',
      data: {
        prompt_id: promptId,
        node: nodeId,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send node execution completed event
   * @param {string} promptId - Prompt ID
   * @param {string} nodeId - Node ID
   * @param {*} outputs - Node outputs
   * @param {number} duration - Execution duration
   */
  sendNodeComplete(promptId, nodeId, outputs, duration) {
    this.broadcast({
      type: 'executed',
      data: {
        prompt_id: promptId,
        node: nodeId,
        output: this.serializeOutputs(outputs),
        duration,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send node cached event
   * @param {string} promptId - Prompt ID
   * @param {string} nodeId - Node ID
   */
  sendNodeCached(promptId, nodeId) {
    this.broadcast({
      type: 'execution_cached',
      data: {
        prompt_id: promptId,
        nodes: [nodeId],
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send node error event
   * @param {string} promptId - Prompt ID
   * @param {string} nodeId - Node ID
   * @param {string} error - Error message
   */
  sendNodeError(promptId, nodeId, error) {
    this.broadcast({
      type: 'execution_error',
      data: {
        prompt_id: promptId,
        node_id: nodeId,
        node_type: null,
        exception_message: error,
        exception_type: 'Error',
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send execution completed event
   * @param {string} promptId - Prompt ID
   * @param {Object} results - Execution results
   */
  sendExecutionCompleted(promptId, results) {
    this.broadcast({
      type: 'execution_success',
      data: {
        prompt_id: promptId,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send execution failed event
   * @param {string} promptId - Prompt ID
   * @param {string} error - Error message
   */
  sendExecutionFailed(promptId, error) {
    this.broadcast({
      type: 'execution_error',
      data: {
        prompt_id: promptId,
        exception_message: error,
        exception_type: 'Error',
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send execution cancelled event
   * @param {string} promptId - Prompt ID
   */
  sendExecutionCancelled(promptId) {
    this.broadcast({
      type: 'execution_interrupted',
      data: {
        prompt_id: promptId,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send profiling data
   * @param {string} promptId - Prompt ID
   * @param {Object} profile - Profile data
   */
  sendProfilingData(promptId, profile) {
    this.broadcast({
      type: 'profiling_data',
      data: {
        prompt_id: promptId,
        profile,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send debugger state update
   * @param {string} promptId - Prompt ID
   * @param {Object} state - Debugger state
   */
  sendDebuggerState(promptId, state) {
    this.broadcast({
      type: 'debugger_state',
      data: {
        prompt_id: promptId,
        state,
        timestamp: Date.now(),
      },
    }, promptId);
  }

  /**
   * Send queue status update
   * @param {Object} status - Queue status
   */
  sendQueueStatus(status) {
    this.broadcast({
      type: 'status',
      data: {
        status,
        timestamp: Date.now(),
      },
    });
  }

  /**
   * Broadcast message to all clients or specific prompt subscribers
   * @param {Object} message - Message to send
   * @param {string} promptId - Optional prompt ID to filter subscribers
   */
  broadcast(message, promptId = null) {
    for (const [clientId, client] of this.clients) {
      // If promptId specified, only send to subscribed clients
      if (promptId && !client.subscribedPrompts.has(promptId)) {
        continue;
      }

      this.sendToClient(clientId, message);
    }
  }

  /**
   * Send message to specific client
   * @param {string} clientId - Client ID
   * @param {Object} message - Message to send
   */
  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      client.ws.send(JSON.stringify(message));
    } catch (error) {
      console.error(`Error sending message to client ${clientId}:`, error);
    }
  }

  /**
   * Serialize outputs for transmission
   * @param {*} outputs - Outputs to serialize
   * @returns {*} Serialized outputs
   */
  serializeOutputs(outputs) {
    if (!outputs) return null;

    // Handle arrays
    if (Array.isArray(outputs)) {
      return outputs.map(output => {
        if (Buffer.isBuffer(output)) {
          return { type: 'buffer', size: output.length };
        }
        if (typeof output === 'object' && output !== null) {
          return { type: 'object', keys: Object.keys(output).length };
        }
        return output;
      });
    }

    return outputs;
  }

  /**
   * Generate unique client ID
   * @returns {string} Client ID
   */
  generateClientId() {
    return `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get connected clients count
   * @returns {number} Number of connected clients
   */
  getClientCount() {
    return this.clients.size;
  }

  /**
   * Get client info
   * @returns {Array} Array of client info
   */
  getClients() {
    return Array.from(this.clients.values()).map(client => ({
      clientId: client.clientId,
      connectedAt: client.connectedAt,
      subscribedPrompts: Array.from(client.subscribedPrompts),
    }));
  }

  /**
   * Close all connections
   */
  close() {
    for (const [clientId, client] of this.clients) {
      client.ws.close();
    }
    this.clients.clear();
    this.wss.close();
  }
}

module.exports = WorkflowWebSocket;

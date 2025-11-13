/**
 * WebSocket Service for Real-Time Updates
 * Handles real-time communication for workflow execution progress
 */

export class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.listeners = new Map();
    this.connected = false;
  }

  /**
   * Connect to WebSocket server
   * @param {string} url - WebSocket server URL
   */
  connect(url = 'ws://localhost:3000/ws') {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.connected = true;
        this.reconnectAttempts = 0;
        this.emit('connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.connected = false;
        this.emit('disconnected');
        this.attemptReconnect(url);
      };
    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      this.attemptReconnect(url);
    }
  }

  /**
   * Attempt to reconnect
   * @param {string} url
   */
  attemptReconnect(url) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      this.emit('reconnect-failed');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect(url);
    }, delay);
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }

  /**
   * Send message to server
   * @param {Object} data
   */
  send(data) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return false;
    }

    try {
      this.ws.send(JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Failed to send WebSocket message:', error);
      return false;
    }
  }

  /**
   * Handle incoming message
   * @param {Object} data
   */
  handleMessage(data) {
    const { type, payload } = data;

    switch (type) {
      case 'execution-started':
        this.emit('execution-started', payload);
        break;

      case 'node-started':
        this.emit('node-started', payload);
        break;

      case 'node-progress':
        this.emit('node-progress', payload);
        break;

      case 'node-completed':
        this.emit('node-completed', payload);
        break;

      case 'node-failed':
        this.emit('node-failed', payload);
        break;

      case 'execution-completed':
        this.emit('execution-completed', payload);
        break;

      case 'execution-failed':
        this.emit('execution-failed', payload);
        break;

      case 'preview-update':
        this.emit('preview-update', payload);
        break;

      case 'queue-updated':
        this.emit('queue-updated', payload);
        break;

      default:
        console.warn('Unknown message type:', type);
        this.emit('message', data);
    }
  }

  /**
   * Subscribe to event
   * @param {string} event
   * @param {Function} callback
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    this.listeners.get(event).push(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(event);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    };
  }

  /**
   * Emit event to listeners
   * @param {string} event
   * @param {*} data
   */
  emit(event, data) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  /**
   * Remove all listeners for an event
   * @param {string} event
   */
  off(event) {
    this.listeners.delete(event);
  }

  /**
   * Check if connected
   * @returns {boolean}
   */
  isConnected() {
    return this.connected && this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
let wsInstance = null;

/**
 * Get WebSocket service instance
 * @returns {WebSocketService}
 */
export function getWebSocketService() {
  if (!wsInstance) {
    wsInstance = new WebSocketService();
  }
  return wsInstance;
}

/**
 * React hook for WebSocket
 */
export function useWebSocket() {
  const [connected, setConnected] = React.useState(false);
  const ws = React.useRef(getWebSocketService());

  React.useEffect(() => {
    const service = ws.current;

    // Connect on mount
    service.connect();

    // Subscribe to connection events
    const unsubConnected = service.on('connected', () => setConnected(true));
    const unsubDisconnected = service.on('disconnected', () => setConnected(false));

    // Cleanup on unmount
    return () => {
      unsubConnected();
      unsubDisconnected();
    };
  }, []);

  const subscribe = React.useCallback((event, callback) => {
    return ws.current.on(event, callback);
  }, []);

  const send = React.useCallback((data) => {
    return ws.current.send(data);
  }, []);

  return {
    connected,
    subscribe,
    send,
    isConnected: () => ws.current.isConnected(),
  };
}

/**
 * React hook for workflow execution updates
 */
export function useWorkflowExecution(workflowId) {
  const { subscribe } = useWebSocket();
  const [status, setStatus] = React.useState('idle');
  const [progress, setProgress] = React.useState(0);
  const [currentNode, setCurrentNode] = React.useState(null);
  const [results, setResults] = React.useState({});
  const [errors, setErrors] = React.useState({});

  React.useEffect(() => {
    const unsubscribers = [
      subscribe('execution-started', (data) => {
        if (data.workflowId === workflowId) {
          setStatus('running');
          setProgress(0);
          setResults({});
          setErrors({});
        }
      }),

      subscribe('node-started', (data) => {
        if (data.workflowId === workflowId) {
          setCurrentNode(data.nodeId);
        }
      }),

      subscribe('node-progress', (data) => {
        if (data.workflowId === workflowId) {
          setProgress(data.progress);
        }
      }),

      subscribe('node-completed', (data) => {
        if (data.workflowId === workflowId) {
          setResults(prev => ({
            ...prev,
            [data.nodeId]: data.result,
          }));
        }
      }),

      subscribe('node-failed', (data) => {
        if (data.workflowId === workflowId) {
          setErrors(prev => ({
            ...prev,
            [data.nodeId]: data.error,
          }));
        }
      }),

      subscribe('execution-completed', (data) => {
        if (data.workflowId === workflowId) {
          setStatus('completed');
          setProgress(100);
          setCurrentNode(null);
        }
      }),

      subscribe('execution-failed', (data) => {
        if (data.workflowId === workflowId) {
          setStatus('failed');
          setCurrentNode(null);
        }
      }),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [workflowId, subscribe]);

  return {
    status,
    progress,
    currentNode,
    results,
    errors,
  };
}

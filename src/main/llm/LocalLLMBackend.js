const { EventEmitter } = require('events');
const OllamaClient = require('./OllamaClient');
const HuggingFaceClient = require('./HuggingFaceClient');
const os = require('os');

/**
 * Unified Local LLM Backend - Abstraction layer for Ollama and HuggingFace
 * Provides automatic backend selection, streaming support, and resource management
 */
class LocalLLMBackend extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Initialize clients
    this.ollamaClient = new OllamaClient({
      baseUrl: options.ollamaUrl || 'http://localhost:11434',
      timeout: options.timeout || 60000
    });
    
    this.huggingFaceClient = new HuggingFaceClient({
      apiToken: options.huggingFaceToken,
      cacheDir: options.cacheDir,
      pythonPath: options.pythonPath || 'python',
      timeout: options.timeout || 60000
    });
    
    // State management
    this.availableBackends = {
      ollama: false,
      huggingface: false
    };
    
    this.modelRegistry = new Map(); // Track which backend each model uses
    this.conversationContexts = new Map(); // Track conversation history
    this.resourceMonitor = null;
    
    // Configuration
    this.maxContextLength = options.maxContextLength || 4096;
    this.autoUnloadTimeout = options.autoUnloadTimeout || 300000; // 5 minutes
    this.vramThreshold = options.vramThreshold || 0.9; // 90% VRAM usage threshold
    
    // Forward events from clients
    this.setupEventForwarding();
  }

  /**
   * Initialize the unified backend
   */
  async initialize() {
    console.log('Initializing Local LLM Backend...');
    
    // Initialize Ollama
    try {
      this.availableBackends.ollama = await this.ollamaClient.initialize();
      if (this.availableBackends.ollama) {
        console.log('✓ Ollama backend available');
        await this.registerOllamaModels();
      }
    } catch (error) {
      console.warn('Ollama initialization failed:', error.message);
    }
    
    // Initialize HuggingFace
    try {
      this.availableBackends.huggingface = await this.huggingFaceClient.initialize();
      if (this.availableBackends.huggingface) {
        console.log('✓ HuggingFace backend available');
        await this.registerHuggingFaceModels();
      }
    } catch (error) {
      console.warn('HuggingFace initialization failed:', error.message);
    }
    
    // Start resource monitoring
    this.startResourceMonitoring();
    
    const hasBackend = this.availableBackends.ollama || this.availableBackends.huggingface;
    
    if (!hasBackend) {
      console.warn('No local LLM backends available');
    }
    
    return hasBackend;
  }

  /**
   * Register Ollama models in the unified registry
   */
  async registerOllamaModels() {
    try {
      const models = await this.ollamaClient.listModels();
      
      for (const model of models) {
        this.modelRegistry.set(model.name, {
          backend: 'ollama',
          name: model.name,
          size: model.size,
          format: model.details?.format || 'gguf',
          family: model.details?.family,
          parameterSize: model.details?.parameterSize,
          quantization: model.details?.quantizationLevel,
          capabilities: ['text-generation', 'chat', 'embeddings']
        });
      }
      
      console.log(`Registered ${models.length} Ollama models`);
    } catch (error) {
      console.error('Failed to register Ollama models:', error.message);
    }
  }

  /**
   * Register HuggingFace cached models in the unified registry
   */
  async registerHuggingFaceModels() {
    try {
      const models = await this.huggingFaceClient.listCachedModels();
      
      for (const model of models) {
        this.modelRegistry.set(model.id, {
          backend: 'huggingface',
          name: model.id,
          size: model.size,
          format: 'transformers',
          path: model.path,
          cachedAt: model.cached_at,
          capabilities: ['text-generation', 'chat']
        });
      }
      
      console.log(`Registered ${models.length} HuggingFace models`);
    } catch (error) {
      console.error('Failed to register HuggingFace models:', error.message);
    }
  }

  /**
   * List all available models across backends
   */
  async listModels(options = {}) {
    const models = [];
    
    // Get models from registry
    for (const [name, info] of this.modelRegistry.entries()) {
      if (options.backend && info.backend !== options.backend) {
        continue;
      }
      
      models.push({
        name,
        backend: info.backend,
        size: info.size,
        format: info.format,
        family: info.family,
        parameterSize: info.parameterSize,
        capabilities: info.capabilities,
        available: true
      });
    }
    
    return models;
  }

  /**
   * Get model information
   */
  async getModelInfo(modelName) {
    const modelInfo = this.modelRegistry.get(modelName);
    
    if (!modelInfo) {
      throw new Error(`Model ${modelName} not found in registry`);
    }
    
    // Get detailed info from backend
    if (modelInfo.backend === 'ollama') {
      const details = await this.ollamaClient.getModelInfo(modelName);
      return {
        ...modelInfo,
        ...details
      };
    } else if (modelInfo.backend === 'huggingface') {
      const details = await this.huggingFaceClient.getModelInfo(modelName);
      return {
        ...modelInfo,
        ...details
      };
    }
    
    return modelInfo;
  }

  /**
   * Automatically select the best backend for a model
   */
  selectBackend(modelName) {
    // Check if model is in registry
    const modelInfo = this.modelRegistry.get(modelName);
    
    if (modelInfo) {
      return modelInfo.backend;
    }
    
    // Auto-detect based on model name patterns
    if (modelName.includes('/')) {
      // HuggingFace format (org/model)
      return this.availableBackends.huggingface ? 'huggingface' : null;
    } else {
      // Ollama format (model:tag)
      return this.availableBackends.ollama ? 'ollama' : null;
    }
  }

  /**
   * Load a model into memory
   */
  async loadModel(modelName, options = {}) {
    const backend = options.backend || this.selectBackend(modelName);
    
    if (!backend) {
      throw new Error(`No suitable backend found for model ${modelName}`);
    }
    
    console.log(`Loading model ${modelName} with ${backend} backend`);
    
    try {
      if (backend === 'ollama') {
        await this.ollamaClient.loadModel(modelName);
      } else if (backend === 'huggingface') {
        await this.huggingFaceClient.loadModel(modelName, options);
      }
      
      // Update registry
      if (!this.modelRegistry.has(modelName)) {
        this.modelRegistry.set(modelName, {
          backend,
          name: modelName,
          loadedAt: Date.now()
        });
      }
      
      this.emit('model-loaded', { model: modelName, backend });
      
      return { success: true, model: modelName, backend };
    } catch (error) {
      console.error(`Failed to load model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Unload a model from memory
   */
  async unloadModel(modelName) {
    const modelInfo = this.modelRegistry.get(modelName);
    
    if (!modelInfo) {
      console.warn(`Model ${modelName} not found in registry`);
      return { success: true, model: modelName };
    }
    
    try {
      if (modelInfo.backend === 'ollama') {
        await this.ollamaClient.unloadModel(modelName);
      } else if (modelInfo.backend === 'huggingface') {
        await this.huggingFaceClient.unloadModel(modelName);
      }
      
      this.emit('model-unloaded', { model: modelName, backend: modelInfo.backend });
      
      return { success: true, model: modelName };
    } catch (error) {
      console.error(`Failed to unload model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Generate text (non-streaming)
   */
  async generate(modelName, prompt, options = {}) {
    const backend = this.selectBackend(modelName);
    
    if (!backend) {
      throw new Error(`No suitable backend found for model ${modelName}`);
    }
    
    try {
      let result;
      
      if (backend === 'ollama') {
        result = await this.ollamaClient.generate(modelName, prompt, {
          temperature: options.temperature,
          top_p: options.top_p,
          top_k: options.top_k,
          max_tokens: options.max_tokens,
          stop: options.stop,
          seed: options.seed,
          system: options.system
        });
      } else if (backend === 'huggingface') {
        result = await this.huggingFaceClient.generate(modelName, prompt, {
          temperature: options.temperature,
          top_p: options.top_p,
          top_k: options.top_k,
          max_tokens: options.max_tokens
        });
      }
      
      return {
        text: result.text,
        model: modelName,
        backend,
        metadata: result
      };
    } catch (error) {
      console.error(`Generation failed for model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Generate text with streaming support
   */
  async generateStream(modelName, prompt, options = {}, onToken = null) {
    const backend = this.selectBackend(modelName);
    
    if (!backend) {
      throw new Error(`No suitable backend found for model ${modelName}`);
    }
    
    try {
      // Create WebSocket-compatible token callback
      const tokenCallback = (data) => {
        if (onToken) {
          onToken(data);
        }
        
        this.emit('token', {
          model: modelName,
          backend,
          ...data
        });
      };
      
      let result;
      
      if (backend === 'ollama') {
        result = await this.ollamaClient.generateStream(
          modelName,
          prompt,
          {
            temperature: options.temperature,
            top_p: options.top_p,
            top_k: options.top_k,
            max_tokens: options.max_tokens,
            stop: options.stop,
            seed: options.seed,
            system: options.system
          },
          tokenCallback
        );
      } else if (backend === 'huggingface') {
        // HuggingFace doesn't support streaming in current implementation
        // Fall back to non-streaming
        result = await this.huggingFaceClient.generate(modelName, prompt, {
          temperature: options.temperature,
          top_p: options.top_p,
          top_k: options.top_k,
          max_tokens: options.max_tokens
        });
        
        // Simulate streaming by sending the full text
        if (tokenCallback) {
          tokenCallback({
            token: result.text,
            fullText: result.text,
            done: true
          });
        }
      }
      
      return {
        text: result.text,
        model: modelName,
        backend,
        metadata: result
      };
    } catch (error) {
      console.error(`Streaming generation failed for model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Chat completion with conversation context
   */
  async chat(conversationId, modelName, messages, options = {}, onToken = null) {
    const backend = this.selectBackend(modelName);
    
    if (!backend) {
      throw new Error(`No suitable backend found for model ${modelName}`);
    }
    
    // Get or create conversation context
    if (!this.conversationContexts.has(conversationId)) {
      this.conversationContexts.set(conversationId, {
        messages: [],
        model: modelName,
        createdAt: Date.now()
      });
    }
    
    const context = this.conversationContexts.get(conversationId);
    
    // Add new messages to context
    context.messages.push(...messages);
    
    // Trim context if too long
    this.trimContext(conversationId);
    
    try {
      let result;
      
      if (backend === 'ollama') {
        const tokenCallback = onToken ? (data) => {
          onToken(data);
          this.emit('chat-token', {
            conversationId,
            model: modelName,
            backend,
            ...data
          });
        } : null;
        
        result = await this.ollamaClient.chat(
          modelName,
          context.messages,
          {
            temperature: options.temperature,
            top_p: options.top_p,
            top_k: options.top_k,
            max_tokens: options.max_tokens,
            stop: options.stop,
            seed: options.seed
          },
          tokenCallback
        );
        
        // Add assistant response to context
        context.messages.push(result.message);
      } else if (backend === 'huggingface') {
        // Convert messages to prompt format for HuggingFace
        const prompt = this.messagesToPrompt(context.messages);
        
        result = await this.huggingFaceClient.generate(modelName, prompt, {
          temperature: options.temperature,
          top_p: options.top_p,
          top_k: options.top_k,
          max_tokens: options.max_tokens
        });
        
        // Add assistant response to context
        const assistantMessage = {
          role: 'assistant',
          content: result.text
        };
        context.messages.push(assistantMessage);
        
        result.message = assistantMessage;
      }
      
      return {
        message: result.message,
        model: modelName,
        backend,
        conversationId,
        metadata: result
      };
    } catch (error) {
      console.error(`Chat failed for model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Convert messages array to prompt string
   */
  messagesToPrompt(messages) {
    return messages.map(msg => {
      const role = msg.role === 'user' ? 'User' : 'Assistant';
      return `${role}: ${msg.content}`;
    }).join('\n\n') + '\n\nAssistant:';
  }

  /**
   * Trim conversation context to stay within limits
   */
  trimContext(conversationId) {
    const context = this.conversationContexts.get(conversationId);
    
    if (!context) return;
    
    // Simple token estimation (4 chars ≈ 1 token)
    let totalTokens = 0;
    for (const msg of context.messages) {
      totalTokens += Math.ceil(msg.content.length / 4);
    }
    
    // Remove oldest messages if over limit
    while (totalTokens > this.maxContextLength && context.messages.length > 2) {
      const removed = context.messages.shift();
      totalTokens -= Math.ceil(removed.content.length / 4);
    }
  }

  /**
   * Clear conversation context
   */
  clearConversation(conversationId) {
    this.conversationContexts.delete(conversationId);
    this.emit('conversation-cleared', { conversationId });
  }

  /**
   * Get conversation history
   */
  getConversation(conversationId) {
    return this.conversationContexts.get(conversationId);
  }

  /**
   * Download a model
   */
  async downloadModel(modelName, options = {}, onProgress = null) {
    const backend = options.backend || this.selectBackend(modelName);
    
    if (!backend) {
      throw new Error(`No suitable backend found for model ${modelName}`);
    }
    
    console.log(`Downloading model ${modelName} with ${backend} backend`);
    
    try {
      let result;
      
      if (backend === 'ollama') {
        result = await this.ollamaClient.pullModel(modelName, onProgress);
      } else if (backend === 'huggingface') {
        result = await this.huggingFaceClient.downloadModel(modelName, options, onProgress);
      }
      
      // Register the model
      await this.registerModel(modelName, backend);
      
      this.emit('model-downloaded', { model: modelName, backend });
      
      return result;
    } catch (error) {
      console.error(`Failed to download model ${modelName}:`, error.message);
      throw error;
    }
  }

  /**
   * Register a model in the unified registry
   */
  async registerModel(modelName, backend) {
    try {
      if (backend === 'ollama') {
        await this.registerOllamaModels();
      } else if (backend === 'huggingface') {
        await this.registerHuggingFaceModels();
      }
    } catch (error) {
      console.error(`Failed to register model ${modelName}:`, error.message);
    }
  }

  /**
   * Start resource monitoring
   */
  startResourceMonitoring() {
    if (this.resourceMonitor) {
      clearInterval(this.resourceMonitor);
    }
    
    this.resourceMonitor = setInterval(() => {
      this.checkResourceUsage();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Check resource usage and auto-unload if needed
   */
  async checkResourceUsage() {
    try {
      const stats = {
        ollama: this.ollamaClient.getResourceStats(),
        huggingface: this.huggingFaceClient.getResourceStats(),
        memory: {
          total: os.totalmem(),
          free: os.freemem(),
          used: os.totalmem() - os.freemem(),
          percentage: ((os.totalmem() - os.freemem()) / os.totalmem()) * 100
        }
      };
      
      this.emit('resource-stats', stats);
      
      // Auto-unload models if memory usage is high
      if (stats.memory.percentage > this.vramThreshold * 100) {
        console.warn('High memory usage detected, considering auto-unload');
        // Could implement LRU-based unloading here
      }
    } catch (error) {
      console.error('Resource monitoring error:', error.message);
    }
  }

  /**
   * Setup event forwarding from clients
   */
  setupEventForwarding() {
    // Forward Ollama events
    this.ollamaClient.on('token', (data) => {
      this.emit('token', { ...data, backend: 'ollama' });
    });
    
    this.ollamaClient.on('pull-progress', (data) => {
      this.emit('download-progress', { ...data, backend: 'ollama' });
    });
    
    // Forward HuggingFace events
    this.huggingFaceClient.on('download-progress', (data) => {
      this.emit('download-progress', { ...data, backend: 'huggingface' });
    });
  }

  /**
   * Get available backends
   */
  getAvailableBackends() {
    return this.availableBackends;
  }

  /**
   * Get resource statistics
   */
  getResourceStats() {
    return {
      backends: this.availableBackends,
      ollama: this.ollamaClient.getResourceStats(),
      huggingface: this.huggingFaceClient.getResourceStats(),
      modelRegistry: this.modelRegistry.size,
      activeConversations: this.conversationContexts.size,
      memory: {
        total: os.totalmem(),
        free: os.freemem(),
        used: os.totalmem() - os.freemem(),
        percentage: ((os.totalmem() - os.freemem()) / os.totalmem()) * 100
      }
    };
  }

  /**
   * Cleanup - stop monitoring and unload models
   */
  async cleanup() {
    if (this.resourceMonitor) {
      clearInterval(this.resourceMonitor);
      this.resourceMonitor = null;
    }
    
    // Cleanup HuggingFace client
    await this.huggingFaceClient.cleanup();
    
    // Cancel Ollama streams
    this.ollamaClient.cancelAllStreams();
    
    console.log('Local LLM Backend cleaned up');
  }
}

module.exports = LocalLLMBackend;

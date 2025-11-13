/**
 * APIClientManager - Unified API client abstraction layer
 * Manages all API clients and provides a consistent interface
 */

const GeminiClient = require('./GeminiClient');
const OpenAIClient = require('./OpenAIClient');
const ClaudeClient = require('./ClaudeClient');
const CohereClient = require('./CohereClient');
const StabilityAIClient = require('./StabilityAIClient');
const { EventEmitter } = require('events');

class APIClientManager extends EventEmitter {
  constructor(credentialManager) {
    super();
    
    this.credentialManager = credentialManager;
    
    // Initialize all clients
    this.clients = {
      gemini: new GeminiClient(),
      openai: new OpenAIClient(),
      claude: new ClaudeClient(),
      cohere: new CohereClient(),
      stabilityai: new StabilityAIClient()
    };
    
    // Forward events from all clients
    Object.entries(this.clients).forEach(([provider, client]) => {
      client.on('generation-complete', (data) => {
        this.emit('generation-complete', { provider, ...data });
      });
      
      client.on('token', (data) => {
        this.emit('token', { provider, ...data });
      });
      
      client.on('image-generated', (data) => {
        this.emit('image-generated', { provider, ...data });
      });
      
      client.on('speech-generated', (data) => {
        this.emit('speech-generated', { provider, ...data });
      });
    });
    
    this.initialized = false;
  }

  /**
   * Initialize the API client manager
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Load API keys from credential manager
      await this.loadAPIKeys();
      
      this.initialized = true;
      console.log('[APIClientManager] Initialized successfully');
    } catch (error) {
      console.error('[APIClientManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Load API keys from credential manager
   */
  async loadAPIKeys() {
    const providers = ['gemini', 'openai', 'claude', 'cohere', 'stabilityai'];
    
    for (const provider of providers) {
      try {
        const apiKey = await this.credentialManager.getAPIKey(provider);
        if (apiKey) {
          this.clients[provider].setApiKey(apiKey);
          console.log(`[APIClientManager] Loaded API key for ${provider}`);
        }
      } catch (error) {
        console.warn(`[APIClientManager] Failed to load API key for ${provider}:`, error.message);
      }
    }
  }

  /**
   * Set API key for a provider
   */
  async setAPIKey(provider, apiKey) {
    if (!this.clients[provider]) {
      throw new Error(`Unknown provider: ${provider}`);
    }

    try {
      // Store in credential manager
      await this.credentialManager.storeAPIKey(provider, apiKey);
      
      // Set in client
      this.clients[provider].setApiKey(apiKey);
      
      console.log(`[APIClientManager] Set API key for ${provider}`);
      return { success: true };
    } catch (error) {
      console.error(`[APIClientManager] Failed to set API key for ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Get API key for a provider
   */
  async getAPIKey(provider) {
    if (!this.clients[provider]) {
      throw new Error(`Unknown provider: ${provider}`);
    }

    return await this.credentialManager.getAPIKey(provider);
  }

  /**
   * Delete API key for a provider
   */
  async deleteAPIKey(provider) {
    if (!this.clients[provider]) {
      throw new Error(`Unknown provider: ${provider}`);
    }

    try {
      await this.credentialManager.deleteAPIKey(provider);
      this.clients[provider].setApiKey(null);
      
      console.log(`[APIClientManager] Deleted API key for ${provider}`);
      return { success: true };
    } catch (error) {
      console.error(`[APIClientManager] Failed to delete API key for ${provider}:`, error);
      throw error;
    }
  }

  /**
   * Validate API key for a provider
   */
  async validateAPIKey(provider) {
    if (!this.clients[provider]) {
      throw new Error(`Unknown provider: ${provider}`);
    }

    try {
      return await this.clients[provider].validateApiKey();
    } catch (error) {
      console.error(`[APIClientManager] API key validation failed for ${provider}:`, error);
      return { valid: false, error: error.message };
    }
  }

  /**
   * List available providers
   */
  listProviders() {
    return Object.keys(this.clients).map(provider => ({
      id: provider,
      name: this.getProviderName(provider),
      capabilities: this.getProviderCapabilities(provider)
    }));
  }

  /**
   * Get provider name
   */
  getProviderName(provider) {
    const names = {
      gemini: 'Google Gemini',
      openai: 'OpenAI',
      claude: 'Anthropic Claude',
      cohere: 'Cohere',
      stabilityai: 'Stability AI'
    };
    return names[provider] || provider;
  }

  /**
   * Get provider capabilities
   */
  getProviderCapabilities(provider) {
    const capabilities = {
      gemini: ['text', 'vision', 'streaming'],
      openai: ['text', 'vision', 'image', 'audio', 'tts', 'streaming'],
      claude: ['text', 'vision', 'streaming'],
      cohere: ['text', 'streaming'],
      stabilityai: ['image', 'upscale']
    };
    return capabilities[provider] || [];
  }

  /**
   * Get client for a provider
   */
  getClient(provider) {
    if (!this.clients[provider]) {
      throw new Error(`Unknown provider: ${provider}`);
    }
    return this.clients[provider];
  }

  /**
   * Generate text with any provider
   */
  async generateText(provider, prompt, options = {}) {
    const client = this.getClient(provider);
    
    if (!client.generate) {
      throw new Error(`Provider ${provider} does not support text generation`);
    }

    return await client.generate(prompt, options);
  }

  /**
   * Generate text with streaming
   */
  async generateTextStream(provider, prompt, options = {}, onToken = null) {
    const client = this.getClient(provider);
    
    if (!client.generateStream) {
      throw new Error(`Provider ${provider} does not support streaming`);
    }

    return await client.generateStream(prompt, options, onToken);
  }

  /**
   * Analyze image with vision models
   */
  async analyzeImage(provider, imageData, prompt, options = {}) {
    const client = this.getClient(provider);
    
    if (!client.analyzeImage) {
      throw new Error(`Provider ${provider} does not support vision`);
    }

    return await client.analyzeImage(imageData, prompt, options);
  }

  /**
   * Generate image
   */
  async generateImage(provider, prompt, options = {}) {
    const client = this.getClient(provider);
    
    if (!client.generateImage) {
      throw new Error(`Provider ${provider} does not support image generation`);
    }

    return await client.generateImage(prompt, options);
  }

  /**
   * Chat with conversation context
   */
  async chat(provider, messages, options = {}) {
    const client = this.getClient(provider);
    
    if (!client.chat) {
      throw new Error(`Provider ${provider} does not support chat`);
    }

    return await client.chat(messages, options);
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(provider, type, model, params) {
    const client = this.getClient(provider);
    
    if (!client.estimateCost) {
      return 0;
    }

    if (type === 'text') {
      return client.estimateCost(model, params.inputTokens, params.outputTokens);
    } else if (type === 'image') {
      return client.estimateCost(model, params.size, params.count);
    }
    
    return 0;
  }

  /**
   * Get usage statistics for a provider
   */
  getUsageStats(provider) {
    const client = this.getClient(provider);
    
    if (!client.getUsageStats) {
      return null;
    }

    return client.getUsageStats();
  }

  /**
   * Get usage statistics for all providers
   */
  getAllUsageStats() {
    const stats = {};
    
    for (const provider of Object.keys(this.clients)) {
      stats[provider] = this.getUsageStats(provider);
    }
    
    return stats;
  }

  /**
   * Reset usage statistics for a provider
   */
  resetUsageStats(provider) {
    const client = this.getClient(provider);
    
    if (client.resetUsageStats) {
      client.resetUsageStats();
    }
  }

  /**
   * Reset usage statistics for all providers
   */
  resetAllUsageStats() {
    for (const provider of Object.keys(this.clients)) {
      this.resetUsageStats(provider);
    }
  }

  /**
   * Get pricing information for a provider
   */
  getPricing(provider) {
    const client = this.getClient(provider);
    
    if (!client.getPricing) {
      return null;
    }

    return client.getPricing();
  }

  /**
   * Get pricing information for all providers
   */
  getAllPricing() {
    const pricing = {};
    
    for (const provider of Object.keys(this.clients)) {
      pricing[provider] = this.getPricing(provider);
    }
    
    return pricing;
  }

  /**
   * List models for a provider
   */
  async listModels(provider) {
    const client = this.getClient(provider);
    
    if (!client.listModels) {
      return [];
    }

    try {
      return await client.listModels();
    } catch (error) {
      console.error(`[APIClientManager] Failed to list models for ${provider}:`, error);
      return [];
    }
  }

  /**
   * Check if provider has API key configured
   */
  async hasAPIKey(provider) {
    try {
      const apiKey = await this.getAPIKey(provider);
      return apiKey !== null && apiKey !== undefined && apiKey !== '';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get configured providers (those with API keys)
   */
  async getConfiguredProviders() {
    const configured = [];
    
    for (const provider of Object.keys(this.clients)) {
      if (await this.hasAPIKey(provider)) {
        configured.push(provider);
      }
    }
    
    return configured;
  }
}

module.exports = APIClientManager;

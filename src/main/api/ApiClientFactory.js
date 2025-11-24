/**
 * API Client Factory
 * Singleton factory for managing API client instances
 * Prevents duplicate client creation and enables connection reuse
 */

class ApiClientFactory {
  constructor() {
    this.clients = new Map();
    this.securityService = null;
  }

  /**
   * Set security service for API key retrieval
   */
  setSecurityService(securityService) {
    this.securityService = securityService;
  }

  /**
   * Get or create API client for a given provider
   */
  async getClient(provider) {
    // Check if client already exists
    if (this.clients.has(provider)) {
      return this.clients.get(provider);
    }

    // Get API key
    if (!this.securityService) {
      throw new Error('Security service not initialized');
    }

    const apiKey = await this.securityService.getAPIKey(provider);
    if (!apiKey) {
      throw new Error(`${provider} API key not configured`);
    }

    // Create client based on provider
    let client;
    const apiModule = require('./index');

    switch (provider) {
      case 'gemini':
        client = new apiModule.GeminiClient({ apiKey });
        break;
      case 'openai':
        client = new apiModule.OpenAIClient({ apiKey });
        break;
      case 'anthropic':
        client = new apiModule.ClaudeClient({ apiKey });
        break;
      case 'cohere':
        client = new apiModule.CohereClient({ apiKey });
        break;
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }

    // Cache client
    this.clients.set(provider, client);
    return client;
  }

  /**
   * Get client for a specific model
   */
  async getClientForModel(model) {
    if (model.startsWith('gemini-')) {
      return await this.getClient('gemini');
    } else if (model.startsWith('gpt-') || model.startsWith('o1')) {
      return await this.getClient('openai');
    } else if (model.startsWith('claude-')) {
      return await this.getClient('anthropic');
    } else if (model.startsWith('command-')) {
      return await this.getClient('cohere');
    } else {
      throw new Error(`Unsupported model: ${model}`);
    }
  }

  /**
   * Clear all cached clients
   */
  clearClients() {
    this.clients.clear();
  }

  /**
   * Remove specific client from cache
   */
  removeClient(provider) {
    this.clients.delete(provider);
  }
}

// Export singleton instance
module.exports = new ApiClientFactory();

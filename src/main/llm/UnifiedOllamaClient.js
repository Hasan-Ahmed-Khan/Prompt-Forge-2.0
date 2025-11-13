const OllamaClient = require('./OllamaClient');
const OllamaCloudClient = require('./OllamaCloudClient');

/**
 * Unified Ollama Client - Automatically switches between local and cloud
 * Provides a single interface for both local and cloud Ollama instances
 */
class UnifiedOllamaClient {
  constructor(options = {}) {
    this.preferCloud = options.preferCloud || false;
    this.apiKey = options.apiKey || process.env.OLLAMA_API_KEY;
    this.localBaseUrl = options.localBaseUrl || 'http://localhost:11434';
    
    this.localClient = null;
    this.cloudClient = null;
    this.activeClient = null;
  }

  /**
   * Initialize and determine which client to use
   */
  async initialize() {
    const results = {
      local: false,
      cloud: false,
      active: null
    };

    // Try to initialize local client
    try {
      this.localClient = new OllamaClient({ baseUrl: this.localBaseUrl });
      results.local = await this.localClient.initialize();
    } catch (error) {
      console.log('Local Ollama not available:', error.message);
    }

    // Try to initialize cloud client if API key is available
    if (this.apiKey) {
      try {
        this.cloudClient = new OllamaCloudClient({ apiKey: this.apiKey });
        results.cloud = await this.cloudClient.initialize();
      } catch (error) {
        console.log('Ollama Cloud not available:', error.message);
      }
    }

    // Determine active client based on preference and availability
    if (this.preferCloud && results.cloud) {
      this.activeClient = this.cloudClient;
      results.active = 'cloud';
      console.log('Using Ollama Cloud');
    } else if (results.local) {
      this.activeClient = this.localClient;
      results.active = 'local';
      console.log('Using Local Ollama');
    } else if (results.cloud) {
      this.activeClient = this.cloudClient;
      results.active = 'cloud';
      console.log('Using Ollama Cloud (local not available)');
    } else {
      throw new Error('Neither local nor cloud Ollama is available');
    }

    return results;
  }

  /**
   * Switch between local and cloud
   */
  switchToLocal() {
    if (!this.localClient || !this.localClient.isAvailable) {
      throw new Error('Local Ollama is not available');
    }
    this.activeClient = this.localClient;
    console.log('Switched to Local Ollama');
  }

  switchToCloud() {
    if (!this.cloudClient || !this.cloudClient.isAvailable) {
      throw new Error('Ollama Cloud is not available');
    }
    this.activeClient = this.cloudClient;
    console.log('Switched to Ollama Cloud');
  }

  /**
   * Get current client type
   */
  getActiveClientType() {
    if (this.activeClient === this.localClient) return 'local';
    if (this.activeClient === this.cloudClient) return 'cloud';
    return null;
  }

  /**
   * Check availability of both clients
   */
  getAvailability() {
    return {
      local: this.localClient?.isAvailable || false,
      cloud: this.cloudClient?.isAvailable || false,
      active: this.getActiveClientType()
    };
  }

  // Proxy all methods to active client
  async listModels() {
    if (!this.activeClient) throw new Error('No active Ollama client');
    return this.activeClient.listModels();
  }

  async getModelInfo(modelName) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Cloud client doesn't have getModelInfo, only local does
    if (this.activeClient === this.cloudClient) {
      throw new Error('Model info is only available for local Ollama');
    }
    return this.activeClient.getModelInfo(modelName);
  }

  async pullModel(modelName, onProgress) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Only local client supports pulling models
    if (this.activeClient === this.cloudClient) {
      throw new Error('Model pulling is only available for local Ollama');
    }
    return this.activeClient.pullModel(modelName, onProgress);
  }

  async deleteModel(modelName) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Only local client supports deleting models
    if (this.activeClient === this.cloudClient) {
      throw new Error('Model deletion is only available for local Ollama');
    }
    return this.activeClient.deleteModel(modelName);
  }

  async generate(modelName, prompt, options) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    return this.activeClient.generate(modelName, prompt, options);
  }

  async generateStream(modelName, prompt, options, onToken) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    return this.activeClient.generateStream(modelName, prompt, options, onToken);
  }

  async chat(modelName, messages, options, onToken) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    return this.activeClient.chat(modelName, messages, options, onToken);
  }

  async createEmbeddings(modelName, text) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    return this.activeClient.createEmbeddings(modelName, text);
  }

  async loadModel(modelName) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Only local client supports loading models
    if (this.activeClient === this.cloudClient) {
      console.log('Model loading not needed for cloud - models are always available');
      return { success: true, model: modelName };
    }
    return this.activeClient.loadModel(modelName);
  }

  async unloadModel(modelName) {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Only local client supports unloading models
    if (this.activeClient === this.cloudClient) {
      console.log('Model unloading not needed for cloud');
      return { success: true, model: modelName };
    }
    return this.activeClient.unloadModel(modelName);
  }

  async getRunningModels() {
    if (!this.activeClient) throw new Error('No active Ollama client');
    // Only local client has running models concept
    if (this.activeClient === this.cloudClient) {
      return [];
    }
    return this.activeClient.getRunningModels();
  }

  getResourceStats() {
    if (!this.activeClient) return { active: null };
    return {
      ...this.activeClient.getResourceStats(),
      activeType: this.getActiveClientType(),
      availability: this.getAvailability()
    };
  }
}

module.exports = UnifiedOllamaClient;

/**
 * Example: Integrating Ollama Cloud into existing chat system
 * Shows how to add Ollama as a chat provider alongside Gemini, OpenAI, etc.
 */

const UnifiedOllamaClient = require('../src/main/llm/UnifiedOllamaClient');

class ChatManager {
  constructor() {
    this.providers = {
      gemini: null,
      openai: null,
      claude: null,
      ollama: null  // Add Ollama
    };
    
    this.ollamaClient = null;
  }

  /**
   * Initialize all chat providers
   */
  async initialize() {
    // Initialize Ollama (local + cloud)
    try {
      this.ollamaClient = new UnifiedOllamaClient({
        preferCloud: false  // Prefer local, fallback to cloud
      });
      
      const result = await this.ollamaClient.initialize();
      console.log('Ollama initialized:', result);
      
      this.providers.ollama = {
        available: true,
        type: result.active,  // 'local' or 'cloud'
        models: await this.ollamaClient.listModels()
      };
    } catch (error) {
      console.log('Ollama not available:', error.message);
      this.providers.ollama = { available: false };
    }

    // Initialize other providers...
    // this.initializeGemini();
    // this.initializeOpenAI();
    // etc.
  }

  /**
   * Send a chat message to specified provider
   */
  async sendMessage(provider, model, messages, options = {}) {
    switch (provider) {
      case 'ollama':
        return await this.sendOllamaMessage(model, messages, options);
      
      case 'gemini':
        // return await this.sendGeminiMessage(model, messages, options);
        break;
      
      // Add other providers...
      
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  /**
   * Send message via Ollama (local or cloud)
   */
  async sendOllamaMessage(model, messages, options = {}) {
    if (!this.ollamaClient) {
      throw new Error('Ollama client not initialized');
    }

    // Support both streaming and non-streaming
    if (options.stream && options.onToken) {
      return await this.ollamaClient.chat(
        model,
        messages,
        {
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 2048,
          top_p: options.topP,
          top_k: options.topK
        },
        options.onToken
      );
    } else {
      const response = await this.ollamaClient.chat(
        model,
        messages,
        {
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 2048,
          top_p: options.topP,
          top_k: options.topK
        }
      );

      return {
        content: response.message.content,
        model: response.model,
        usage: {
          promptTokens: response.promptEvalCount,
          completionTokens: response.evalCount,
          totalTokens: (response.promptEvalCount || 0) + (response.evalCount || 0)
        },
        metadata: {
          totalDuration: response.totalDuration,
          loadDuration: response.loadDuration
        }
      };
    }
  }

  /**
   * Get available models for a provider
   */
  async getAvailableModels(provider) {
    switch (provider) {
      case 'ollama':
        if (!this.ollamaClient) return [];
        return await this.ollamaClient.listModels();
      
      // Add other providers...
      
      default:
        return [];
    }
  }

  /**
   * Get provider status
   */
  getProviderStatus() {
    return {
      ollama: this.providers.ollama,
      // Add other providers...
    };
  }

  /**
   * Switch Ollama between local and cloud
   */
  switchOllamaMode(mode) {
    if (!this.ollamaClient) {
      throw new Error('Ollama client not initialized');
    }

    if (mode === 'cloud') {
      this.ollamaClient.switchToCloud();
    } else if (mode === 'local') {
      this.ollamaClient.switchToLocal();
    } else {
      throw new Error('Invalid mode. Use "local" or "cloud"');
    }

    // Update provider info
    this.providers.ollama.type = mode;
  }
}

// Example usage
async function example() {
  const chatManager = new ChatManager();
  
  // Initialize
  await chatManager.initialize();
  
  // Check status
  console.log('Provider status:', chatManager.getProviderStatus());
  
  // Send a message (non-streaming)
  const response = await chatManager.sendMessage(
    'ollama',
    'gemma2:9b',
    [
      { role: 'system', content: 'You are a helpful assistant' },
      { role: 'user', content: 'Explain quantum computing in simple terms' }
    ],
    { temperature: 0.7, maxTokens: 500 }
  );
  
  console.log('Response:', response.content);
  console.log('Usage:', response.usage);
  
  // Send a message (streaming)
  console.log('\nStreaming response:');
  await chatManager.sendMessage(
    'ollama',
    'gemma2:9b',
    [
      { role: 'user', content: 'Count from 1 to 10' }
    ],
    {
      stream: true,
      onToken: (chunk) => {
        process.stdout.write(chunk.token);
      }
    }
  );
  console.log('\n');
  
  // Switch to cloud (if available)
  try {
    chatManager.switchOllamaMode('cloud');
    console.log('Switched to Ollama Cloud');
  } catch (error) {
    console.log('Could not switch to cloud:', error.message);
  }
  
  // Get available models
  const models = await chatManager.getAvailableModels('ollama');
  console.log(`\nAvailable models: ${models.length}`);
  models.slice(0, 5).forEach(m => console.log(`  - ${m.name}`));
}

// Run example
if (require.main === module) {
  example().catch(console.error);
}

module.exports = ChatManager;

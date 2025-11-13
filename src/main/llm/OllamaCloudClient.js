const { Ollama } = require('ollama');
const { EventEmitter } = require('events');

/**
 * Ollama Cloud Client - Integration with Ollama Cloud API
 * Supports cloud-hosted models with API key authentication
 */
class OllamaCloudClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || process.env.OLLAMA_API_KEY;
    this.timeout = options.timeout || 60000;
    
    if (!this.apiKey) {
      throw new Error('Ollama Cloud API key is required. Set OLLAMA_API_KEY environment variable.');
    }

    // Initialize Ollama client for cloud
    this.client = new Ollama({
      host: 'https://ollama.com',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`
      }
    });

    this.isAvailable = true;
  }

  /**
   * Initialize and verify cloud connection
   */
  async initialize() {
    try {
      // Test connection by listing models
      await this.listModels();
      console.log('Ollama Cloud client initialized successfully');
      return true;
    } catch (error) {
      this.isAvailable = false;
      console.error('Ollama Cloud initialization failed:', error.message);
      return false;
    }
  }

  /**
   * List available models on Ollama Cloud
   */
  async listModels() {
    try {
      const response = await this.client.list();
      
      return response.models.map(model => ({
        name: model.name,
        model: model.model || model.name,
        size: model.size,
        digest: model.digest,
        modifiedAt: model.modified_at,
        details: model.details
      }));
    } catch (error) {
      console.error('Failed to list Ollama Cloud models:', error.message);
      throw new Error(`Failed to list cloud models: ${error.message}`);
    }
  }

  /**
   * Generate text with a model (non-streaming)
   */
  async generate(modelName, prompt, options = {}) {
    try {
      const response = await this.client.generate({
        model: modelName,
        prompt: prompt,
        stream: false,
        options: {
          temperature: options.temperature ?? 0.7,
          top_p: options.top_p ?? 0.9,
          top_k: options.top_k ?? 40,
          num_predict: options.max_tokens ?? 512,
          stop: options.stop || [],
          seed: options.seed
        },
        system: options.system
      });

      return {
        text: response.response,
        model: response.model,
        done: response.done,
        context: response.context,
        totalDuration: response.total_duration,
        loadDuration: response.load_duration,
        promptEvalCount: response.prompt_eval_count,
        evalCount: response.eval_count,
        evalDuration: response.eval_duration
      };
    } catch (error) {
      console.error(`Cloud generation failed for model ${modelName}:`, error.message);
      throw new Error(`Cloud generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming support
   */
  async generateStream(modelName, prompt, options = {}, onToken = null) {
    try {
      const stream = await this.client.generate({
        model: modelName,
        prompt: prompt,
        stream: true,
        options: {
          temperature: options.temperature ?? 0.7,
          top_p: options.top_p ?? 0.9,
          top_k: options.top_k ?? 40,
          num_predict: options.max_tokens ?? 512,
          stop: options.stop || [],
          seed: options.seed
        },
        system: options.system
      });

      let fullText = '';
      let metadata = {};

      for await (const chunk of stream) {
        if (chunk.response) {
          fullText += chunk.response;
          
          if (onToken) {
            onToken({
              token: chunk.response,
              fullText: fullText,
              done: chunk.done
            });
          }

          this.emit('token', {
            model: modelName,
            token: chunk.response,
            fullText: fullText
          });
        }

        if (chunk.done) {
          metadata = {
            model: chunk.model,
            totalDuration: chunk.total_duration,
            loadDuration: chunk.load_duration,
            promptEvalCount: chunk.prompt_eval_count,
            evalCount: chunk.eval_count,
            evalDuration: chunk.eval_duration
          };
        }
      }

      return {
        text: fullText,
        ...metadata
      };
    } catch (error) {
      console.error(`Cloud streaming generation failed for model ${modelName}:`, error.message);
      throw new Error(`Cloud streaming generation failed: ${error.message}`);
    }
  }

  /**
   * Chat completion with conversation context
   */
  async chat(modelName, messages, options = {}, onToken = null) {
    try {
      if (!onToken) {
        // Non-streaming chat
        const response = await this.client.chat({
          model: modelName,
          messages: messages,
          stream: false,
          options: {
            temperature: options.temperature ?? 0.7,
            top_p: options.top_p ?? 0.9,
            top_k: options.top_k ?? 40,
            num_predict: options.max_tokens ?? 512,
            stop: options.stop || [],
            seed: options.seed
          }
        });

        return {
          message: response.message,
          model: response.model,
          done: response.done,
          totalDuration: response.total_duration,
          loadDuration: response.load_duration,
          promptEvalCount: response.prompt_eval_count,
          evalCount: response.eval_count,
          evalDuration: response.eval_duration
        };
      } else {
        // Streaming chat
        const stream = await this.client.chat({
          model: modelName,
          messages: messages,
          stream: true,
          options: {
            temperature: options.temperature ?? 0.7,
            top_p: options.top_p ?? 0.9,
            top_k: options.top_k ?? 40,
            num_predict: options.max_tokens ?? 512,
            stop: options.stop || [],
            seed: options.seed
          }
        });

        let fullMessage = { role: 'assistant', content: '' };
        let metadata = {};

        for await (const chunk of stream) {
          if (chunk.message?.content) {
            fullMessage.content += chunk.message.content;
            
            if (onToken) {
              onToken({
                token: chunk.message.content,
                fullText: fullMessage.content,
                done: chunk.done
              });
            }

            this.emit('chat-token', {
              model: modelName,
              token: chunk.message.content,
              fullText: fullMessage.content
            });
          }

          if (chunk.done) {
            metadata = {
              model: chunk.model,
              totalDuration: chunk.total_duration,
              loadDuration: chunk.load_duration,
              promptEvalCount: chunk.prompt_eval_count,
              evalCount: chunk.eval_count,
              evalDuration: chunk.eval_duration
            };
          }
        }

        return {
          message: fullMessage,
          ...metadata
        };
      }
    } catch (error) {
      console.error(`Cloud chat failed for model ${modelName}:`, error.message);
      throw new Error(`Cloud chat failed: ${error.message}`);
    }
  }

  /**
   * Create embeddings for text
   */
  async createEmbeddings(modelName, text) {
    try {
      const response = await this.client.embeddings({
        model: modelName,
        prompt: text
      });

      return {
        embeddings: response.embedding,
        model: modelName
      };
    } catch (error) {
      console.error(`Failed to create cloud embeddings with ${modelName}:`, error.message);
      throw new Error(`Failed to create cloud embeddings: ${error.message}`);
    }
  }

  /**
   * Get resource usage statistics
   */
  getResourceStats() {
    return {
      type: 'cloud',
      isAvailable: this.isAvailable,
      host: 'https://ollama.com'
    };
  }
}

module.exports = OllamaCloudClient;

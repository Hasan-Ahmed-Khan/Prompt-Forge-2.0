const axios = require('axios');
const { EventEmitter } = require('events');
const { spawn } = require('child_process');

/**
 * Ollama Client - Comprehensive integration with Ollama for local LLM inference
 * Supports model detection, downloading, streaming, and resource management
 */
class OllamaClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.baseUrl = options.baseUrl || 'http://localhost:11434';
    this.timeout = options.timeout || 60000;
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 1000;
    
    // State management
    this.isAvailable = false;
    this.loadedModels = new Map(); // Track loaded models in memory
    this.activeStreams = new Map(); // Track active streaming requests
  }

  /**
   * Initialize and check Ollama availability
   */
  async initialize() {
    try {
      await this.checkHealth();
      this.isAvailable = true;
      console.log('Ollama client initialized successfully');
      return true;
    } catch (error) {
      this.isAvailable = false;
      console.warn('Ollama not available:', error.message);
      return false;
    }
  }

  /**
   * Check if Ollama service is running and healthy
   */
  async checkHealth() {
    try {
      const response = await axios.get(`${this.baseUrl}/`, {
        timeout: 5000
      });
      
      if (response.status === 200) {
        return true;
      }
      
      throw new Error('Ollama service not responding correctly');
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error('Ollama service is not running. Please start Ollama.');
      }
      throw new Error(`Ollama health check failed: ${error.message}`);
    }
  }

  /**
   * List all available models in Ollama
   */
  async listModels() {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: 10000
      });
      
      const models = response.data.models || [];
      
      // Extract and format model metadata
      return models.map(model => ({
        name: model.name,
        model: model.model || model.name,
        size: model.size,
        digest: model.digest,
        modifiedAt: model.modified_at,
        details: {
          format: model.details?.format,
          family: model.details?.family,
          families: model.details?.families,
          parameterSize: model.details?.parameter_size,
          quantizationLevel: model.details?.quantization_level
        }
      }));
    } catch (error) {
      console.error('Failed to list Ollama models:', error.message);
      throw new Error(`Failed to list models: ${error.message}`);
    }
  }

  /**
   * Get detailed information about a specific model
   */
  async getModelInfo(modelName) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/show`,
        { name: modelName },
        { timeout: 10000 }
      );
      
      return {
        name: modelName,
        modelfile: response.data.modelfile,
        parameters: response.data.parameters,
        template: response.data.template,
        details: response.data.details,
        modelInfo: response.data.model_info
      };
    } catch (error) {
      console.error(`Failed to get model info for ${modelName}:`, error.message);
      throw new Error(`Failed to get model info: ${error.message}`);
    }
  }

  /**
   * Download/pull a model from Ollama registry
   */
  async pullModel(modelName, onProgress = null) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/pull`,
        { name: modelName, stream: true },
        {
          timeout: 0, // No timeout for downloads
          responseType: 'stream'
        }
      );

      return new Promise((resolve, reject) => {
        let lastStatus = '';
        let buffer = '';

        response.data.on('data', (chunk) => {
          buffer += chunk.toString();
          const lines = buffer.split('\n');
          
          // Process complete lines
          for (let i = 0; i < lines.length - 1; i++) {
            const line = lines[i].trim();
            if (line) {
              try {
                const data = JSON.parse(line);
                
                // Emit progress events
                if (onProgress) {
                  onProgress({
                    status: data.status,
                    digest: data.digest,
                    total: data.total,
                    completed: data.completed,
                    progress: data.total ? (data.completed / data.total) * 100 : 0
                  });
                }

                this.emit('pull-progress', {
                  model: modelName,
                  status: data.status,
                  progress: data.total ? (data.completed / data.total) * 100 : 0
                });

                lastStatus = data.status;
              } catch (parseError) {
                console.warn('Failed to parse progress line:', line);
              }
            }
          }
          
          // Keep the incomplete line in buffer
          buffer = lines[lines.length - 1];
        });

        response.data.on('end', () => {
          if (lastStatus === 'success' || lastStatus.includes('success')) {
            console.log(`Model ${modelName} downloaded successfully`);
            resolve({ success: true, model: modelName });
          } else {
            reject(new Error(`Model download ended with status: ${lastStatus}`));
          }
        });

        response.data.on('error', (error) => {
          reject(new Error(`Download failed: ${error.message}`));
        });
      });
    } catch (error) {
      console.error(`Failed to pull model ${modelName}:`, error.message);
      throw new Error(`Failed to pull model: ${error.message}`);
    }
  }

  /**
   * Delete a model from local storage
   */
  async deleteModel(modelName) {
    try {
      await axios.delete(`${this.baseUrl}/api/delete`, {
        data: { name: modelName },
        timeout: 10000
      });
      
      // Remove from loaded models cache
      this.loadedModels.delete(modelName);
      
      console.log(`Model ${modelName} deleted successfully`);
      return { success: true, model: modelName };
    } catch (error) {
      console.error(`Failed to delete model ${modelName}:`, error.message);
      throw new Error(`Failed to delete model: ${error.message}`);
    }
  }

  /**
   * Generate text with a model (non-streaming)
   */
  async generate(modelName, prompt, options = {}) {
    try {
      const requestBody = {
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
        }
      };

      if (options.system) {
        requestBody.system = options.system;
      }

      const response = await axios.post(
        `${this.baseUrl}/api/generate`,
        requestBody,
        { timeout: this.timeout }
      );

      return {
        text: response.data.response,
        model: response.data.model,
        done: response.data.done,
        context: response.data.context,
        totalDuration: response.data.total_duration,
        loadDuration: response.data.load_duration,
        promptEvalCount: response.data.prompt_eval_count,
        evalCount: response.data.eval_count,
        evalDuration: response.data.eval_duration
      };
    } catch (error) {
      console.error(`Generation failed for model ${modelName}:`, error.message);
      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming support
   */
  async generateStream(modelName, prompt, options = {}, onToken = null) {
    try {
      const requestBody = {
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
        }
      };

      if (options.system) {
        requestBody.system = options.system;
      }

      const response = await axios.post(
        `${this.baseUrl}/api/generate`,
        requestBody,
        {
          timeout: 0, // No timeout for streaming
          responseType: 'stream'
        }
      );

      const streamId = `${modelName}-${Date.now()}`;
      this.activeStreams.set(streamId, response);

      return new Promise((resolve, reject) => {
        let fullText = '';
        let buffer = '';
        let metadata = {};

        response.data.on('data', (chunk) => {
          buffer += chunk.toString();
          const lines = buffer.split('\n');
          
          for (let i = 0; i < lines.length - 1; i++) {
            const line = lines[i].trim();
            if (line) {
              try {
                const data = JSON.parse(line);
                
                if (data.response) {
                  fullText += data.response;
                  
                  if (onToken) {
                    onToken({
                      token: data.response,
                      fullText: fullText,
                      done: data.done
                    });
                  }

                  this.emit('token', {
                    model: modelName,
                    token: data.response,
                    fullText: fullText
                  });
                }

                if (data.done) {
                  metadata = {
                    model: data.model,
                    totalDuration: data.total_duration,
                    loadDuration: data.load_duration,
                    promptEvalCount: data.prompt_eval_count,
                    evalCount: data.eval_count,
                    evalDuration: data.eval_duration
                  };
                }
              } catch (parseError) {
                console.warn('Failed to parse stream line:', line);
              }
            }
          }
          
          buffer = lines[lines.length - 1];
        });

        response.data.on('end', () => {
          this.activeStreams.delete(streamId);
          resolve({
            text: fullText,
            ...metadata
          });
        });

        response.data.on('error', (error) => {
          this.activeStreams.delete(streamId);
          reject(new Error(`Stream failed: ${error.message}`));
        });
      });
    } catch (error) {
      console.error(`Streaming generation failed for model ${modelName}:`, error.message);
      throw new Error(`Streaming generation failed: ${error.message}`);
    }
  }

  /**
   * Chat completion with conversation context
   */
  async chat(modelName, messages, options = {}, onToken = null) {
    try {
      const requestBody = {
        model: modelName,
        messages: messages,
        stream: Boolean(onToken),
        options: {
          temperature: options.temperature ?? 0.7,
          top_p: options.top_p ?? 0.9,
          top_k: options.top_k ?? 40,
          num_predict: options.max_tokens ?? 512,
          stop: options.stop || [],
          seed: options.seed
        }
      };

      if (!onToken) {
        // Non-streaming chat
        const response = await axios.post(
          `${this.baseUrl}/api/chat`,
          requestBody,
          { timeout: this.timeout }
        );

        return {
          message: response.data.message,
          model: response.data.model,
          done: response.data.done,
          totalDuration: response.data.total_duration,
          loadDuration: response.data.load_duration,
          promptEvalCount: response.data.prompt_eval_count,
          evalCount: response.data.eval_count,
          evalDuration: response.data.eval_duration
        };
      } else {
        // Streaming chat
        const response = await axios.post(
          `${this.baseUrl}/api/chat`,
          requestBody,
          {
            timeout: 0,
            responseType: 'stream'
          }
        );

        return new Promise((resolve, reject) => {
          let fullMessage = { role: 'assistant', content: '' };
          let buffer = '';
          let metadata = {};

          response.data.on('data', (chunk) => {
            buffer += chunk.toString();
            const lines = buffer.split('\n');
            
            for (let i = 0; i < lines.length - 1; i++) {
              const line = lines[i].trim();
              if (line) {
                try {
                  const data = JSON.parse(line);
                  
                  if (data.message?.content) {
                    fullMessage.content += data.message.content;
                    
                    if (onToken) {
                      onToken({
                        token: data.message.content,
                        fullText: fullMessage.content,
                        done: data.done
                      });
                    }

                    this.emit('chat-token', {
                      model: modelName,
                      token: data.message.content,
                      fullText: fullMessage.content
                    });
                  }

                  if (data.done) {
                    metadata = {
                      model: data.model,
                      totalDuration: data.total_duration,
                      loadDuration: data.load_duration,
                      promptEvalCount: data.prompt_eval_count,
                      evalCount: data.eval_count,
                      evalDuration: data.eval_duration
                    };
                  }
                } catch (parseError) {
                  console.warn('Failed to parse chat stream line:', line);
                }
              }
            }
            
            buffer = lines[lines.length - 1];
          });

          response.data.on('end', () => {
            resolve({
              message: fullMessage,
              ...metadata
            });
          });

          response.data.on('error', (error) => {
            reject(new Error(`Chat stream failed: ${error.message}`));
          });
        });
      }
    } catch (error) {
      console.error(`Chat failed for model ${modelName}:`, error.message);
      throw new Error(`Chat failed: ${error.message}`);
    }
  }

  /**
   * Load a model into memory (pre-loading for faster inference)
   */
  async loadModel(modelName) {
    try {
      // Send a minimal request to load the model
      await axios.post(
        `${this.baseUrl}/api/generate`,
        {
          model: modelName,
          prompt: '',
          stream: false,
          keep_alive: '5m' // Keep model loaded for 5 minutes
        },
        { timeout: 30000 }
      );

      this.loadedModels.set(modelName, {
        loadedAt: Date.now(),
        lastUsed: Date.now()
      });

      console.log(`Model ${modelName} loaded into memory`);
      return { success: true, model: modelName };
    } catch (error) {
      console.error(`Failed to load model ${modelName}:`, error.message);
      throw new Error(`Failed to load model: ${error.message}`);
    }
  }

  /**
   * Unload a model from memory
   */
  async unloadModel(modelName) {
    try {
      await axios.post(
        `${this.baseUrl}/api/generate`,
        {
          model: modelName,
          prompt: '',
          stream: false,
          keep_alive: 0 // Unload immediately
        },
        { timeout: 10000 }
      );

      this.loadedModels.delete(modelName);
      
      console.log(`Model ${modelName} unloaded from memory`);
      return { success: true, model: modelName };
    } catch (error) {
      console.error(`Failed to unload model ${modelName}:`, error.message);
      throw new Error(`Failed to unload model: ${error.message}`);
    }
  }

  /**
   * Get running models (currently loaded in memory)
   */
  async getRunningModels() {
    try {
      const response = await axios.get(`${this.baseUrl}/api/ps`, {
        timeout: 5000
      });
      
      return response.data.models || [];
    } catch (error) {
      console.error('Failed to get running models:', error.message);
      return [];
    }
  }

  /**
   * Create embeddings for text
   */
  async createEmbeddings(modelName, text) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/embeddings`,
        {
          model: modelName,
          prompt: text
        },
        { timeout: 30000 }
      );

      return {
        embeddings: response.data.embedding,
        model: modelName
      };
    } catch (error) {
      console.error(`Failed to create embeddings with ${modelName}:`, error.message);
      throw new Error(`Failed to create embeddings: ${error.message}`);
    }
  }

  /**
   * Cancel all active streaming requests
   */
  cancelAllStreams() {
    for (const [streamId, stream] of this.activeStreams.entries()) {
      try {
        stream.data.destroy();
        this.activeStreams.delete(streamId);
      } catch (error) {
        console.warn(`Failed to cancel stream ${streamId}:`, error.message);
      }
    }
  }

  /**
   * Get resource usage statistics
   */
  getResourceStats() {
    return {
      loadedModels: Array.from(this.loadedModels.keys()),
      activeStreams: this.activeStreams.size,
      isAvailable: this.isAvailable
    };
  }
}

module.exports = OllamaClient;

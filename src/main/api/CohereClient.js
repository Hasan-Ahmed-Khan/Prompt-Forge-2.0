/**
 * CohereClient - Cohere API integration
 * Supports text generation and embeddings
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class CohereClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.cohere.ai/v1';
    this.timeout = options.timeout || 60000;
    this.defaultModel = options.defaultModel || 'command-a-03-2025';
    
    // Cost tracking (per 1M tokens) - Updated January 2025
    this.pricing = {
      // Latest Command A family (2025) - up to 256K tokens
      'command-a-03-2025': { input: 2.50, output: 10.00, contextWindow: 256000 }, // Text
      'command-a-vision-03-2025': { input: 2.50, output: 10.00, contextWindow: 256000 }, // Vision multimodality
      'command-a-reasoning-03-2025': { input: 2.50, output: 10.00, contextWindow: 256000 }, // Reasoning
      'command-a-translate-03-2025': { input: 2.50, output: 10.00, contextWindow: 256000 }, // Translation
      // Command R models (2024) - older Command R phased out
      'command-r-plus-08-2024': { input: 2.50, output: 10.00, contextWindow: 128000 },
      'command-r-08-2024': { input: 0.15, output: 0.60, contextWindow: 128000 },
      'command-r-plus-04-2024': { input: 2.50, output: 10.00, contextWindow: 128000 },
      'command-r-04-2024': { input: 0.15, output: 0.60, contextWindow: 128000 },
      // Legacy models
      'command': { input: 1.00, output: 2.00, contextWindow: 4096 },
      'command-light': { input: 0.30, output: 0.60, contextWindow: 4096 }
    };
    
    this.totalCost = 0;
    this.requestCount = 0;
  }

  /**
   * Set API key
   */
  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  /**
   * Get request headers
   */
  getHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Validate API key
   */
  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('Cohere API key not set');
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/check-api-key`,
        {},
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return {
        valid: response.data.valid || false
      };
    } catch (error) {
      if (error.response?.status === 401) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * List available models
   */
  async listModels() {
    return [
      {
        id: 'command-r-plus-08-2024',
        name: 'Command R+ (August 2024)',
        description: 'Latest most powerful model with enhanced RAG',
        contextWindow: 128000
      },
      {
        id: 'command-r-08-2024',
        name: 'Command R (August 2024)',
        description: 'Latest balanced model with fast RAG',
        contextWindow: 128000
      },
      {
        id: 'command-r-plus-04-2024',
        name: 'Command R+ (April 2024)',
        description: 'Previous generation powerful model',
        contextWindow: 128000
      },
      {
        id: 'command-r-04-2024',
        name: 'Command R (April 2024)',
        description: 'Previous generation balanced model',
        contextWindow: 128000
      },
      {
        id: 'command-r-plus',
        name: 'Command R+',
        description: 'Most powerful model for complex tasks',
        contextWindow: 128000
      },
      {
        id: 'command-r',
        name: 'Command R',
        description: 'Balanced performance and cost',
        contextWindow: 128000
      },
      {
        id: 'command',
        name: 'Command',
        description: 'General purpose model',
        contextWindow: 4096
      },
      {
        id: 'command-light',
        name: 'Command Light',
        description: 'Fast and cost-effective',
        contextWindow: 4096
      }
    ];
  }

  /**
   * Generate text content
   */
  async generate(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Cohere API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const maxTokens = options.maxTokens || 2048;

    try {
      const requestBody = {
        model,
        prompt,
        temperature,
        max_tokens: maxTokens,
        k: options.topK || 0,
        p: options.topP || 0.75,
        stop_sequences: options.stopSequences || []
      };

      const response = await axios.post(
        `${this.baseUrl}/generate`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const generation = response.data.generations[0];
      const meta = response.data.meta;

      // Estimate token usage
      const inputTokens = Math.ceil(prompt.length / 4);
      const outputTokens = Math.ceil(generation.text.length / 4);

      const cost = this.calculateCost(model, inputTokens, outputTokens);
      this.totalCost += cost;
      this.requestCount++;

      this.emit('generation-complete', {
        model,
        inputTokens,
        outputTokens,
        cost
      });

      return {
        text: generation.text,
        finishReason: generation.finish_reason,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + outputTokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[CohereClient] Generation failed:', error.message);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`Cohere API error: ${errorData.message || error.message}`);
      }
      
      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming
   */
  async generateStream(prompt, options = {}, onToken = null) {
    if (!this.apiKey) {
      throw new Error('Cohere API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const maxTokens = options.maxTokens || 2048;

    try {
      const requestBody = {
        model,
        prompt,
        temperature,
        max_tokens: maxTokens,
        k: options.topK || 0,
        p: options.topP || 0.75,
        stream: true
      };

      const response = await axios.post(
        `${this.baseUrl}/generate`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout,
          responseType: 'stream'
        }
      );

      let fullText = '';
      const inputTokens = Math.ceil(prompt.length / 4);
      let outputTokens = 0;

      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk) => {
          try {
            const data = JSON.parse(chunk.toString());
            
            if (data.text) {
              fullText += data.text;
              outputTokens++;
              
              if (onToken) {
                onToken(data.text);
              }
              
              this.emit('token', { text: data.text, model });
            }
          } catch (error) {
            console.error('[CohereClient] Stream parsing error:', error.message);
          }
        });

        response.data.on('end', () => {
          const cost = this.calculateCost(model, inputTokens, outputTokens);
          this.totalCost += cost;
          this.requestCount++;

          this.emit('generation-complete', {
            model,
            inputTokens,
            outputTokens,
            cost
          });

          resolve({
            text: fullText,
            usage: {
              promptTokens: inputTokens,
              completionTokens: outputTokens,
              totalTokens: inputTokens + outputTokens
            },
            cost,
            model
          });
        });

        response.data.on('error', (error) => {
          reject(new Error(`Stream error: ${error.message}`));
        });
      });
    } catch (error) {
      console.error('[CohereClient] Stream generation failed:', error.message);
      throw new Error(`Stream generation failed: ${error.message}`);
    }
  }

  /**
   * Chat with conversation context
   */
  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('Cohere API key not set');
    }

    const model = options.model || this.defaultModel;

    try {
      // Convert messages to Cohere format
      const chatHistory = messages.slice(0, -1).map(msg => ({
        role: msg.role === 'assistant' ? 'CHATBOT' : 'USER',
        message: msg.content
      }));

      const lastMessage = messages[messages.length - 1];

      const requestBody = {
        model,
        message: lastMessage.content,
        chat_history: chatHistory,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens || 2048
      };

      const response = await axios.post(
        `${this.baseUrl}/chat`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const inputTokens = Math.ceil(messages.map(m => m.content).join(' ').length / 4);
      const outputTokens = Math.ceil(response.data.text.length / 4);

      const cost = this.calculateCost(model, inputTokens, outputTokens);
      this.totalCost += cost;
      this.requestCount++;

      return {
        message: {
          role: 'assistant',
          content: response.data.text
        },
        finishReason: response.data.finish_reason,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + outputTokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[CohereClient] Chat failed:', error.message);
      
      // Enhanced error messages
      if (error.response) {
        const statusCode = error.response.status;
        const errorData = error.response.data;
        
        if (statusCode === 401) {
          throw new Error('Invalid Cohere API key. Please check your API key in Settings.');
        } else if (statusCode === 429) {
          throw new Error('Rate limit exceeded. Please try again later or upgrade your Cohere plan.');
        } else if (statusCode === 400) {
          throw new Error(`Bad request: ${errorData?.message || error.message}`);
        } else if (statusCode === 403) {
          throw new Error('Access forbidden. Your API key may not have access to this model.');
        } else {
          throw new Error(`Cohere API error (${statusCode}): ${errorData?.message || error.message}`);
        }
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error('Cannot connect to Cohere API. Please check your internet connection.');
      } else {
        throw new Error(`Chat failed: ${error.message}`);
      }
    }
  }

  /**
   * Calculate cost based on token usage
   */
  calculateCost(model, inputTokens, outputTokens) {
    const pricing = this.pricing[model] || this.pricing['command-r'];
    
    const inputCost = (inputTokens / 1000000) * pricing.input;
    const outputCost = (outputTokens / 1000000) * pricing.output;
    
    return inputCost + outputCost;
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(model, estimatedInputTokens, estimatedOutputTokens) {
    return this.calculateCost(model, estimatedInputTokens, estimatedOutputTokens);
  }

  /**
   * Get usage statistics
   */
  getUsageStats() {
    return {
      totalCost: this.totalCost,
      requestCount: this.requestCount,
      averageCostPerRequest: this.requestCount > 0 ? this.totalCost / this.requestCount : 0
    };
  }

  /**
   * Reset usage statistics
   */
  resetUsageStats() {
    this.totalCost = 0;
    this.requestCount = 0;
  }

  /**
   * Get pricing information
   */
  getPricing() {
    return { ...this.pricing };
  }
}

module.exports = CohereClient;

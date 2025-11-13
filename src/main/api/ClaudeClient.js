/**
 * ClaudeClient - Anthropic Claude API integration
 * Supports Claude 3 models with text and vision capabilities
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class ClaudeClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.anthropic.com/v1';
    this.timeout = options.timeout || 60000;
    this.defaultModel = options.defaultModel || 'claude-3-5-sonnet-20241022';
    this.apiVersion = options.apiVersion || '2023-06-01';
    this.toolUseEnabled = options.toolUseEnabled || false; // Tool use beta
    
    // Cost tracking (per 1M tokens) - Updated January 2025
    this.pricing = {
      // Claude 3 family (200K standard, up to 1M tokens enterprise/gated)
      'claude-3-opus': { input: 15.00, output: 75.00, contextWindow: 200000 },
      'claude-3-opus-20240229': { input: 15.00, output: 75.00, contextWindow: 200000 },
      'claude-3-sonnet': { input: 3.00, output: 15.00, contextWindow: 200000 },
      'claude-3-sonnet-20240229': { input: 3.00, output: 15.00, contextWindow: 200000 },
      'claude-3-5-sonnet-20241022': { input: 3.00, output: 15.00, contextWindow: 200000 },
      'claude-3-haiku': { input: 0.25, output: 1.25, contextWindow: 200000 },
      'claude-3-haiku-20240307': { input: 0.25, output: 1.25, contextWindow: 200000 },
      'claude-3-5-haiku-20241022': { input: 0.80, output: 4.00, contextWindow: 200000 },
      // Claude 2.x DEPRECATED - phased out
      'claude-2.1': { input: 8.00, output: 24.00, contextWindow: 100000 },
      'claude-2.0': { input: 8.00, output: 24.00, contextWindow: 100000 }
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
      'x-api-key': this.apiKey,
      'anthropic-version': this.apiVersion,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Validate API key
   */
  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('Claude API key not set');
    }

    try {
      // Claude doesn't have a models endpoint, so we test with a minimal request
      const response = await axios.post(
        `${this.baseUrl}/messages`,
        {
          model: this.defaultModel,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hi' }]
        },
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return {
        valid: true,
        model: this.defaultModel
      };
    } catch (error) {
      if (error.response?.status === 401) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * List available models (hardcoded as Claude doesn't provide a models endpoint)
   */
  async listModels() {
    return [
      {
        id: 'claude-3-5-sonnet-20241022',
        name: 'Claude 3.5 Sonnet',
        description: 'Most intelligent model with best performance',
        contextWindow: 200000,
        maxOutput: 8192
      },
      {
        id: 'claude-3-5-haiku-20241022',
        name: 'Claude 3.5 Haiku',
        description: 'Fastest and most compact model',
        contextWindow: 200000,
        maxOutput: 8192
      },
      {
        id: 'claude-3-opus-20240229',
        name: 'Claude 3 Opus',
        description: 'Most powerful model for complex tasks',
        contextWindow: 200000,
        maxOutput: 4096
      },
      {
        id: 'claude-3-sonnet-20240229',
        name: 'Claude 3 Sonnet',
        description: 'Balanced performance and speed',
        contextWindow: 200000,
        maxOutput: 4096
      },
      {
        id: 'claude-3-haiku-20240307',
        name: 'Claude 3 Haiku',
        description: 'Fast and cost-effective',
        contextWindow: 200000,
        maxOutput: 4096
      }
    ];
  }

  /**
   * Generate text content
   */
  async generate(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Claude API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 1.0;
    const topP = options.topP ?? 1.0;
    const topK = options.topK ?? null;
    const maxTokens = options.maxTokens || 4096;

    try {
      const messages = options.messages || [
        { role: 'user', content: prompt }
      ];

      const requestBody = {
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
        top_p: topP,
        stop_sequences: options.stopSequences || []
      };

      if (topK !== null) {
        requestBody.top_k = topK;
      }

      if (options.systemPrompt) {
        requestBody.system = options.systemPrompt;
      }

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const content = response.data.content[0];
      const usage = response.data.usage;

      // Calculate cost
      const cost = this.calculateCost(
        model,
        usage.input_tokens,
        usage.output_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      this.emit('generation-complete', {
        model,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        cost
      });

      return {
        text: content.text,
        stopReason: response.data.stop_reason,
        usage: {
          promptTokens: usage.input_tokens,
          completionTokens: usage.output_tokens,
          totalTokens: usage.input_tokens + usage.output_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[ClaudeClient] Generation failed:', error.message);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`Claude API error: ${errorData.error?.message || error.message}`);
      }
      
      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming
   */
  async generateStream(prompt, options = {}, onToken = null) {
    if (!this.apiKey) {
      throw new Error('Claude API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 1.0;
    const topP = options.topP ?? 1.0;
    const topK = options.topK ?? null;
    const maxTokens = options.maxTokens || 4096;

    try {
      const messages = options.messages || [
        { role: 'user', content: prompt }
      ];

      const requestBody = {
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
        top_p: topP,
        stream: true,
        stop_sequences: options.stopSequences || []
      };

      if (topK !== null) {
        requestBody.top_k = topK;
      }

      if (options.systemPrompt) {
        requestBody.system = options.systemPrompt;
      }

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout,
          responseType: 'stream'
        }
      );

      let fullText = '';
      let inputTokens = 0;
      let outputTokens = 0;

      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk) => {
          try {
            const lines = chunk.toString().split('\n').filter(line => line.trim());
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                
                if (data === '[DONE]') {
                  continue;
                }
                
                const parsed = JSON.parse(data);
                
                if (parsed.type === 'content_block_delta') {
                  const text = parsed.delta?.text;
                  if (text) {
                    fullText += text;
                    
                    if (onToken) {
                      onToken(text);
                    }
                    
                    this.emit('token', { text, model });
                  }
                } else if (parsed.type === 'message_start') {
                  inputTokens = parsed.message?.usage?.input_tokens || 0;
                } else if (parsed.type === 'message_delta') {
                  outputTokens = parsed.usage?.output_tokens || 0;
                }
              }
            }
          } catch (error) {
            console.error('[ClaudeClient] Stream parsing error:', error.message);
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
      console.error('[ClaudeClient] Stream generation failed:', error.message);
      throw new Error(`Stream generation failed: ${error.message}`);
    }
  }

  /**
   * Analyze image with Claude Vision
   */
  async analyzeImage(imageData, prompt = 'Describe this image in detail', options = {}) {
    if (!this.apiKey) {
      throw new Error('Claude API key not set');
    }

    const model = options.model || 'claude-3-5-sonnet-20241022';

    try {
      // Prepare image data
      let imageContent;
      
      if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
        // URL not supported by Claude, need to download first
        throw new Error('Claude does not support image URLs. Please provide base64 encoded image.');
      } else {
        // Base64 image
        let base64Data = imageData;
        let mediaType = options.mediaType || 'image/jpeg';
        
        if (imageData.startsWith('data:')) {
          const match = imageData.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            mediaType = match[1];
            base64Data = match[2];
          }
        }
        
        imageContent = {
          type: 'image',
          source: {
            type: 'base64',
            media_type: mediaType,
            data: base64Data
          }
        };
      }

      const messages = [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            imageContent
          ]
        }
      ];

      const requestBody = {
        model,
        messages,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature ?? 1.0
      };

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const content = response.data.content[0];
      const usage = response.data.usage;

      const cost = this.calculateCost(
        model,
        usage.input_tokens,
        usage.output_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        description: content.text,
        stopReason: response.data.stop_reason,
        usage: {
          promptTokens: usage.input_tokens,
          completionTokens: usage.output_tokens,
          totalTokens: usage.input_tokens + usage.output_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[ClaudeClient] Image analysis failed:', error.message);
      throw new Error(`Image analysis failed: ${error.message}`);
    }
  }

  /**
   * Chat with conversation context
   */
  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('Claude API key not set');
    }

    const model = options.model || this.defaultModel;

    try {
      const requestBody = {
        model,
        messages,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature ?? 1.0,
        top_p: options.topP ?? 1.0
      };

      if (options.topK !== null && options.topK !== undefined) {
        requestBody.top_k = options.topK;
      }

      if (options.systemPrompt) {
        requestBody.system = options.systemPrompt;
      }

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const content = response.data.content[0];
      const usage = response.data.usage;

      const cost = this.calculateCost(
        model,
        usage.input_tokens,
        usage.output_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        message: {
          role: 'assistant',
          content: content.text
        },
        stopReason: response.data.stop_reason,
        usage: {
          promptTokens: usage.input_tokens,
          completionTokens: usage.output_tokens,
          totalTokens: usage.input_tokens + usage.output_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[ClaudeClient] Chat failed:', error.message);
      
      // Enhanced error messages
      if (error.response) {
        const statusCode = error.response.status;
        const errorData = error.response.data;
        
        if (statusCode === 401) {
          throw new Error('Invalid Anthropic API key. Please check your API key in Settings.');
        } else if (statusCode === 429) {
          throw new Error('Rate limit exceeded. Please try again later or upgrade your Anthropic plan.');
        } else if (statusCode === 400) {
          throw new Error(`Bad request: ${errorData?.error?.message || error.message}`);
        } else if (statusCode === 403) {
          throw new Error('Access forbidden. Your API key may not have access to this model.');
        } else {
          throw new Error(`Claude API error (${statusCode}): ${errorData?.error?.message || error.message}`);
        }
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error('Cannot connect to Anthropic API. Please check your internet connection.');
      } else {
        throw new Error(`Chat failed: ${error.message}`);
      }
    }
  }

  /**
   * Calculate cost based on token usage
   */
  calculateCost(model, inputTokens, outputTokens) {
    const pricing = this.pricing[model] || this.pricing['claude-3-5-sonnet-20241022'];
    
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

module.exports = ClaudeClient;

/**
 * GeminiClient - Google Gemini API integration
 * Supports text generation, vision, and streaming
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class GeminiClient extends EventEmitter {
  constructor(options = {}) {
    super();

    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    this.timeout = options.timeout || 60000;
    this.defaultModel = options.defaultModel || 'gemini-2.5-flash';
    this.liveApiEnabled = options.liveApiEnabled || false; // Live API (voice/video)

    // Cost tracking (per 1M tokens) - Updated January 2025
    this.pricing = {
      // Latest Gemini 2.5 models (100K+ multimodal context)
      'gemini-2.5-pro': { input: 1.25, output: 5.00, contextWindow: 100000 },
      'gemini-2.5-flash': { input: 0.075, output: 0.30, contextWindow: 100000 },
      'gemini-2.5-flash-lite': { input: 0.04, output: 0.15, contextWindow: 100000 },
      // Gemini 1.5 models (still supported)
      'gemini-1.5-pro': { input: 1.25, output: 5.00, contextWindow: 100000 },
      'gemini-1.5-pro-002': { input: 1.25, output: 5.00, contextWindow: 100000 },
      'gemini-1.5-flash': { input: 0.075, output: 0.30, contextWindow: 100000 },
      'gemini-1.5-flash-002': { input: 0.075, output: 0.30, contextWindow: 100000 },
      'gemini-1.5-flash-8b': { input: 0.0375, output: 0.15, contextWindow: 100000 },
      // Flash preview image endpoints DEPRECATED (ending Oct 2025)
      // Legacy models (deprecated)
      'gemini-1.0-pro': { input: 0.50, output: 1.50, contextWindow: 32000 },
      'gemini-1.0-pro-vision': { input: 0.50, output: 1.50, contextWindow: 32000 }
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
   * Validate API key
   */
  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/models`,
        {
          params: { key: this.apiKey },
          timeout: 10000
        }
      );

      return {
        valid: true,
        models: response.data.models || []
      };
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * List available models
   */
  async listModels() {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/models`,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );

      return response.data.models.map(model => ({
        id: model.name.replace('models/', ''),
        name: model.displayName || model.name,
        description: model.description || '',
        supportedGenerationMethods: model.supportedGenerationMethods || [],
        inputTokenLimit: model.inputTokenLimit || 0,
        outputTokenLimit: model.outputTokenLimit || 0
      }));
    } catch (error) {
      console.error('[GeminiClient] Failed to list models:', error.message);
      throw new Error(`Failed to list models: ${error.message}`);
    }
  }

  /**
   * Generate text content
   */
  async generate(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const topP = options.topP ?? 0.95;
    const topK = options.topK ?? 40;
    const maxTokens = options.maxTokens || 2048;

    try {
      const requestBody = {
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature,
          topP,
          topK,
          maxOutputTokens: maxTokens,
          stopSequences: options.stopSequences || []
        }
      };

      if (options.systemInstruction) {
        requestBody.systemInstruction = {
          parts: [{ text: options.systemInstruction }]
        };
      }

      const response = await axios.post(
        `${this.baseUrl}/models/${model}:generateContent`,
        requestBody,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );

      const candidate = response.data.candidates?.[0];
      if (!candidate) {
        throw new Error('No response generated');
      }

      const text = candidate.content.parts.map(p => p.text).join('');
      const usage = response.data.usageMetadata || {};

      // Calculate cost
      const cost = this.calculateCost(
        model,
        usage.promptTokenCount || 0,
        usage.candidatesTokenCount || 0
      );

      this.totalCost += cost;
      this.requestCount++;

      this.emit('generation-complete', {
        model,
        inputTokens: usage.promptTokenCount,
        outputTokens: usage.candidatesTokenCount,
        cost
      });

      return {
        text,
        finishReason: candidate.finishReason,
        usage: {
          promptTokens: usage.promptTokenCount || 0,
          completionTokens: usage.candidatesTokenCount || 0,
          totalTokens: usage.totalTokenCount || 0
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[GeminiClient] Generation failed:', error.message);

      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`Gemini API error: ${errorData.error?.message || error.message}`);
      }

      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming
   */
  async generateStream(prompt, options = {}, onToken = null) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const topP = options.topP ?? 0.95;
    const topK = options.topK ?? 40;
    const maxTokens = options.maxTokens || 2048;

    try {
      const requestBody = {
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature,
          topP,
          topK,
          maxOutputTokens: maxTokens,
          stopSequences: options.stopSequences || []
        }
      };

      if (options.systemInstruction) {
        requestBody.systemInstruction = {
          parts: [{ text: options.systemInstruction }]
        };
      }

      const response = await axios.post(
        `${this.baseUrl}/models/${model}:streamGenerateContent`,
        requestBody,
        {
          params: { key: this.apiKey },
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
                const jsonStr = line.slice(6);
                const data = JSON.parse(jsonStr);

                const candidate = data.candidates?.[0];
                if (candidate) {
                  const text = candidate.content.parts.map(p => p.text).join('');
                  fullText += text;

                  if (onToken) {
                    onToken(text);
                  }

                  this.emit('token', { text, model });
                }

                if (data.usageMetadata) {
                  inputTokens = data.usageMetadata.promptTokenCount || 0;
                  outputTokens = data.usageMetadata.candidatesTokenCount || 0;
                }
              }
            }
          } catch (error) {
            console.error('[GeminiClient] Stream parsing error:', error.message);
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
      console.error('[GeminiClient] Stream generation failed:', error.message);
      throw new Error(`Stream generation failed: ${error.message}`);
    }
  }

  /**
   * Analyze image with vision capabilities
   */
  async analyzeImage(imageData, prompt = 'Describe this image in detail', options = {}) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    const model = options.model || 'gemini-1.5-flash';

    try {
      // Convert image data to base64 if needed
      let base64Data = imageData;
      let mimeType = options.mimeType || 'image/jpeg';

      if (Buffer.isBuffer(imageData)) {
        base64Data = imageData.toString('base64');
      } else if (imageData.startsWith('data:')) {
        const match = imageData.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          mimeType = match[1];
          base64Data = match[2];
        }
      }

      const requestBody = {
        contents: [{
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Data
              }
            }
          ]
        }],
        generationConfig: {
          temperature: options.temperature ?? 0.4,
          topP: options.topP ?? 0.95,
          topK: options.topK ?? 40,
          maxOutputTokens: options.maxTokens || 2048
        }
      };

      const response = await axios.post(
        `${this.baseUrl}/models/${model}:generateContent`,
        requestBody,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );

      const candidate = response.data.candidates?.[0];
      if (!candidate) {
        throw new Error('No response generated');
      }

      const text = candidate.content.parts.map(p => p.text).join('');
      const usage = response.data.usageMetadata || {};

      const cost = this.calculateCost(
        model,
        usage.promptTokenCount || 0,
        usage.candidatesTokenCount || 0
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        description: text,
        finishReason: candidate.finishReason,
        usage: {
          promptTokens: usage.promptTokenCount || 0,
          completionTokens: usage.candidatesTokenCount || 0,
          totalTokens: usage.totalTokenCount || 0
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[GeminiClient] Image analysis failed:', error.message);
      throw new Error(`Image analysis failed: ${error.message}`);
    }
  }

  /**
   * Chat with conversation context
   */
  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    const model = options.model || this.defaultModel;

    try {
      // Convert messages to Gemini format
      const contents = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const requestBody = {
        contents,
        generationConfig: {
          temperature: options.temperature ?? 0.7,
          topP: options.topP ?? 0.95,
          topK: options.topK ?? 40,
          maxOutputTokens: options.maxTokens || 2048
        }
      };

      if (options.systemInstruction) {
        requestBody.systemInstruction = {
          parts: [{ text: options.systemInstruction }]
        };
      }

      const response = await axios.post(
        `${this.baseUrl}/models/${model}:generateContent`,
        requestBody,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );

      const candidate = response.data.candidates?.[0];
      if (!candidate) {
        throw new Error('No response generated');
      }

      const text = candidate.content.parts.map(p => p.text).join('');
      const usage = response.data.usageMetadata || {};

      const cost = this.calculateCost(
        model,
        usage.promptTokenCount || 0,
        usage.candidatesTokenCount || 0
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        message: {
          role: 'assistant',
          content: text
        },
        finishReason: candidate.finishReason,
        usage: {
          promptTokens: usage.promptTokenCount || 0,
          completionTokens: usage.candidatesTokenCount || 0,
          totalTokens: usage.totalTokenCount || 0
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[GeminiClient] Chat failed:', error.message);
      
      // Enhanced error messages
      if (error.response) {
        const statusCode = error.response.status;
        const errorData = error.response.data;
        
        if (statusCode === 401 || statusCode === 403) {
          throw new Error('Invalid Gemini API key. Please check your API key in Settings.');
        } else if (statusCode === 429) {
          throw new Error('Rate limit exceeded. Please try again later.');
        } else if (statusCode === 400) {
          throw new Error(`Bad request: ${errorData?.error?.message || error.message}`);
        } else {
          throw new Error(`Gemini API error (${statusCode}): ${errorData?.error?.message || error.message}`);
        }
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error('Cannot connect to Gemini API. Please check your internet connection.');
      } else {
        throw new Error(`Chat failed: ${error.message}`);
      }
    }
  }

  /**
   * Calculate cost based on token usage
   */
  calculateCost(model, inputTokens, outputTokens) {
    const pricing = this.pricing[model] || this.pricing['gemini-1.5-flash'];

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

module.exports = GeminiClient;

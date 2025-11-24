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
    this.defaultModel = options.defaultModel || 'gemini-3-flash-preview';
    this.liveApiEnabled = options.liveApiEnabled || false; // Live API (voice/video)
    this.enableCaching = options.enableCaching !== false; // Enable by default

    // Cost tracking (per 1M tokens) - Updated November 2025
    this.pricing = {
      // Latest Gemini 3 models (November 2025)
      'gemini-3-pro-preview': { input: 1.25, output: 5.00, cached: 0.3125, contextWindow: 2000000 },
      'gemini-3-flash-preview': { input: 0.075, output: 0.30, cached: 0.01875, contextWindow: 2000000 },
      // Gemini 2.5 models (100K+ multimodal context)
      'gemini-2.5-pro': { input: 1.25, output: 5.00, cached: 0.3125, contextWindow: 100000 },
      'gemini-2.5-flash': { input: 0.075, output: 0.30, cached: 0.01875, contextWindow: 100000 },
      'gemini-2.5-flash-lite': { input: 0.04, output: 0.15, cached: 0.01, contextWindow: 100000 },
      // Gemini 1.5 models (still supported)
      'gemini-1.5-pro': { input: 1.25, output: 5.00, cached: 0.3125, contextWindow: 100000 },
      'gemini-1.5-pro-002': { input: 1.25, output: 5.00, cached: 0.3125, contextWindow: 100000 },
      'gemini-1.5-flash': { input: 0.075, output: 0.30, cached: 0.01875, contextWindow: 100000 },
      'gemini-1.5-flash-002': { input: 0.075, output: 0.30, cached: 0.01875, contextWindow: 100000 },
      'gemini-1.5-flash-8b': { input: 0.0375, output: 0.15, cached: 0.009375, contextWindow: 100000 },
      // Legacy models (deprecated - no caching)
      'gemini-1.0-pro': { input: 0.50, output: 1.50, cached: 0, contextWindow: 32000 },
      'gemini-1.0-pro-vision': { input: 0.50, output: 1.50, cached: 0, contextWindow: 32000 }
    };

    // Minimum token thresholds for implicit caching (per model)
    this.cachingThresholds = {
      'gemini-3-pro-preview': 2048,
      'gemini-3-flash-preview': 1024,
      'gemini-2.5-pro': 4096,
      'gemini-2.5-flash': 1024,
      'gemini-2.5-flash-lite': 1024,
      'gemini-1.5-pro': 4096,
      'gemini-1.5-pro-002': 4096,
      'gemini-1.5-flash': 1024,
      'gemini-1.5-flash-002': 1024,
      'gemini-1.5-flash-8b': 1024
    };

    // Explicit cache storage (conversationId -> cacheInfo)
    this.explicitCaches = new Map();

    // Cache statistics
    this.cacheStats = {
      hits: 0,
      misses: 0,
      tokensSaved: 0,
      costSaved: 0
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
   * Chat with conversation context (with intelligent caching)
   */
  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not set');
    }

    const model = options.model || this.defaultModel;
    const conversationId = options.conversationId || 'default';
    const useExplicitCache = this.enableCaching && options.useExplicitCache !== false;

    try {
      let cachedContentName = null;
      let contentsToSend = messages;

      // Attempt to use explicit caching for long conversations
      if (useExplicitCache && messages.length > 5) {
        const cacheResult = await this.manageExplicitCache(conversationId, model, messages, options);
        if (cacheResult.cached) {
          cachedContentName = cacheResult.cacheName;
          contentsToSend = cacheResult.recentMessages;
          console.log(`[GeminiClient] Using cached context: ${cachedContentName}`);
        }
      }

      // Convert messages to Gemini format
      const contents = contentsToSend.map(msg => ({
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

      // Add cached content reference if available
      if (cachedContentName) {
        requestBody.cachedContent = cachedContentName;
      }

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

      // Track cache hits from implicit or explicit caching
      const cachedTokens = usage.cachedContentTokenCount || 0;
      if (cachedTokens > 0) {
        this.cacheStats.hits++;
        this.cacheStats.tokensSaved += cachedTokens;
        const pricing = this.pricing[model] || this.pricing['gemini-1.5-flash'];
        const savedCost = (cachedTokens / 1000000) * (pricing.input - pricing.cached);
        this.cacheStats.costSaved += savedCost;
        console.log(`[GeminiClient] Cache hit! Saved ${cachedTokens} tokens ($${savedCost.toFixed(4)})`);
      } else {
        this.cacheStats.misses++;
      }

      const cost = this.calculateCostWithCache(
        model,
        usage.promptTokenCount || 0,
        usage.candidatesTokenCount || 0,
        cachedTokens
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
          totalTokens: usage.totalTokenCount || 0,
          cachedTokens: cachedTokens
        },
        cost,
        model,
        cacheUsed: cachedTokens > 0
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
   * Manage explicit cache for a conversation
   * Creates or updates cache for older messages, returns recent messages to send
   */
  async manageExplicitCache(conversationId, model, messages, options = {}) {
    const threshold = this.cachingThresholds[model] || 4096;
    const cacheWindow = options.cacheWindow || Math.floor(messages.length * 0.7); // Cache 70% of history

    // Don't cache if conversation is too short
    if (messages.length < 6 || cacheWindow < 3) {
      return { cached: false, recentMessages: messages };
    }

    try {
      const messagesToCache = messages.slice(0, cacheWindow);
      const recentMessages = messages.slice(cacheWindow);

      // Estimate tokens (rough: 4 chars ≈ 1 token)
      const estimatedTokens = messagesToCache.reduce((sum, msg) =>
        sum + Math.ceil(msg.content.length / 4), 0
      );

      // Only create cache if we meet minimum threshold
      if (estimatedTokens < threshold) {
        console.log(`[GeminiClient] Skipping cache: ${estimatedTokens} tokens < ${threshold} threshold`);
        return { cached: false, recentMessages: messages };
      }

      const cacheKey = `${conversationId}-${model}`;
      const existingCache = this.explicitCaches.get(cacheKey);

      // Check if we need to update or create cache
      const needsUpdate = !existingCache ||
        existingCache.messageCount !== messagesToCache.length ||
        Date.now() - existingCache.createdAt > 3600000; // 1 hour

      if (needsUpdate) {
        // Create new cache
        const cacheData = await this.createExplicitCache(model, messagesToCache, options);

        if (cacheData) {
          this.explicitCaches.set(cacheKey, {
            name: cacheData.name,
            messageCount: messagesToCache.length,
            createdAt: Date.now(),
            expiresAt: Date.now() + 3600000 // 1 hour TTL
          });

          console.log(`[GeminiClient] Created cache: ${cacheData.name} (${estimatedTokens} tokens)`);

          return {
            cached: true,
            cacheName: cacheData.name,
            recentMessages: recentMessages
          };
        }
      } else {
        // Use existing cache
        return {
          cached: true,
          cacheName: existingCache.name,
          recentMessages: recentMessages
        };
      }
    } catch (error) {
      console.error('[GeminiClient] Cache management failed:', error.message);
    }

    // Fallback: no caching
    return { cached: false, recentMessages: messages };
  }

  /**
   * Create explicit cache via Gemini API
   */
  async createExplicitCache(model, messages, options = {}) {
    try {
      const contents = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const cacheBody = {
        model: `models/${model}`,
        contents: contents,
        ttl: options.cacheTTL || '3600s' // 1 hour default
      };

      if (options.systemInstruction) {
        cacheBody.systemInstruction = {
          parts: [{ text: options.systemInstruction }]
        };
      }

      const response = await axios.post(
        `${this.baseUrl}/cachedContents`,
        cacheBody,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );

      return {
        name: response.data.name,
        expireTime: response.data.expireTime
      };
    } catch (error) {
      console.error('[GeminiClient] Failed to create cache:', error.message);
      return null;
    }
  }

  /**
   * Delete explicit cache
   */
  async deleteExplicitCache(cacheName) {
    try {
      await axios.delete(
        `${this.baseUrl}/${cacheName}`,
        {
          params: { key: this.apiKey },
          timeout: this.timeout
        }
      );
      console.log(`[GeminiClient] Deleted cache: ${cacheName}`);
      return true;
    } catch (error) {
      console.error('[GeminiClient] Failed to delete cache:', error.message);
      return false;
    }
  }

  /**
   * Clear all cached content for a conversation
   */
  async clearConversationCache(conversationId, model = null) {
    const cacheKey = model ? `${conversationId}-${model}` : null;

    if (cacheKey && this.explicitCaches.has(cacheKey)) {
      const cache = this.explicitCaches.get(cacheKey);
      await this.deleteExplicitCache(cache.name);
      this.explicitCaches.delete(cacheKey);
    } else if (!model) {
      // Clear all caches for this conversation
      const keysToDelete = [];
      for (const [key, cache] of this.explicitCaches.entries()) {
        if (key.startsWith(conversationId)) {
          await this.deleteExplicitCache(cache.name);
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => this.explicitCaches.delete(key));
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      ...this.cacheStats,
      activeCaches: this.explicitCaches.size,
      hitRate: this.cacheStats.hits + this.cacheStats.misses > 0
        ? (this.cacheStats.hits / (this.cacheStats.hits + this.cacheStats.misses)) * 100
        : 0
    };
  }

  /**
   * Calculate cost with cache consideration
   */
  calculateCostWithCache(model, inputTokens, outputTokens, cachedTokens = 0) {
    const pricing = this.pricing[model] || this.pricing['gemini-1.5-flash'];

    // Cached tokens are charged at 75% discount
    const cachedCost = (cachedTokens / 1000000) * pricing.cached;

    // Regular input tokens (non-cached)
    const regularInputTokens = Math.max(0, inputTokens - cachedTokens);
    const inputCost = (regularInputTokens / 1000000) * pricing.input;

    // Output tokens
    const outputCost = (outputTokens / 1000000) * pricing.output;

    return cachedCost + inputCost + outputCost;
  }

  /**
   * Calculate cost based on token usage (legacy method, kept for compatibility)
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

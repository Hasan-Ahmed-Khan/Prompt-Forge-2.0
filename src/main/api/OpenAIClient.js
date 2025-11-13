/**
 * OpenAIClient - OpenAI API integration
 * Supports GPT-4, DALL-E, Whisper, and TTS
 */

const axios = require('axios');
const { EventEmitter } = require('events');
const FormData = require('form-data');
const fs = require('fs');

class OpenAIClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.openai.com/v1';
    this.timeout = options.timeout || 60000;
    this.defaultModel = options.defaultModel || 'gpt-4o-mini';
    this.realtimeEnabled = options.realtimeEnabled || false; // Realtime API (WebRTC/WebSocket)
    this.organization = options.organization || null;
    
    // Cost tracking (per 1M tokens for text, per image/minute for media)
    // Updated: January 2025
    this.pricing = {
      // Latest Text models (2025)
      'gpt-5': { input: 10.00, output: 30.00 }, // 2025 release
      'gpt-5-instant': { input: 5.00, output: 15.00 },
      'gpt-4.1': { input: 5.00, output: 15.00 }, // GPT-4.1 family
      'gpt-4.1-nano': { input: 2.00, output: 8.00 },
      'gpt-4o': { input: 2.50, output: 10.00 },
      'gpt-4o-mini': { input: 0.150, output: 0.600 },
      'gpt-4o-mini-realtime': { input: 0.150, output: 0.600, audioPerMinute: 0.06 }, // Realtime API
      'o1': { input: 15.00, output: 60.00 },
      'o1-mini': { input: 3.00, output: 12.00 },
      'o1-preview': { input: 15.00, output: 60.00 },
      'gpt-4-turbo': { input: 10.00, output: 30.00 },
      'gpt-4': { input: 30.00, output: 60.00 },
      // GPT-3.5 DEPRECATED - retired
      // Image models (per image)
      'dall-e-3': { '1024x1024': 0.040, '1024x1792': 0.080, '1792x1024': 0.080 },
      'dall-e-2': { '1024x1024': 0.020, '512x512': 0.018, '256x256': 0.016 },
      // Audio models
      'whisper-1': { perMinute: 0.006 },
      'tts-1': { per1MChars: 15.00 },
      'tts-1-hd': { per1MChars: 30.00 }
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
   * Set organization ID
   */
  setOrganization(organization) {
    this.organization = organization;
  }

  /**
   * Get request headers
   */
  getHeaders() {
    const headers = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    };
    
    if (this.organization) {
      headers['OpenAI-Organization'] = this.organization;
    }
    
    return headers;
  }

  /**
   * Validate API key
   */
  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/models`,
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return {
        valid: true,
        models: response.data.data || []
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
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/models`,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      return response.data.data.map(model => ({
        id: model.id,
        created: model.created,
        ownedBy: model.owned_by
      }));
    } catch (error) {
      console.error('[OpenAIClient] Failed to list models:', error.message);
      throw new Error(`Failed to list models: ${error.message}`);
    }
  }

  /**
   * Generate text content
   */
  async generate(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const topP = options.topP ?? 1.0;
    const maxTokens = options.maxTokens || 2048;

    try {
      const messages = options.messages || [
        { role: 'user', content: prompt }
      ];

      if (options.systemPrompt) {
        messages.unshift({ role: 'system', content: options.systemPrompt });
      }

      const requestBody = {
        model,
        messages,
        temperature,
        top_p: topP,
        max_tokens: maxTokens,
        n: options.n || 1,
        stop: options.stop || null,
        presence_penalty: options.presencePenalty ?? 0,
        frequency_penalty: options.frequencyPenalty ?? 0
      };

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const choice = response.data.choices[0];
      const usage = response.data.usage;

      // Calculate cost
      const cost = this.calculateTextCost(
        model,
        usage.prompt_tokens,
        usage.completion_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      this.emit('generation-complete', {
        model,
        inputTokens: usage.prompt_tokens,
        outputTokens: usage.completion_tokens,
        cost
      });

      return {
        text: choice.message.content,
        finishReason: choice.finish_reason,
        usage: {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[OpenAIClient] Generation failed:', error.message);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`OpenAI API error: ${errorData.error?.message || error.message}`);
      }
      
      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Generate text with streaming
   */
  async generateStream(prompt, options = {}, onToken = null) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || this.defaultModel;
    const temperature = options.temperature ?? 0.7;
    const topP = options.topP ?? 1.0;
    const maxTokens = options.maxTokens || 2048;

    try {
      const messages = options.messages || [
        { role: 'user', content: prompt }
      ];

      if (options.systemPrompt) {
        messages.unshift({ role: 'system', content: options.systemPrompt });
      }

      const requestBody = {
        model,
        messages,
        temperature,
        top_p: topP,
        max_tokens: maxTokens,
        stream: true,
        n: 1,
        stop: options.stop || null
      };

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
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
                const delta = parsed.choices[0]?.delta;
                
                if (delta?.content) {
                  fullText += delta.content;
                  outputTokens++; // Approximate
                  
                  if (onToken) {
                    onToken(delta.content);
                  }
                  
                  this.emit('token', { text: delta.content, model });
                }
              }
            }
          } catch (error) {
            console.error('[OpenAIClient] Stream parsing error:', error.message);
          }
        });

        response.data.on('end', () => {
          // Estimate input tokens (rough approximation)
          inputTokens = Math.ceil(prompt.length / 4);
          
          const cost = this.calculateTextCost(model, inputTokens, outputTokens);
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
      console.error('[OpenAIClient] Stream generation failed:', error.message);
      throw new Error(`Stream generation failed: ${error.message}`);
    }
  }

  /**
   * Analyze image with GPT-4V
   */
  async analyzeImage(imageData, prompt = 'Describe this image in detail', options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || 'gpt-4o';

    try {
      // Prepare image URL or base64
      let imageUrl;
      if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
        imageUrl = { url: imageData };
      } else {
        // Assume base64
        let base64Data = imageData;
        if (!imageData.startsWith('data:')) {
          base64Data = `data:image/jpeg;base64,${imageData}`;
        }
        imageUrl = { url: base64Data };
      }

      const messages = [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: imageUrl }
          ]
        }
      ];

      const requestBody = {
        model,
        messages,
        max_tokens: options.maxTokens || 2048,
        temperature: options.temperature ?? 0.4
      };

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const choice = response.data.choices[0];
      const usage = response.data.usage;

      const cost = this.calculateTextCost(
        model,
        usage.prompt_tokens,
        usage.completion_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        description: choice.message.content,
        finishReason: choice.finish_reason,
        usage: {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[OpenAIClient] Image analysis failed:', error.message);
      throw new Error(`Image analysis failed: ${error.message}`);
    }
  }

  /**
   * Generate image with DALL-E
   */
  async generateImage(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || 'dall-e-3';
    const size = options.size || '1024x1024';
    const quality = options.quality || 'standard';
    const n = options.n || 1;

    try {
      const requestBody = {
        model,
        prompt,
        n,
        size,
        quality,
        response_format: options.responseFormat || 'url'
      };

      if (options.style) {
        requestBody.style = options.style; // 'vivid' or 'natural'
      }

      const response = await axios.post(
        `${this.baseUrl}/images/generations`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const images = response.data.data;
      const cost = this.calculateImageCost(model, size, n);

      this.totalCost += cost;
      this.requestCount++;

      this.emit('image-generated', {
        model,
        size,
        count: n,
        cost
      });

      return {
        images: images.map(img => ({
          url: img.url,
          b64_json: img.b64_json,
          revised_prompt: img.revised_prompt
        })),
        cost,
        model
      };
    } catch (error) {
      console.error('[OpenAIClient] Image generation failed:', error.message);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`OpenAI API error: ${errorData.error?.message || error.message}`);
      }
      
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  /**
   * Transcribe audio with Whisper
   */
  async transcribeAudio(audioFilePath, options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(audioFilePath));
      formData.append('model', options.model || 'whisper-1');
      
      if (options.language) {
        formData.append('language', options.language);
      }
      
      if (options.prompt) {
        formData.append('prompt', options.prompt);
      }
      
      formData.append('response_format', options.responseFormat || 'json');
      
      if (options.temperature !== undefined) {
        formData.append('temperature', options.temperature);
      }

      const response = await axios.post(
        `${this.baseUrl}/audio/transcriptions`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders()
          },
          timeout: this.timeout
        }
      );

      // Estimate cost based on audio duration (rough approximation)
      const cost = 0.006; // Per minute, we'd need actual duration
      this.totalCost += cost;
      this.requestCount++;

      return {
        text: response.data.text,
        language: response.data.language,
        duration: response.data.duration,
        segments: response.data.segments,
        cost,
        model: 'whisper-1'
      };
    } catch (error) {
      console.error('[OpenAIClient] Audio transcription failed:', error.message);
      throw new Error(`Audio transcription failed: ${error.message}`);
    }
  }

  /**
   * Generate speech with TTS
   */
  async generateSpeech(text, options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || 'tts-1';
    const voice = options.voice || 'alloy'; // alloy, echo, fable, onyx, nova, shimmer

    try {
      const requestBody = {
        model,
        input: text,
        voice,
        response_format: options.responseFormat || 'mp3',
        speed: options.speed || 1.0
      };

      const response = await axios.post(
        `${this.baseUrl}/audio/speech`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout,
          responseType: 'arraybuffer'
        }
      );

      const cost = this.calculateTTSCost(model, text.length);
      this.totalCost += cost;
      this.requestCount++;

      this.emit('speech-generated', {
        model,
        voice,
        textLength: text.length,
        cost
      });

      return {
        audio: Buffer.from(response.data),
        format: options.responseFormat || 'mp3',
        cost,
        model
      };
    } catch (error) {
      console.error('[OpenAIClient] Speech generation failed:', error.message);
      throw new Error(`Speech generation failed: ${error.message}`);
    }
  }

  /**
   * Chat with conversation context
   */
  async chat(messages, options = {}) {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not set');
    }

    const model = options.model || this.defaultModel;

    try {
      const requestBody = {
        model,
        messages,
        temperature: options.temperature ?? 0.7,
        top_p: options.topP ?? 1.0,
        max_tokens: options.maxTokens || 2048,
        presence_penalty: options.presencePenalty ?? 0,
        frequency_penalty: options.frequencyPenalty ?? 0
      };

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const choice = response.data.choices[0];
      const usage = response.data.usage;

      const cost = this.calculateTextCost(
        model,
        usage.prompt_tokens,
        usage.completion_tokens
      );

      this.totalCost += cost;
      this.requestCount++;

      return {
        message: {
          role: 'assistant',
          content: choice.message.content
        },
        finishReason: choice.finish_reason,
        usage: {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens
        },
        cost,
        model
      };
    } catch (error) {
      console.error('[OpenAIClient] Chat failed:', error.message);
      
      // Enhanced error messages
      if (error.response) {
        const statusCode = error.response.status;
        const errorData = error.response.data;
        
        if (statusCode === 401) {
          throw new Error('Invalid OpenAI API key. Please check your API key in Settings.');
        } else if (statusCode === 429) {
          throw new Error('Rate limit exceeded. Please try again later or check your OpenAI plan.');
        } else if (statusCode === 400) {
          throw new Error(`Bad request: ${errorData?.error?.message || error.message}`);
        } else if (statusCode === 403) {
          throw new Error('Access forbidden. Your API key may not have access to this model.');
        } else {
          throw new Error(`OpenAI API error (${statusCode}): ${errorData?.error?.message || error.message}`);
        }
      } else if (error.code === 'ECONNREFUSED') {
        throw new Error('Cannot connect to OpenAI API. Please check your internet connection.');
      } else {
        throw new Error(`Chat failed: ${error.message}`);
      }
    }
  }

  /**
   * Calculate text generation cost
   */
  calculateTextCost(model, inputTokens, outputTokens) {
    const pricing = this.pricing[model] || this.pricing['gpt-4o-mini'];
    
    const inputCost = (inputTokens / 1000000) * pricing.input;
    const outputCost = (outputTokens / 1000000) * pricing.output;
    
    return inputCost + outputCost;
  }

  /**
   * Calculate image generation cost
   */
  calculateImageCost(model, size, count = 1) {
    const pricing = this.pricing[model];
    if (!pricing) return 0;
    
    const pricePerImage = pricing[size] || pricing['1024x1024'];
    return pricePerImage * count;
  }

  /**
   * Calculate TTS cost
   */
  calculateTTSCost(model, characterCount) {
    const pricing = this.pricing[model];
    if (!pricing) return 0;
    
    return (characterCount / 1000000) * pricing.per1MChars;
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(type, model, params) {
    switch (type) {
      case 'text':
        return this.calculateTextCost(model, params.inputTokens, params.outputTokens);
      case 'image':
        return this.calculateImageCost(model, params.size, params.count);
      case 'tts':
        return this.calculateTTSCost(model, params.characterCount);
      default:
        return 0;
    }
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

module.exports = OpenAIClient;

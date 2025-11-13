/**
 * StabilityAIClient - Stability AI API integration
 * Supports image generation with Stable Diffusion models
 */

const axios = require('axios');
const { EventEmitter } = require('events');
const FormData = require('form-data');

class StabilityAIClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.stability.ai/v1';
    this.timeout = options.timeout || 120000; // Longer timeout for image generation
    this.defaultEngine = options.defaultEngine || 'stable-diffusion-xl-1024-v1-0';
    
    // Cost tracking (per image) - Updated January 2025 (pricing updated Aug 2025)
    this.pricing = {
      // SDXL models (current generation)
      'stable-diffusion-xl-1024-v1-0': 0.040,
      'sdxl-1.0': 0.040,
      'sdxl-turbo': 0.040, // SDXL Turbo for near real-time generation
      'stable-diffusion-xl-turbo': 0.040,
      'stable-diffusion-xl-beta-v2-2-2': 0.040,
      // SD 3.5 models (if available)
      'stable-diffusion-3-5-large': 0.065,
      'stable-diffusion-3-5-large-turbo': 0.040,
      'sd3-5-large': 0.065,
      'sd3-5-large-turbo': 0.040,
      // SD 3 models
      'stable-diffusion-3-large': 0.065,
      'stable-diffusion-3-large-turbo': 0.040,
      'stable-diffusion-3-medium': 0.035,
      'sd3-large': 0.065,
      'sd3-large-turbo': 0.040,
      'sd3-medium': 0.035,
      'sd3-turbo': 0.040,
      // Older SD models RETIRED
      // 'stable-diffusion-v1-6': DEPRECATED,
      // 'stable-diffusion-512-v2-1': DEPRECATED,
      // 'stable-diffusion-v2-1': DEPRECATED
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
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  /**
   * Validate API key
   */
  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/user/account`,
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return {
        valid: true,
        credits: response.data.credits
      };
    } catch (error) {
      if (error.response?.status === 401) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * List available engines
   */
  async listEngines() {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/engines/list`,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      return response.data.map(engine => ({
        id: engine.id,
        name: engine.name,
        description: engine.description,
        type: engine.type
      }));
    } catch (error) {
      console.error('[StabilityAIClient] Failed to list engines:', error.message);
      throw new Error(`Failed to list engines: ${error.message}`);
    }
  }

  /**
   * Generate image from text
   */
  async generateImage(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    const engine = options.engine || this.defaultEngine;
    const width = options.width || 1024;
    const height = options.height || 1024;
    const steps = options.steps || 30;
    const cfgScale = options.cfgScale || 7;
    const samples = options.samples || 1;

    try {
      const requestBody = {
        text_prompts: [
          {
            text: prompt,
            weight: 1
          }
        ],
        cfg_scale: cfgScale,
        height,
        width,
        steps,
        samples
      };

      if (options.negativePrompt) {
        requestBody.text_prompts.push({
          text: options.negativePrompt,
          weight: -1
        });
      }

      if (options.seed !== undefined) {
        requestBody.seed = options.seed;
      }

      if (options.sampler) {
        requestBody.sampler = options.sampler;
      }

      if (options.stylePreset) {
        requestBody.style_preset = options.stylePreset;
      }

      const response = await axios.post(
        `${this.baseUrl}/generation/${engine}/text-to-image`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const artifacts = response.data.artifacts;
      const cost = this.calculateImageCost(engine, samples);

      this.totalCost += cost;
      this.requestCount++;

      this.emit('image-generated', {
        engine,
        count: samples,
        cost
      });

      return {
        images: artifacts.map(artifact => ({
          base64: artifact.base64,
          seed: artifact.seed,
          finishReason: artifact.finishReason
        })),
        cost,
        engine
      };
    } catch (error) {
      console.error('[StabilityAIClient] Image generation failed:', error.message);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        throw new Error(`Stability AI error: ${errorData.message || error.message}`);
      }
      
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  /**
   * Generate image from image (img2img)
   */
  async imageToImage(initImage, prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    const engine = options.engine || this.defaultEngine;
    const steps = options.steps || 30;
    const cfgScale = options.cfgScale || 7;
    const imageStrength = options.imageStrength || 0.35;

    try {
      const formData = new FormData();
      formData.append('init_image', initImage);
      formData.append('init_image_mode', 'IMAGE_STRENGTH');
      formData.append('image_strength', imageStrength);
      formData.append('text_prompts[0][text]', prompt);
      formData.append('text_prompts[0][weight]', 1);
      formData.append('cfg_scale', cfgScale);
      formData.append('steps', steps);
      formData.append('samples', options.samples || 1);

      if (options.negativePrompt) {
        formData.append('text_prompts[1][text]', options.negativePrompt);
        formData.append('text_prompts[1][weight]', -1);
      }

      if (options.seed !== undefined) {
        formData.append('seed', options.seed);
      }

      const response = await axios.post(
        `${this.baseUrl}/generation/${engine}/image-to-image`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders()
          },
          timeout: this.timeout
        }
      );

      const artifacts = response.data.artifacts;
      const cost = this.calculateImageCost(engine, options.samples || 1);

      this.totalCost += cost;
      this.requestCount++;

      return {
        images: artifacts.map(artifact => ({
          base64: artifact.base64,
          seed: artifact.seed,
          finishReason: artifact.finishReason
        })),
        cost,
        engine
      };
    } catch (error) {
      console.error('[StabilityAIClient] Image-to-image failed:', error.message);
      throw new Error(`Image-to-image failed: ${error.message}`);
    }
  }

  /**
   * Upscale image
   */
  async upscaleImage(image, options = {}) {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    const engine = options.engine || 'esrgan-v1-x2plus';

    try {
      const formData = new FormData();
      formData.append('image', image);
      
      if (options.width) {
        formData.append('width', options.width);
      }
      
      if (options.height) {
        formData.append('height', options.height);
      }

      const response = await axios.post(
        `${this.baseUrl}/generation/${engine}/image-to-image/upscale`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders()
          },
          timeout: this.timeout
        }
      );

      const artifact = response.data.artifacts[0];
      const cost = 0.020; // Fixed cost for upscaling

      this.totalCost += cost;
      this.requestCount++;

      return {
        image: {
          base64: artifact.base64,
          finishReason: artifact.finishReason
        },
        cost,
        engine
      };
    } catch (error) {
      console.error('[StabilityAIClient] Image upscale failed:', error.message);
      throw new Error(`Image upscale failed: ${error.message}`);
    }
  }

  /**
   * Get account balance
   */
  async getBalance() {
    if (!this.apiKey) {
      throw new Error('Stability AI API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/user/balance`,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      return {
        credits: response.data.credits
      };
    } catch (error) {
      console.error('[StabilityAIClient] Failed to get balance:', error.message);
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  }

  /**
   * Calculate image generation cost
   */
  calculateImageCost(engine, count = 1) {
    const pricePerImage = this.pricing[engine] || this.pricing['stable-diffusion-xl-1024-v1-0'];
    return pricePerImage * count;
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(engine, imageCount) {
    return this.calculateImageCost(engine, imageCount);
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

module.exports = StabilityAIClient;

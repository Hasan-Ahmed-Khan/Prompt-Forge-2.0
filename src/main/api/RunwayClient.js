/**
 * RunwayClient - Runway ML API integration
 * Supports Gen-3 Alpha cinematic video generation
 * Updated: January 2025
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class RunwayClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.runwayml.com/v1';
    this.timeout = options.timeout || 300000; // 5 min for video generation
    this.defaultModel = options.defaultModel || 'gen3a_turbo';
    
    // Cost tracking (per second of video)
    this.pricing = {
      'gen3a_turbo': { perSecond: 0.05 }, // Gen-3 Alpha Turbo
      'gen-3-alpha': { perSecond: 0.10 }, // Gen-3 Alpha standard
      'gen-2': { perSecond: 0.05 } // Gen-2 (legacy)
    };
    
    this.totalCost = 0;
    this.requestCount = 0;
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  getHeaders() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    };
  }

  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('Runway API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/account`,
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
   * Generate video from text
   */
  async generateVideo(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('Runway API key not set');
    }

    const model = options.model || this.defaultModel;
    const duration = options.duration || 5; // seconds
    const resolution = options.resolution || '1280x768';

    try {
      const requestBody = {
        model,
        prompt,
        duration,
        resolution,
        seed: options.seed || Math.floor(Math.random() * 1000000)
      };

      const response = await axios.post(
        `${this.baseUrl}/generate`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      const cost = this.calculateCost(model, duration);
      this.totalCost += cost;
      this.requestCount++;

      this.emit('video-generated', {
        model,
        duration,
        cost
      });

      return {
        videoUrl: response.data.video_url,
        taskId: response.data.task_id,
        duration,
        cost,
        model
      };
    } catch (error) {
      console.error('[RunwayClient] Video generation failed:', error.message);
      throw new Error(`Video generation failed: ${error.message}`);
    }
  }

  calculateCost(model, duration) {
    const pricing = this.pricing[model] || this.pricing['gen3a_turbo'];
    return duration * pricing.perSecond;
  }

  getUsageStats() {
    return {
      totalCost: this.totalCost,
      requestCount: this.requestCount,
      averageCostPerRequest: this.requestCount > 0 ? this.totalCost / this.requestCount : 0
    };
  }

  resetUsageStats() {
    this.totalCost = 0;
    this.requestCount = 0;
  }

  getPricing() {
    return { ...this.pricing };
  }
}

module.exports = RunwayClient;

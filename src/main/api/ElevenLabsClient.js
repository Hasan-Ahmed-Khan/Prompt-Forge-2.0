/**
 * ElevenLabsClient - ElevenLabs API integration
 * Supports voice cloning & multilingual TTS
 * Updated: January 2025
 */

const axios = require('axios');
const { EventEmitter } = require('events');

class ElevenLabsClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiKey = options.apiKey || null;
    this.baseUrl = options.baseUrl || 'https://api.elevenlabs.io/v1';
    this.timeout = options.timeout || 60000;
    this.defaultVoice = options.defaultVoice || 'EXAVITQu4vr4xnSDxMaL'; // Sarah
    
    // Cost tracking (per character)
    this.pricing = {
      'free': { perCharacter: 0.0 }, // Free tier
      'starter': { perCharacter: 0.0003 }, // $0.30 per 1K chars
      'creator': { perCharacter: 0.00018 }, // $0.18 per 1K chars
      'pro': { perCharacter: 0.00011 }, // $0.11 per 1K chars
      'scale': { perCharacter: 0.00008 } // $0.08 per 1K chars
    };
    
    this.tier = options.tier || 'starter';
    this.totalCost = 0;
    this.requestCount = 0;
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  getHeaders() {
    return {
      'xi-api-key': this.apiKey,
      'Content-Type': 'application/json'
    };
  }

  async validateApiKey() {
    if (!this.apiKey) {
      throw new Error('ElevenLabs API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/user`,
        {
          headers: this.getHeaders(),
          timeout: 10000
        }
      );
      
      return {
        valid: true,
        subscription: response.data.subscription
      };
    } catch (error) {
      if (error.response?.status === 401) {
        return { valid: false, error: 'Invalid API key' };
      }
      throw new Error(`API key validation failed: ${error.message}`);
    }
  }

  /**
   * List available voices
   */
  async listVoices() {
    if (!this.apiKey) {
      throw new Error('ElevenLabs API key not set');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/voices`,
        {
          headers: this.getHeaders(),
          timeout: this.timeout
        }
      );

      return response.data.voices.map(voice => ({
        id: voice.voice_id,
        name: voice.name,
        category: voice.category,
        labels: voice.labels
      }));
    } catch (error) {
      console.error('[ElevenLabsClient] Failed to list voices:', error.message);
      throw new Error(`Failed to list voices: ${error.message}`);
    }
  }

  /**
   * Generate speech from text
   */
  async generateSpeech(text, options = {}) {
    if (!this.apiKey) {
      throw new Error('ElevenLabs API key not set');
    }

    const voiceId = options.voiceId || this.defaultVoice;
    const modelId = options.modelId || 'eleven_multilingual_v2';

    try {
      const requestBody = {
        text,
        model_id: modelId,
        voice_settings: {
          stability: options.stability || 0.5,
          similarity_boost: options.similarityBoost || 0.75,
          style: options.style || 0,
          use_speaker_boost: options.useSpeakerBoost || true
        }
      };

      const response = await axios.post(
        `${this.baseUrl}/text-to-speech/${voiceId}`,
        requestBody,
        {
          headers: this.getHeaders(),
          timeout: this.timeout,
          responseType: 'arraybuffer'
        }
      );

      const cost = this.calculateCost(text.length);
      this.totalCost += cost;
      this.requestCount++;

      this.emit('speech-generated', {
        voiceId,
        textLength: text.length,
        cost
      });

      return {
        audio: Buffer.from(response.data),
        format: 'mp3',
        cost,
        voiceId
      };
    } catch (error) {
      console.error('[ElevenLabsClient] Speech generation failed:', error.message);
      throw new Error(`Speech generation failed: ${error.message}`);
    }
  }

  /**
   * Clone a voice
   */
  async cloneVoice(name, audioFiles, options = {}) {
    if (!this.apiKey) {
      throw new Error('ElevenLabs API key not set');
    }

    try {
      const formData = new FormData();
      formData.append('name', name);
      
      if (options.description) {
        formData.append('description', options.description);
      }

      audioFiles.forEach((file, index) => {
        formData.append('files', file);
      });

      const response = await axios.post(
        `${this.baseUrl}/voices/add`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders()
          },
          timeout: this.timeout
        }
      );

      return {
        voiceId: response.data.voice_id,
        name: response.data.name
      };
    } catch (error) {
      console.error('[ElevenLabsClient] Voice cloning failed:', error.message);
      throw new Error(`Voice cloning failed: ${error.message}`);
    }
  }

  calculateCost(characterCount) {
    const pricing = this.pricing[this.tier] || this.pricing['starter'];
    return characterCount * pricing.perCharacter;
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

module.exports = ElevenLabsClient;

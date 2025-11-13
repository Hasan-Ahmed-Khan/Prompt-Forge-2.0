const axios = require('axios');
const { EventEmitter } = require('events');
const LocalLLMBackend = require('./LocalLLMBackend');

/**
 * LLM Service - Handles local LLM inference for prompt classification
 * Supports Ollama, HuggingFace, and fallback to rule-based classification
 */
class LLMService extends EventEmitter {
  constructor(options = {}) {
    super();
    
    // Legacy Ollama support
    this.ollamaUrl = options.ollamaUrl || 'http://localhost:11434';
    this.defaultModel = options.defaultModel || 'llama3.2:3b';
    this.timeout = options.timeout || 30000;
    this.fallbackToRules = options.fallbackToRules !== false;
    this.isAvailable = false;
    
    // New unified backend
    this.backend = new LocalLLMBackend({
      ollamaUrl: this.ollamaUrl,
      timeout: this.timeout,
      huggingFaceToken: options.huggingFaceToken,
      cacheDir: options.cacheDir,
      pythonPath: options.pythonPath
    });
    
    // Forward events from backend
    this.backend.on('token', (data) => this.emit('token', data));
    this.backend.on('model-loaded', (data) => this.emit('model-loaded', data));
    this.backend.on('model-unloaded', (data) => this.emit('model-unloaded', data));
  }

  /**
   * Initialize the LLM service and check availability
   */
  async initialize() {
    try {
      const hasBackend = await this.backend.initialize();
      
      if (hasBackend) {
        console.log('LLM Service initialized with unified backend');
        this.isAvailable = true;
        
        // Try to find a suitable default model
        const models = await this.backend.listModels();
        if (models.length > 0) {
          // Prefer models with 'llama' in the name
          const llamaModel = models.find(m => m.name.toLowerCase().includes('llama'));
          if (llamaModel) {
            this.defaultModel = llamaModel.name;
          } else {
            this.defaultModel = models[0].name;
          }
          console.log(`Using default model: ${this.defaultModel}`);
        }
        
        return true;
      } else {
        throw new Error('No LLM backends available');
      }
    } catch (error) {
      console.warn('LLM backends not available, using rule-based classification:', error.message);
      this.isAvailable = false;
      return false;
    }
  }

  /**
   * Check if Ollama is running and accessible (legacy method)
   */
  async checkOllamaAvailability() {
    try {
      const backends = this.backend.getAvailableBackends();
      return backends.ollama || backends.huggingface;
    } catch (error) {
      throw new Error(`LLM backends not available: ${error.message}`);
    }
  }

  /**
   * Classify a prompt using LLM or rule-based fallback
   */
  async classifyPrompt(prompt) {
    if (this.isAvailable) {
      try {
        return await this.classifyWithLLM(prompt);
      } catch (error) {
        console.warn('LLM classification failed, falling back to rules:', error.message);
        if (this.fallbackToRules) {
          return this.classifyWithRules(prompt);
        }
        throw error;
      }
    } else {
      return this.classifyWithRules(prompt);
    }
  }

  /**
   * Classify prompt using unified LLM backend
   */
  async classifyWithLLM(prompt) {
    const systemPrompt = `You are a prompt classifier for an AI image generation system. Analyze the user's prompt and classify it into categories.

Respond ONLY with a valid JSON object in this exact format:
{
  "style": "anime|realistic|artistic|cartoon|abstract",
  "contentType": "portrait|landscape|object|scene|character",
  "quality": "draft|standard|high|ultra",
  "aspectRatio": "1:1|16:9|9:16|4:3|3:4",
  "suggestedModels": ["model1", "model2"],
  "detectedElements": ["element1", "element2"],
  "needsControlNet": false,
  "needsLoRA": false,
  "suggestedLoRAs": [],
  "confidence": 0.85
}

Examples:
- "anime girl with sword" -> style: anime, contentType: character
- "photorealistic mountain landscape" -> style: realistic, contentType: landscape
- "abstract colorful painting" -> style: abstract, contentType: scene`;

    const userPrompt = `Classify this prompt: "${prompt}"`;
    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

    try {
      const response = await this.backend.generate(
        this.defaultModel,
        fullPrompt,
        {
          temperature: 0.3,
          top_p: 0.9,
          top_k: 40,
          max_tokens: 512
        }
      );

      const responseText = response.text;
      
      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const classification = JSON.parse(jsonMatch[0]);
        return this.validateClassification(classification);
      }
      
      throw new Error('No valid JSON found in LLM response');
    } catch (error) {
      console.error('LLM classification error:', error.message);
      throw error;
    }
  }

  /**
   * Classify prompt using rule-based system (fallback)
   */
  classifyWithRules(prompt) {
    const lower = prompt.toLowerCase();
    
    // Style detection
    let style = 'realistic';
    if (lower.match(/\b(anime|manga|kawaii|chibi)\b/)) style = 'anime';
    else if (lower.match(/\b(artistic|painting|art|impressionist|watercolor)\b/)) style = 'artistic';
    else if (lower.match(/\b(cartoon|comic|illustration)\b/)) style = 'cartoon';
    else if (lower.match(/\b(abstract|surreal|psychedelic)\b/)) style = 'abstract';
    else if (lower.match(/\b(photo|realistic|photorealistic|real)\b/)) style = 'realistic';

    // Content type detection
    let contentType = 'scene';
    if (lower.match(/\b(portrait|face|headshot|person|man|woman|girl|boy)\b/)) contentType = 'portrait';
    else if (lower.match(/\b(landscape|mountain|forest|ocean|sky|nature)\b/)) contentType = 'landscape';
    else if (lower.match(/\b(object|item|product|thing)\b/)) contentType = 'object';
    else if (lower.match(/\b(character|hero|warrior|knight|mage)\b/)) contentType = 'character';

    // Quality detection
    let quality = 'standard';
    if (lower.match(/\b(draft|quick|fast|low)\b/)) quality = 'draft';
    else if (lower.match(/\b(high|detailed|quality|hd|4k|8k)\b/)) quality = 'high';
    else if (lower.match(/\b(ultra|masterpiece|best|perfect)\b/)) quality = 'ultra';

    // Aspect ratio detection
    let aspectRatio = '1:1';
    if (lower.match(/\b(wide|widescreen|cinematic|16:9)\b/)) aspectRatio = '16:9';
    else if (lower.match(/\b(vertical|portrait|9:16)\b/)) aspectRatio = '9:16';
    else if (lower.match(/\b(4:3)\b/)) aspectRatio = '4:3';
    else if (lower.match(/\b(3:4)\b/)) aspectRatio = '3:4';

    // Model suggestions based on style
    const suggestedModels = [];
    if (style === 'anime') {
      suggestedModels.push('anime-xl', 'anything-v5', 'counterfeit-xl');
    } else if (style === 'realistic') {
      suggestedModels.push('realistic-vision-v5', 'dreamshaper-xl', 'juggernaut-xl');
    } else if (style === 'artistic') {
      suggestedModels.push('artistic-xl', 'dreamshaper-xl');
    }

    // Detect elements
    const detectedElements = [];
    if (lower.match(/\b(sword|weapon|gun|blade)\b/)) detectedElements.push('weapon');
    if (lower.match(/\b(armor|clothing|dress|outfit)\b/)) detectedElements.push('clothing');
    if (lower.match(/\b(magic|spell|energy|glow)\b/)) detectedElements.push('magic');
    if (lower.match(/\b(background|scenery|environment)\b/)) detectedElements.push('background');

    // ControlNet detection
    const needsControlNet = lower.match(/\b(pose|position|composition|depth|edge)\b/) !== null;

    // LoRA detection
    const needsLoRA = lower.match(/\b(style of|in the style|like)\b/) !== null;
    const suggestedLoRAs = [];
    if (needsLoRA) {
      if (style === 'anime') suggestedLoRAs.push('anime-style-xl', 'kawaii-v2');
      if (lower.match(/\b(detailed|detail)\b/)) suggestedLoRAs.push('detail-enhancer');
    }

    return {
      style,
      contentType,
      quality,
      aspectRatio,
      suggestedModels,
      detectedElements,
      needsControlNet,
      needsLoRA,
      suggestedLoRAs,
      confidence: 0.7,
      method: 'rule-based'
    };
  }

  /**
   * Validate and normalize classification result
   */
  validateClassification(classification) {
    const validStyles = ['anime', 'realistic', 'artistic', 'cartoon', 'abstract'];
    const validContentTypes = ['portrait', 'landscape', 'object', 'scene', 'character'];
    const validQualities = ['draft', 'standard', 'high', 'ultra'];
    const validAspectRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'];

    return {
      style: validStyles.includes(classification.style) ? classification.style : 'realistic',
      contentType: validContentTypes.includes(classification.contentType) ? classification.contentType : 'scene',
      quality: validQualities.includes(classification.quality) ? classification.quality : 'standard',
      aspectRatio: validAspectRatios.includes(classification.aspectRatio) ? classification.aspectRatio : '1:1',
      suggestedModels: Array.isArray(classification.suggestedModels) ? classification.suggestedModels : [],
      detectedElements: Array.isArray(classification.detectedElements) ? classification.detectedElements : [],
      needsControlNet: Boolean(classification.needsControlNet),
      needsLoRA: Boolean(classification.needsLoRA),
      suggestedLoRAs: Array.isArray(classification.suggestedLoRAs) ? classification.suggestedLoRAs : [],
      confidence: typeof classification.confidence === 'number' ? classification.confidence : 0.5,
      method: 'llm'
    };
  }

  /**
   * Enhance a prompt using unified LLM backend
   */
  async enhancePrompt(prompt, style = null) {
    if (!this.isAvailable) {
      return prompt; // Return original if LLM not available
    }

    const systemPrompt = `You are a prompt enhancement assistant for AI image generation. Enhance the user's prompt to be more detailed and effective for image generation.

Rules:
- Keep the core intent of the original prompt
- Add relevant details about lighting, composition, quality
- Use appropriate style keywords
- Keep it concise (under 200 words)
- Return ONLY the enhanced prompt, no explanations`;

    const userPrompt = style 
      ? `Enhance this ${style} style prompt: "${prompt}"`
      : `Enhance this prompt: "${prompt}"`;
    
    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

    try {
      const response = await this.backend.generate(
        this.defaultModel,
        fullPrompt,
        {
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 256
        }
      );

      return response.text.trim();
    } catch (error) {
      console.error('Prompt enhancement error:', error.message);
      return prompt; // Return original on error
    }
  }

  /**
   * Get available models from all backends
   */
  async getAvailableModels() {
    try {
      return await this.backend.listModels();
    } catch (error) {
      console.error('Failed to get available models:', error.message);
      return [];
    }
  }

  /**
   * Set the model to use for classification
   */
  setModel(modelName) {
    this.defaultModel = modelName;
    console.log(`LLM model set to: ${modelName}`);
  }
  
  /**
   * Get the unified backend instance
   */
  getBackend() {
    return this.backend;
  }
  
  /**
   * Generate text with streaming support
   */
  async generateStream(modelName, prompt, options = {}, onToken = null) {
    return await this.backend.generateStream(modelName, prompt, options, onToken);
  }
  
  /**
   * Chat with conversation context
   */
  async chat(conversationId, modelName, messages, options = {}, onToken = null) {
    return await this.backend.chat(conversationId, modelName, messages, options, onToken);
  }
  
  /**
   * Download a model
   */
  async downloadModel(modelName, options = {}, onProgress = null) {
    return await this.backend.downloadModel(modelName, options, onProgress);
  }
  
  /**
   * Load a model into memory
   */
  async loadModel(modelName, options = {}) {
    return await this.backend.loadModel(modelName, options);
  }
  
  /**
   * Unload a model from memory
   */
  async unloadModel(modelName) {
    return await this.backend.unloadModel(modelName);
  }
  
  /**
   * Get resource statistics
   */
  getResourceStats() {
    return this.backend.getResourceStats();
  }
  
  /**
   * Cleanup resources
   */
  async cleanup() {
    await this.backend.cleanup();
  }
}

module.exports = LLMService;

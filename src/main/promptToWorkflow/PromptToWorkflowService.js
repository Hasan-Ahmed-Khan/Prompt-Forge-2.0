const LLMService = require('../llm/LLMService');
const PresetManager = require('../presets/PresetManager');
const ParameterOptimizer = require('../optimization/ParameterOptimizer');

/**
 * Prompt to Workflow Service - Main orchestrator for converting prompts to workflows
 * Integrates LLM classification, preset matching, and parameter optimization
 */
class PromptToWorkflowService {
  constructor(modelRegistry, options = {}) {
    this.modelRegistry = modelRegistry;
    this.llmService = new LLMService(options.llm);
    this.presetManager = new PresetManager();
    this.parameterOptimizer = new ParameterOptimizer();
    this.initialized = false;
  }

  /**
   * Initialize all services
   */
  async initialize() {
    if (this.initialized) return;

    try {
      console.log('Initializing Prompt-to-Workflow service...');
      
      // Initialize LLM service (may fail if Ollama not available)
      await this.llmService.initialize();
      
      // Initialize preset manager
      await this.presetManager.initialize();
      
      this.initialized = true;
      console.log('Prompt-to-Workflow service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Prompt-to-Workflow service:', error);
      throw error;
    }
  }

  /**
   * Convert a simple prompt to a complete workflow
   * This is the main entry point for simple mode
   */
  async promptToWorkflow(prompt, options = {}) {
    if (!this.initialized) {
      await this.initialize();
    }

    const {
      quality = 'standard',
      aspectRatio = null,
      batchSize = 1,
      seed = null,
      negativePrompt = null,
      enhancePrompt = true,
      hardwareInfo = null
    } = options;

    try {
      console.log(`Converting prompt to workflow: "${prompt}"`);

      // Step 1: Classify the prompt
      const classification = await this.classifyPrompt(prompt);
      console.log('Classification:', classification);

      // Step 2: Match to best preset
      const presetMatch = this.presetManager.matchPreset(prompt, classification);
      console.log(`Matched preset: ${presetMatch.name} (score: ${presetMatch.score})`);

      // Step 3: Get model info
      const modelInfo = await this.selectModel(presetMatch.preset, classification);
      console.log(`Selected model: ${modelInfo?.name || 'default'}`);

      // Step 4: Optimize parameters
      const parameters = this.parameterOptimizer.suggestParameters(
        classification,
        modelInfo,
        {
          quality,
          aspectRatio: aspectRatio || classification.aspectRatio,
          batchSize,
          seed
        }
      );
      console.log('Optimized parameters:', parameters);

      // Step 5: Check hardware compatibility
      let finalParameters = parameters;
      if (hardwareInfo) {
        const optimization = this.parameterOptimizer.optimizeForHardware(parameters, hardwareInfo);
        if (optimization.suggestions.length > 0) {
          console.log('Hardware optimizations suggested:', optimization.suggestions);
          finalParameters = this.applyOptimizations(parameters, optimization.suggestions);
        }
      }

      // Step 6: Enhance prompt if requested
      let finalPrompt = prompt;
      if (enhancePrompt && presetMatch.preset.enhancePrompt) {
        try {
          finalPrompt = await this.llmService.enhancePrompt(prompt, classification.style);
          console.log(`Enhanced prompt: "${finalPrompt}"`);
        } catch (error) {
          console.warn('Prompt enhancement failed, using original:', error.message);
        }
      }

      // Step 7: Generate workflow
      const workflow = this.presetManager.presetToWorkflow(
        presetMatch.preset,
        finalPrompt,
        {
          seed: finalParameters.seed,
          batchSize: finalParameters.batchSize,
          negativePrompt: negativePrompt || presetMatch.preset.negativePrompt,
          width: finalParameters.width,
          height: finalParameters.height
        }
      );

      // Return complete result
      return {
        workflow,
        metadata: {
          originalPrompt: prompt,
          enhancedPrompt: finalPrompt,
          classification,
          preset: presetMatch.name,
          model: modelInfo?.name || presetMatch.preset.model.checkpoint,
          parameters: finalParameters,
          estimatedVRAM: finalParameters.estimatedVRAM,
          estimatedTime: finalParameters.estimatedTime
        }
      };
    } catch (error) {
      console.error('Failed to convert prompt to workflow:', error);
      throw error;
    }
  }

  /**
   * Classify a prompt using LLM or rule-based system
   */
  async classifyPrompt(prompt) {
    try {
      return await this.llmService.classifyPrompt(prompt);
    } catch (error) {
      console.error('Prompt classification failed:', error);
      throw error;
    }
  }

  /**
   * Select the best model based on preset and classification
   */
  async selectModel(preset, classification) {
    // Try to find the preset's primary model
    const primaryModel = this.findModelByName(preset.model.checkpoint);
    if (primaryModel) {
      return primaryModel;
    }

    // Try alternatives
    if (preset.model.alternatives && preset.model.alternatives.length > 0) {
      for (const altName of preset.model.alternatives) {
        const altModel = this.findModelByName(altName);
        if (altModel) {
          console.log(`Using alternative model: ${altName}`);
          return altModel;
        }
      }
    }

    // Try to find any model matching the style
    const styleModels = this.findModelsByStyle(classification.style);
    if (styleModels.length > 0) {
      console.log(`Using style-matched model: ${styleModels[0].name}`);
      return styleModels[0];
    }

    // Return null if no model found (will use preset's model name as-is)
    console.warn(`No model found for ${preset.model.checkpoint}, will attempt to use as-is`);
    return null;
  }

  /**
   * Find model by name in registry
   */
  findModelByName(modelName) {
    const models = this.modelRegistry.getAllModels();
    return models.find(m => 
      m.name === modelName || 
      m.name.toLowerCase().includes(modelName.toLowerCase())
    );
  }

  /**
   * Find models by style
   */
  findModelsByStyle(style) {
    const models = this.modelRegistry.getModelsByType('checkpoint');
    return models.filter(m => 
      m.metadata.tags.includes(style) ||
      m.name.toLowerCase().includes(style.toLowerCase())
    );
  }

  /**
   * Apply hardware optimizations to parameters
   */
  applyOptimizations(parameters, suggestions) {
    const optimized = { ...parameters };

    for (const suggestion of suggestions) {
      Object.assign(optimized, suggestion.adjustment);
    }

    // Recalculate estimates
    optimized.estimatedVRAM = this.parameterOptimizer.estimateVRAM(
      { vramUsage: parameters.estimatedVRAM / 1.5 }, // Rough base
      { width: optimized.width, height: optimized.height },
      { enableHiresFix: optimized.enableHiresFix }
    );

    return optimized;
  }

  /**
   * Get available presets
   */
  getAvailablePresets() {
    return this.presetManager.getAllPresets();
  }

  /**
   * Get preset by name
   */
  getPreset(name) {
    return this.presetManager.getPreset(name);
  }

  /**
   * Save custom preset
   */
  async savePreset(name, preset) {
    return await this.presetManager.savePreset(name, preset);
  }

  /**
   * Delete preset
   */
  async deletePreset(name) {
    return await this.presetManager.deletePreset(name);
  }

  /**
   * Get parameter suggestions without generating workflow
   */
  async getParameterSuggestions(prompt, options = {}) {
    const classification = await this.classifyPrompt(prompt);
    const presetMatch = this.presetManager.matchPreset(prompt, classification);
    const modelInfo = await this.selectModel(presetMatch.preset, classification);

    return this.parameterOptimizer.suggestParameters(
      classification,
      modelInfo,
      options
    );
  }

  /**
   * Enhance a prompt using LLM
   */
  async enhancePrompt(prompt, style = null) {
    return await this.llmService.enhancePrompt(prompt, style);
  }

  /**
   * Check if LLM service is available
   */
  isLLMAvailable() {
    return this.llmService.isAvailable;
  }

  /**
   * Get available LLM models
   */
  async getAvailableLLMModels() {
    return await this.llmService.getAvailableModels();
  }

  /**
   * Set LLM model
   */
  setLLMModel(modelName) {
    this.llmService.setModel(modelName);
  }
}

module.exports = PromptToWorkflowService;

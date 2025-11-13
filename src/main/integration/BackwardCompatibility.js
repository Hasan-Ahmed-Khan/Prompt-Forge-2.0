/**
 * Backward Compatibility Layer
 * Ensures existing features continue to work with new workflow system
 */

class BackwardCompatibility {
  constructor(services) {
    this.modelRegistry = services.modelRegistry;
    this.workflowService = services.workflowService;
    this.resourceManager = services.resourceManager;
    this.legacyConfig = this.loadLegacyConfig();
  }

  /**
   * Load legacy configuration format
   */
  loadLegacyConfig() {
    // Support old config format
    return {
      defaultModel: 'stable-diffusion-v1-5',
      defaultSampler: 'euler_a',
      defaultSteps: 20,
      defaultCfg: 7.0,
    };
  }

  /**
   * Convert legacy chat message to workflow format
   */
  convertChatMessageToWorkflow(message) {
    const { prompt, negativePrompt, options = {} } = message;

    // Create simple workflow from chat message
    const workflow = {
      '1': {
        class_type: 'CheckpointLoaderSimple',
        inputs: {
          ckpt_name: options.model || this.legacyConfig.defaultModel,
        },
      },
      '2': {
        class_type: 'CLIPTextEncode',
        inputs: {
          text: prompt,
          clip: ['1', 1],
        },
      },
      '3': {
        class_type: 'CLIPTextEncode',
        inputs: {
          text: negativePrompt || '',
          clip: ['1', 1],
        },
      },
      '4': {
        class_type: 'EmptyLatentImage',
        inputs: {
          width: options.width || 512,
          height: options.height || 512,
          batch_size: options.batchSize || 1,
        },
      },
      '5': {
        class_type: 'KSampler',
        inputs: {
          seed: options.seed || Math.floor(Math.random() * 1000000),
          steps: options.steps || this.legacyConfig.defaultSteps,
          cfg: options.cfg || this.legacyConfig.defaultCfg,
          sampler_name: options.sampler || this.legacyConfig.defaultSampler,
          scheduler: 'normal',
          denoise: 1.0,
          model: ['1', 0],
          positive: ['2', 0],
          negative: ['3', 0],
          latent_image: ['4', 0],
        },
      },
      '6': {
        class_type: 'VAEDecode',
        inputs: {
          samples: ['5', 0],
          vae: ['1', 2],
        },
      },
      '7': {
        class_type: 'SaveImage',
        inputs: {
          filename_prefix: 'chat_generation',
          images: ['6', 0],
        },
      },
    };

    return workflow;
  }

  /**
   * Convert workflow result to legacy chat format
   */
  convertWorkflowResultToChat(workflowResult) {
    return {
      type: 'image',
      images: workflowResult.outputs?.['7']?.images || [],
      metadata: {
        prompt: workflowResult.workflow?.['2']?.inputs?.text,
        seed: workflowResult.workflow?.['5']?.inputs?.seed,
        model: workflowResult.workflow?.['1']?.inputs?.ckpt_name,
      },
      timestamp: Date.now(),
    };
  }

  /**
   * Migrate legacy session data to new format
   */
  migrateSessionData(legacySession) {
    return {
      id: legacySession.id,
      name: legacySession.name || 'Untitled Session',
      messages: legacySession.messages?.map(msg => ({
        ...msg,
        workflow: msg.workflow || this.convertChatMessageToWorkflow(msg),
      })) || [],
      createdAt: legacySession.createdAt || Date.now(),
      updatedAt: Date.now(),
      metadata: {
        version: '2.0',
        migrated: true,
        originalVersion: legacySession.version || '1.0',
      },
    };
  }

  /**
   * Ensure model paths are compatible
   */
  normalizeModelPath(modelPath) {
    // Handle both old and new model path formats
    if (modelPath.includes('models/')) {
      return modelPath;
    }
    return `models/checkpoints/${modelPath}`;
  }

  /**
   * Convert legacy settings to new configuration
   */
  migrateSettings(legacySettings) {
    return {
      // Preserve existing settings
      ...legacySettings,
      
      // Add new workflow settings with defaults
      workflow: {
        autoSave: legacySettings.autoSave ?? true,
        showGrid: legacySettings.showGrid ?? true,
        snapToGrid: legacySettings.snapToGrid ?? false,
        maxConcurrentExecutions: legacySettings.maxConcurrentExecutions ?? 1,
      },
      
      // Preserve resource settings
      resources: {
        maxVRAM: legacySettings.maxVRAM,
        enableAutoUnload: legacySettings.enableAutoUnload ?? true,
        monitoringInterval: legacySettings.monitoringInterval ?? 2000,
      },
      
      // Preserve UI settings
      ui: {
        theme: legacySettings.theme || 'dark',
        mode: legacySettings.mode || 'simple',
        showTutorials: legacySettings.showTutorials ?? true,
      },
    };
  }

  /**
   * Check if feature is available in current version
   */
  isFeatureAvailable(featureName) {
    const features = {
      workflow_editor: true,
      simple_mode: true,
      cloud_gpu: true,
      model_download: true,
      lora_support: true,
      controlnet_support: true,
      video_generation: true,
      batch_generation: true,
    };
    
    return features[featureName] ?? false;
  }

  /**
   * Get feature compatibility info
   */
  getCompatibilityInfo() {
    return {
      version: '2.0.0',
      apiVersion: '1.0',
      supportedFormats: ['.ckpt', '.safetensors', '.pt', '.onnx', '.gguf'],
      supportedBackends: ['diffusers', 'pytorch', 'onnx'],
      legacySupport: true,
      migrationAvailable: true,
    };
  }
}

module.exports = BackwardCompatibility;

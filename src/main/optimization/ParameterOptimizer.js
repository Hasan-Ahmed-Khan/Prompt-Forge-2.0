/**
 * Parameter Optimizer - Suggests optimal parameters based on model, style, and quality
 * Maintains model-specific parameter databases and quality-based adjustments
 */
class ParameterOptimizer {
  constructor() {
    this.modelParameters = this.initializeModelParameters();
    this.qualityProfiles = this.initializeQualityProfiles();
    this.samplerProfiles = this.initializeSamplerProfiles();
  }

  /**
   * Initialize model-specific parameter databases
   */
  initializeModelParameters() {
    return {
      // SDXL models
      'sdxl': {
        baseModel: 'SDXL',
        optimalResolutions: [
          { width: 1024, height: 1024, aspectRatio: '1:1' },
          { width: 1344, height: 768, aspectRatio: '16:9' },
          { width: 768, height: 1344, aspectRatio: '9:16' },
          { width: 1152, height: 896, aspectRatio: '4:3' }
        ],
        recommendedSteps: { min: 25, optimal: 30, max: 50 },
        recommendedCfg: { min: 5.0, optimal: 7.0, max: 12.0 },
        recommendedSamplers: ['dpm++_2m', 'dpm++_sde', 'euler_a'],
        vramUsage: 6.5,
        clipSkip: 2
      },
      
      // SD 1.5 models
      'sd15': {
        baseModel: 'SD 1.5',
        optimalResolutions: [
          { width: 512, height: 512, aspectRatio: '1:1' },
          { width: 768, height: 512, aspectRatio: '3:2' },
          { width: 512, height: 768, aspectRatio: '2:3' },
          { width: 640, height: 512, aspectRatio: '5:4' }
        ],
        recommendedSteps: { min: 20, optimal: 25, max: 40 },
        recommendedCfg: { min: 6.0, optimal: 7.5, max: 15.0 },
        recommendedSamplers: ['euler_a', 'dpm++_2m', 'ddim'],
        vramUsage: 4.0,
        clipSkip: 1
      },
      
      // Anime models
      'anime': {
        baseModel: 'SDXL',
        optimalResolutions: [
          { width: 1024, height: 1024, aspectRatio: '1:1' },
          { width: 896, height: 1152, aspectRatio: '3:4' },
          { width: 1152, height: 896, aspectRatio: '4:3' }
        ],
        recommendedSteps: { min: 25, optimal: 30, max: 45 },
        recommendedCfg: { min: 5.0, optimal: 7.0, max: 10.0 },
        recommendedSamplers: ['dpm++_2m', 'euler_a', 'dpm++_sde'],
        vramUsage: 6.5,
        clipSkip: 2,
        styleModifiers: {
          enhanceColors: true,
          sharpness: 1.1
        }
      },
      
      // Realistic models
      'realistic': {
        baseModel: 'SDXL',
        optimalResolutions: [
          { width: 1024, height: 1024, aspectRatio: '1:1' },
          { width: 1344, height: 768, aspectRatio: '16:9' },
          { width: 768, height: 1024, aspectRatio: '3:4' }
        ],
        recommendedSteps: { min: 25, optimal: 30, max: 50 },
        recommendedCfg: { min: 6.0, optimal: 8.0, max: 12.0 },
        recommendedSamplers: ['euler_a', 'dpm++_2m', 'dpm++_sde'],
        vramUsage: 6.5,
        clipSkip: 1,
        styleModifiers: {
          detailEnhancement: true,
          hiresFixRecommended: true
        }
      },
      
      // Artistic models
      'artistic': {
        baseModel: 'SDXL',
        optimalResolutions: [
          { width: 1024, height: 1024, aspectRatio: '1:1' },
          { width: 1152, height: 896, aspectRatio: '4:3' },
          { width: 896, height: 1152, aspectRatio: '3:4' }
        ],
        recommendedSteps: { min: 30, optimal: 35, max: 50 },
        recommendedCfg: { min: 6.0, optimal: 7.5, max: 11.0 },
        recommendedSamplers: ['dpm++_sde', 'euler_a', 'dpm++_2m'],
        vramUsage: 6.5,
        clipSkip: 2,
        styleModifiers: {
          creativityBoost: true
        }
      }
    };
  }

  /**
   * Initialize quality profiles
   */
  initializeQualityProfiles() {
    return {
      draft: {
        name: 'Draft',
        description: 'Fast generation with lower quality',
        stepsMultiplier: 0.6,
        cfgMultiplier: 0.9,
        resolutionMultiplier: 0.75,
        enableHiresFix: false,
        denoisingStrength: 0.7,
        priority: 'speed'
      },
      standard: {
        name: 'Standard',
        description: 'Balanced quality and speed',
        stepsMultiplier: 1.0,
        cfgMultiplier: 1.0,
        resolutionMultiplier: 1.0,
        enableHiresFix: false,
        denoisingStrength: 1.0,
        priority: 'balanced'
      },
      high: {
        name: 'High',
        description: 'High quality with longer generation time',
        stepsMultiplier: 1.3,
        cfgMultiplier: 1.1,
        resolutionMultiplier: 1.0,
        enableHiresFix: true,
        hiresfixUpscale: 1.5,
        hiresfixSteps: 15,
        denoisingStrength: 1.0,
        priority: 'quality'
      },
      ultra: {
        name: 'Ultra',
        description: 'Maximum quality, slowest generation',
        stepsMultiplier: 1.6,
        cfgMultiplier: 1.15,
        resolutionMultiplier: 1.0,
        enableHiresFix: true,
        hiresfixUpscale: 2.0,
        hiresfixSteps: 20,
        denoisingStrength: 1.0,
        additionalPasses: true,
        priority: 'quality'
      }
    };
  }

  /**
   * Initialize sampler profiles with characteristics
   */
  initializeSamplerProfiles() {
    return {
      'euler_a': {
        name: 'Euler Ancestral',
        speed: 'fast',
        quality: 'good',
        consistency: 'medium',
        bestFor: ['realistic', 'portraits', 'general'],
        scheduler: 'normal'
      },
      'dpm++_2m': {
        name: 'DPM++ 2M',
        speed: 'medium',
        quality: 'excellent',
        consistency: 'high',
        bestFor: ['anime', 'artistic', 'detailed'],
        scheduler: 'karras'
      },
      'dpm++_sde': {
        name: 'DPM++ SDE',
        speed: 'slow',
        quality: 'excellent',
        consistency: 'high',
        bestFor: ['artistic', 'creative', 'complex'],
        scheduler: 'karras'
      },
      'ddim': {
        name: 'DDIM',
        speed: 'fast',
        quality: 'good',
        consistency: 'very-high',
        bestFor: ['consistent', 'reproducible'],
        scheduler: 'normal'
      },
      'euler': {
        name: 'Euler',
        speed: 'fast',
        quality: 'good',
        consistency: 'high',
        bestFor: ['general', 'quick'],
        scheduler: 'normal'
      },
      'heun': {
        name: 'Heun',
        speed: 'slow',
        quality: 'very-good',
        consistency: 'high',
        bestFor: ['quality', 'detailed'],
        scheduler: 'normal'
      },
      'lms': {
        name: 'LMS',
        speed: 'medium',
        quality: 'good',
        consistency: 'medium',
        bestFor: ['general'],
        scheduler: 'normal'
      }
    };
  }

  /**
   * Suggest optimal parameters based on classification and model
   */
  suggestParameters(classification, modelInfo, options = {}) {
    const {
      quality = 'standard',
      aspectRatio = classification.aspectRatio || '1:1',
      batchSize = 1,
      seed = null
    } = options;

    // Detect model type from model info
    const modelType = this.detectModelType(modelInfo, classification);
    const modelParams = this.modelParameters[modelType] || this.modelParameters['sdxl'];
    const qualityProfile = this.qualityProfiles[quality] || this.qualityProfiles['standard'];

    // Get optimal resolution
    const resolution = this.getOptimalResolution(modelParams, aspectRatio, qualityProfile);

    // Calculate optimal steps
    const steps = Math.round(modelParams.recommendedSteps.optimal * qualityProfile.stepsMultiplier);

    // Calculate optimal CFG
    const cfg = Math.round((modelParams.recommendedCfg.optimal * qualityProfile.cfgMultiplier) * 10) / 10;

    // Select best sampler
    const sampler = this.selectBestSampler(modelParams, classification, qualityProfile);

    // Build parameter suggestions
    const parameters = {
      // Core parameters
      width: resolution.width,
      height: resolution.height,
      steps: Math.max(modelParams.recommendedSteps.min, Math.min(steps, modelParams.recommendedSteps.max)),
      cfg: Math.max(modelParams.recommendedCfg.min, Math.min(cfg, modelParams.recommendedCfg.max)),
      sampler: sampler.name,
      scheduler: sampler.scheduler,
      seed: seed || this.generateSeed(),
      batchSize,

      // Advanced parameters
      clipSkip: modelParams.clipSkip || 1,
      
      // Quality enhancements
      enableHiresFix: qualityProfile.enableHiresFix && (modelParams.styleModifiers?.hiresFixRecommended || quality !== 'draft'),
      hiresfixOptions: qualityProfile.enableHiresFix ? {
        upscaler: 'Latent',
        upscaleBy: qualityProfile.hiresfixUpscale || 1.5,
        steps: qualityProfile.hiresfixSteps || 15,
        denoisingStrength: 0.5
      } : null,

      // Model-specific modifiers
      styleModifiers: modelParams.styleModifiers || {},

      // Metadata
      estimatedVRAM: this.estimateVRAM(modelParams, resolution, qualityProfile),
      estimatedTime: this.estimateGenerationTime(steps, resolution, qualityProfile, batchSize),
      qualityLevel: quality,
      modelType: modelType
    };

    return parameters;
  }

  /**
   * Detect model type from model info and classification
   */
  detectModelType(modelInfo, classification) {
    if (!modelInfo) return 'sdxl';

    const modelName = modelInfo.name?.toLowerCase() || '';
    const baseModel = modelInfo.metadata?.baseModel?.toLowerCase() || '';

    // Check for specific model types
    if (modelName.includes('anime') || baseModel.includes('anime')) return 'anime';
    if (modelName.includes('realistic') || modelName.includes('real')) return 'realistic';
    if (modelName.includes('artistic') || modelName.includes('art')) return 'artistic';
    
    // Check base model version
    if (baseModel.includes('sd 1.5') || baseModel.includes('sd15')) return 'sd15';
    if (baseModel.includes('sdxl') || baseModel.includes('xl')) return 'sdxl';

    // Use classification style as fallback
    if (classification) {
      if (classification.style === 'anime') return 'anime';
      if (classification.style === 'realistic') return 'realistic';
      if (classification.style === 'artistic') return 'artistic';
    }

    return 'sdxl'; // Default
  }

  /**
   * Get optimal resolution based on model and aspect ratio
   */
  getOptimalResolution(modelParams, aspectRatio, qualityProfile) {
    // Find matching resolution
    let resolution = modelParams.optimalResolutions.find(r => r.aspectRatio === aspectRatio);
    
    if (!resolution) {
      // Default to first resolution if no match
      resolution = modelParams.optimalResolutions[0];
    }

    // Apply quality multiplier
    const multiplier = qualityProfile.resolutionMultiplier || 1.0;
    
    return {
      width: Math.round(resolution.width * multiplier / 64) * 64, // Round to multiple of 64
      height: Math.round(resolution.height * multiplier / 64) * 64,
      aspectRatio: resolution.aspectRatio
    };
  }

  /**
   * Select best sampler based on model, classification, and quality
   */
  selectBestSampler(modelParams, classification, qualityProfile) {
    const recommendedSamplers = modelParams.recommendedSamplers || ['dpm++_2m'];
    
    // Filter samplers by quality priority
    let candidates = recommendedSamplers.map(name => ({
      name,
      profile: this.samplerProfiles[name]
    }));

    // Score samplers based on classification and quality
    candidates = candidates.map(sampler => {
      let score = 10; // Base score

      // Boost score if sampler is good for this style
      if (sampler.profile.bestFor.includes(classification.style)) {
        score += 5;
      }

      // Adjust for quality priority
      if (qualityProfile.priority === 'speed' && sampler.profile.speed === 'fast') {
        score += 3;
      } else if (qualityProfile.priority === 'quality' && sampler.profile.quality === 'excellent') {
        score += 3;
      }

      return { ...sampler, score };
    });

    // Sort by score and return best
    candidates.sort((a, b) => b.score - a.score);
    
    return {
      name: candidates[0].name,
      scheduler: candidates[0].profile.scheduler
    };
  }

  /**
   * Estimate VRAM usage
   */
  estimateVRAM(modelParams, resolution, qualityProfile) {
    const baseVRAM = modelParams.vramUsage || 6.0;
    const pixelCount = resolution.width * resolution.height;
    const pixelMultiplier = pixelCount / (1024 * 1024); // Normalize to 1024x1024
    
    let totalVRAM = baseVRAM * pixelMultiplier;

    // Add overhead for HiresFix
    if (qualityProfile.enableHiresFix) {
      totalVRAM *= 1.3;
    }

    return Math.ceil(totalVRAM * 10) / 10; // Round to 1 decimal
  }

  /**
   * Estimate generation time in seconds
   */
  estimateGenerationTime(steps, resolution, qualityProfile, batchSize = 1) {
    // Base time per step (rough estimate)
    const baseTimePerStep = 0.5; // seconds
    
    const pixelCount = resolution.width * resolution.height;
    const pixelMultiplier = pixelCount / (1024 * 1024);
    
    let totalTime = steps * baseTimePerStep * pixelMultiplier * batchSize;

    // Add time for HiresFix
    if (qualityProfile.enableHiresFix) {
      const hiresfixSteps = qualityProfile.hiresfixSteps || 15;
      const hiresfixMultiplier = Math.pow(qualityProfile.hiresfixUpscale || 1.5, 2);
      totalTime += hiresfixSteps * baseTimePerStep * pixelMultiplier * hiresfixMultiplier * batchSize;
    }

    return Math.ceil(totalTime);
  }

  /**
   * Generate random seed
   */
  generateSeed() {
    return Math.floor(Math.random() * 2147483647);
  }

  /**
   * Optimize parameters for specific hardware
   */
  optimizeForHardware(parameters, hardwareInfo) {
    const availableVRAM = hardwareInfo.gpu?.vram || 8;
    const estimatedVRAM = parameters.estimatedVRAM;

    // If VRAM is insufficient, suggest optimizations
    if (estimatedVRAM > availableVRAM * 0.9) {
      const optimizations = {
        original: { ...parameters },
        suggestions: []
      };

      // Reduce resolution
      if (parameters.width > 512 || parameters.height > 512) {
        optimizations.suggestions.push({
          type: 'resolution',
          message: 'Reduce resolution to fit in available VRAM',
          adjustment: {
            width: Math.round(parameters.width * 0.75 / 64) * 64,
            height: Math.round(parameters.height * 0.75 / 64) * 64
          }
        });
      }

      // Disable HiresFix
      if (parameters.enableHiresFix) {
        optimizations.suggestions.push({
          type: 'hiresfix',
          message: 'Disable HiresFix to reduce VRAM usage',
          adjustment: {
            enableHiresFix: false
          }
        });
      }

      // Reduce batch size
      if (parameters.batchSize > 1) {
        optimizations.suggestions.push({
          type: 'batch',
          message: 'Reduce batch size to fit in VRAM',
          adjustment: {
            batchSize: 1
          }
        });
      }

      return optimizations;
    }

    return { original: parameters, suggestions: [] };
  }

  /**
   * Get parameter recommendations as human-readable text
   */
  getRecommendationText(parameters) {
    const lines = [
      `Resolution: ${parameters.width}x${parameters.height}`,
      `Steps: ${parameters.steps}`,
      `CFG Scale: ${parameters.cfg}`,
      `Sampler: ${parameters.sampler} (${parameters.scheduler})`,
      `Estimated VRAM: ${parameters.estimatedVRAM}GB`,
      `Estimated Time: ${parameters.estimatedTime}s`
    ];

    if (parameters.enableHiresFix) {
      lines.push(`HiresFix: Enabled (${parameters.hiresfixOptions.upscaleBy}x upscale)`);
    }

    return lines.join('\n');
  }
}

module.exports = ParameterOptimizer;

/**
 * Resource Usage Predictor
 * Predicts resource requirements and provides recommendations
 */

export class ResourcePredictor {
  constructor() {
    // Model size estimates (in bytes)
    this.modelSizes = {
      'sd-1.5': { vram: 4 * 1024 * 1024 * 1024, memory: 8 * 1024 * 1024 * 1024 },
      'sdxl': { vram: 8 * 1024 * 1024 * 1024, memory: 16 * 1024 * 1024 * 1024 },
      'flux': { vram: 12 * 1024 * 1024 * 1024, memory: 24 * 1024 * 1024 * 1024 },
      'llama-7b': { vram: 14 * 1024 * 1024 * 1024, memory: 16 * 1024 * 1024 * 1024 },
      'llama-13b': { vram: 26 * 1024 * 1024 * 1024, memory: 32 * 1024 * 1024 * 1024 },
    };

    // Performance multipliers
    this.multipliers = {
      resolution: {
        512: 1.0,
        768: 1.5,
        1024: 2.0,
        1536: 3.0,
        2048: 4.0,
      },
      batchSize: {
        1: 1.0,
        2: 1.8,
        4: 3.2,
        8: 6.0,
      },
      precision: {
        fp32: 1.0,
        fp16: 0.5,
        int8: 0.25,
      },
    };
  }

  /**
   * Predict resource requirements for a generation task
   * @param {Object} config - Generation configuration
   * @returns {Object} Predicted resource requirements
   */
  predictRequirements(config) {
    const {
      modelType = 'sd-1.5',
      resolution = 512,
      batchSize = 1,
      precision = 'fp16',
      useLoRA = false,
      useControlNet = false,
    } = config;

    // Base requirements
    const baseModel = this.modelSizes[modelType] || this.modelSizes['sd-1.5'];
    
    // Calculate multipliers
    const resolutionMultiplier = this.multipliers.resolution[resolution] || 1.0;
    const batchMultiplier = this.multipliers.batchSize[batchSize] || 1.0;
    const precisionMultiplier = this.multipliers.precision[precision] || 1.0;

    // Additional overhead
    let additionalVRAM = 0;
    let additionalMemory = 0;

    if (useLoRA) {
      additionalVRAM += 500 * 1024 * 1024; // 500MB per LoRA
      additionalMemory += 500 * 1024 * 1024;
    }

    if (useControlNet) {
      additionalVRAM += 2 * 1024 * 1024 * 1024; // 2GB for ControlNet
      additionalMemory += 2 * 1024 * 1024 * 1024;
    }

    // Calculate final requirements
    const vramRequired = Math.ceil(
      (baseModel.vram * resolutionMultiplier * batchMultiplier * precisionMultiplier) +
      additionalVRAM
    );

    const memoryRequired = Math.ceil(
      (baseModel.memory * resolutionMultiplier * batchMultiplier * precisionMultiplier) +
      additionalMemory
    );

    // Estimate generation time (in seconds)
    const baseTime = this.estimateGenerationTime(modelType, resolution);
    const estimatedTime = baseTime * batchMultiplier;

    return {
      vram: vramRequired,
      memory: memoryRequired,
      disk: 1 * 1024 * 1024 * 1024, // 1GB for outputs
      estimatedTime,
      breakdown: {
        baseModel: baseModel.vram,
        resolution: resolutionMultiplier,
        batchSize: batchMultiplier,
        precision: precisionMultiplier,
        additionalVRAM,
      },
    };
  }

  /**
   * Estimate generation time based on model and resolution
   * @param {string} modelType
   * @param {number} resolution
   * @returns {number} Estimated time in seconds
   */
  estimateGenerationTime(modelType, resolution) {
    const baseTimes = {
      'sd-1.5': 10,
      'sdxl': 20,
      'flux': 30,
      'llama-7b': 5,
      'llama-13b': 10,
    };

    const baseTime = baseTimes[modelType] || 10;
    const resolutionFactor = resolution / 512;

    return Math.ceil(baseTime * resolutionFactor);
  }

  /**
   * Get recommendations based on available resources
   * @param {Object} requirements - Predicted requirements
   * @param {Object} available - Available resources
   * @returns {Array} Recommendations
   */
  getRecommendations(requirements, available) {
    const recommendations = [];

    // VRAM recommendations
    if (requirements.vram > available.vram) {
      const shortage = requirements.vram - available.vram;
      const shortagePercent = (shortage / requirements.vram) * 100;

      if (shortagePercent > 50) {
        recommendations.push({
          type: 'critical',
          category: 'vram',
          message: 'Insufficient VRAM. Consider using CPU mode or cloud GPU.',
          actions: ['Use CPU', 'Use Cloud GPU', 'Use smaller model'],
        });
      } else if (shortagePercent > 25) {
        recommendations.push({
          type: 'warning',
          category: 'vram',
          message: 'VRAM may be insufficient. Consider reducing settings.',
          actions: ['Reduce resolution', 'Reduce batch size', 'Use FP16 precision'],
        });
      } else {
        recommendations.push({
          type: 'info',
          category: 'vram',
          message: 'VRAM is tight. Monitor usage during generation.',
          actions: ['Close other GPU applications', 'Reduce batch size'],
        });
      }
    } else {
      const headroom = ((available.vram - requirements.vram) / available.vram) * 100;
      if (headroom > 50) {
        recommendations.push({
          type: 'success',
          category: 'vram',
          message: 'Plenty of VRAM available. You can increase quality settings.',
          actions: ['Increase resolution', 'Increase batch size', 'Use FP32 precision'],
        });
      }
    }

    // Memory recommendations
    if (requirements.memory > available.memory) {
      recommendations.push({
        type: 'warning',
        category: 'memory',
        message: 'System memory may be insufficient.',
        actions: ['Close other applications', 'Use disk swap', 'Use cloud processing'],
      });
    }

    // Disk recommendations
    if (requirements.disk > available.disk) {
      recommendations.push({
        type: 'warning',
        category: 'disk',
        message: 'Low disk space. Clean up before generating.',
        actions: ['Delete old outputs', 'Clean temp files', 'Use external storage'],
      });
    }

    // Performance recommendations
    if (requirements.estimatedTime > 60) {
      recommendations.push({
        type: 'info',
        category: 'performance',
        message: `Estimated generation time: ${Math.ceil(requirements.estimatedTime / 60)} minutes.`,
        actions: ['Use smaller model', 'Reduce steps', 'Use cloud GPU'],
      });
    }

    return recommendations;
  }

  /**
   * Suggest optimal settings based on available resources
   * @param {Object} available - Available resources
   * @param {string} modelType - Model type
   * @returns {Object} Suggested settings
   */
  suggestOptimalSettings(available, modelType = 'sd-1.5') {
    const baseModel = this.modelSizes[modelType] || this.modelSizes['sd-1.5'];
    
    // Find maximum resolution that fits
    let maxResolution = 512;
    for (const [res, multiplier] of Object.entries(this.multipliers.resolution)) {
      const required = baseModel.vram * multiplier * 0.5; // FP16
      if (required <= available.vram * 0.8) { // Leave 20% headroom
        maxResolution = parseInt(res);
      }
    }

    // Find maximum batch size
    let maxBatchSize = 1;
    for (const [batch, multiplier] of Object.entries(this.multipliers.batchSize)) {
      const required = baseModel.vram * this.multipliers.resolution[maxResolution] * multiplier * 0.5;
      if (required <= available.vram * 0.8) {
        maxBatchSize = parseInt(batch);
      }
    }

    // Determine precision
    const precision = available.vram >= baseModel.vram * 2 ? 'fp32' : 'fp16';

    return {
      resolution: maxResolution,
      batchSize: maxBatchSize,
      precision,
      useLoRA: available.vram >= baseModel.vram * 1.5,
      useControlNet: available.vram >= baseModel.vram * 2,
      confidence: this.calculateConfidence(available, baseModel),
    };
  }

  /**
   * Calculate confidence score for predictions
   * @param {Object} available
   * @param {Object} baseModel
   * @returns {number} Confidence score (0-100)
   */
  calculateConfidence(available, baseModel) {
    const vramRatio = available.vram / baseModel.vram;
    const memoryRatio = available.memory / baseModel.memory;

    if (vramRatio >= 2 && memoryRatio >= 2) return 95;
    if (vramRatio >= 1.5 && memoryRatio >= 1.5) return 85;
    if (vramRatio >= 1 && memoryRatio >= 1) return 70;
    if (vramRatio >= 0.75 && memoryRatio >= 0.75) return 50;
    return 30;
  }

  /**
   * Format bytes to human-readable string
   * @param {number} bytes
   * @returns {string}
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  /**
   * Format time to human-readable string
   * @param {number} seconds
   * @returns {string}
   */
  formatTime(seconds) {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
    return `${Math.ceil(seconds / 3600)}h`;
  }
}

/**
 * React hook for resource prediction
 */
export function useResourcePredictor() {
  const [predictor] = React.useState(() => new ResourcePredictor());

  const predict = React.useCallback((config) => {
    return predictor.predictRequirements(config);
  }, [predictor]);

  const recommend = React.useCallback((requirements, available) => {
    return predictor.getRecommendations(requirements, available);
  }, [predictor]);

  const suggestSettings = React.useCallback((available, modelType) => {
    return predictor.suggestOptimalSettings(available, modelType);
  }, [predictor]);

  return {
    predict,
    recommend,
    suggestSettings,
    formatBytes: (bytes) => predictor.formatBytes(bytes),
    formatTime: (seconds) => predictor.formatTime(seconds),
  };
}

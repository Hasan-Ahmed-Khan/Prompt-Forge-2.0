/**
 * Comprehensive Model Management
 * Provides model auto-detection, benchmarking, compatibility checking, and recommendations
 */

/**
 * Model Auto-Detection and Categorization
 */
export class ModelDetector {
  constructor() {
    this.modelPatterns = {
      checkpoint: [/\.ckpt$/, /\.pth$/],
      lora: [/lora/i],
      controlnet: [/controlnet/i, /control_/i],
      vae: [/vae/i, /\.vae\./i],
      embedding: [/embedding/i],
      upscaler: [/upscal/i, /esrgan/i, /realesrgan/i],
    };

    this.baseModelPatterns = {
      sd15: [/sd_?v?1[._-]?5/i, /stable[._-]?diffusion[._-]?1[._-]?5/i],
      sdxl: [/sdxl/i, /xl[._-]?base/i, /stable[._-]?diffusion[._-]?xl/i],
      sd2: [/sd_?v?2/i, /stable[._-]?diffusion[._-]?2/i],
      flux: [/flux/i],
    };
  }

  /**
   * Detect model type from filename and metadata
   */
  detectModelType(filename, metadata = {}) {
    const lowerFilename = filename.toLowerCase();

    // Check metadata first if available
    if (metadata.model_type) {
      return metadata.model_type;
    }

    // Check specific patterns first (more specific to less specific)
    const orderedTypes = ['controlnet', 'vae', 'lora', 'upscaler', 'embedding', 'checkpoint'];
    
    for (const type of orderedTypes) {
      const patterns = this.modelPatterns[type];
      if (patterns && patterns.some(pattern => pattern.test(lowerFilename))) {
        return type;
      }
    }

    // Default to checkpoint for common model formats
    if (/\.(ckpt|safetensors|pth)$/i.test(lowerFilename)) {
      return 'checkpoint';
    }

    return 'unknown';
  }

  /**
   * Detect base model from filename and metadata
   */
  detectBaseModel(filename, metadata = {}) {
    const lowerFilename = filename.toLowerCase();

    for (const [baseModel, patterns] of Object.entries(this.baseModelPatterns)) {
      if (patterns.some(pattern => pattern.test(lowerFilename))) {
        return baseModel;
      }
    }

    // Check metadata
    if (metadata.base_model) {
      return metadata.base_model;
    }

    return 'unknown';
  }

  /**
   * Extract model metadata from filename
   */
  extractMetadata(filename) {
    const metadata = {
      name: filename,
      type: this.detectModelType(filename),
      baseModel: this.detectBaseModel(filename),
      tags: [],
    };

    // Extract common tags from filename
    const tagPatterns = {
      anime: /anime/i,
      realistic: /realistic|photo/i,
      artistic: /artistic|art/i,
      nsfw: /nsfw/i,
      sfw: /sfw/i,
    };

    for (const [tag, pattern] of Object.entries(tagPatterns)) {
      if (pattern.test(filename)) {
        metadata.tags.push(tag);
      }
    }

    return metadata;
  }

  /**
   * Categorize a list of models
   */
  categorizeModels(models) {
    const categorized = {
      checkpoint: [],
      lora: [],
      controlnet: [],
      vae: [],
      embedding: [],
      upscaler: [],
      unknown: [],
    };

    models.forEach(model => {
      const type = this.detectModelType(model.name, model.metadata);
      if (categorized[type]) {
        categorized[type].push(model);
      } else {
        categorized.unknown.push(model);
      }
    });

    return categorized;
  }
}

/**
 * Model Performance Benchmarking
 */
export class ModelBenchmark {
  constructor() {
    this.benchmarks = new Map();
  }

  /**
   * Run a benchmark for a model
   */
  async runBenchmark(modelId, modelPath, options = {}) {
    const {
      iterations = 5,
      resolution = '512x512',
      steps = 20,
    } = options;

    const results = {
      modelId,
      modelPath,
      timestamp: Date.now(),
      iterations,
      resolution,
      steps,
      durations: [],
      memoryUsage: [],
      avgDuration: 0,
      avgMemory: 0,
      minDuration: Infinity,
      maxDuration: 0,
    };

    // Simulate benchmark (in real implementation, this would call the actual inference)
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      const startMemory = performance.memory?.usedJSHeapSize || 0;

      // Simulate inference (shorter for tests)
      await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));

      const endTime = performance.now();
      const endMemory = performance.memory?.usedJSHeapSize || 0;

      const duration = endTime - startTime;
      const memory = endMemory - startMemory;

      results.durations.push(duration);
      results.memoryUsage.push(memory);
      results.minDuration = Math.min(results.minDuration, duration);
      results.maxDuration = Math.max(results.maxDuration, duration);
    }

    results.avgDuration = results.durations.reduce((a, b) => a + b, 0) / iterations;
    results.avgMemory = results.memoryUsage.reduce((a, b) => a + b, 0) / iterations;

    this.benchmarks.set(modelId, results);
    return results;
  }

  /**
   * Get benchmark results for a model
   */
  getBenchmark(modelId) {
    return this.benchmarks.get(modelId);
  }

  /**
   * Compare multiple models
   */
  compareModels(modelIds) {
    const comparisons = modelIds.map(id => {
      const benchmark = this.benchmarks.get(id);
      return {
        modelId: id,
        avgDuration: benchmark?.avgDuration || 0,
        avgMemory: benchmark?.avgMemory || 0,
        score: this.calculateScore(benchmark),
      };
    });

    return comparisons.sort((a, b) => b.score - a.score);
  }

  /**
   * Calculate performance score
   */
  calculateScore(benchmark) {
    if (!benchmark) return 0;

    // Lower duration and memory = higher score
    const durationScore = 10000 / (benchmark.avgDuration + 1);
    const memoryScore = 10000000 / (benchmark.avgMemory + 1);

    return durationScore + memoryScore;
  }

  /**
   * Export benchmarks
   */
  exportBenchmarks() {
    return {
      timestamp: new Date().toISOString(),
      benchmarks: Object.fromEntries(this.benchmarks),
    };
  }

  /**
   * Clear benchmarks
   */
  clearBenchmarks() {
    this.benchmarks.clear();
  }
}

/**
 * Model Compatibility Matrix
 */
export class CompatibilityChecker {
  constructor() {
    this.compatibilityRules = {
      // LoRA compatibility with base models
      lora: {
        sd15: ['sd15', 'sd2'],
        sdxl: ['sdxl'],
        sd2: ['sd2', 'sd15'],
        flux: ['flux'],
      },
      // ControlNet compatibility
      controlnet: {
        sd15: ['sd15'],
        sdxl: ['sdxl'],
        sd2: ['sd2'],
      },
      // VAE compatibility
      vae: {
        sd15: ['sd15', 'sd2', 'sdxl'],
        sdxl: ['sdxl', 'sd15'],
        sd2: ['sd2', 'sd15'],
      },
    };
  }

  /**
   * Check if a model is compatible with a base model
   */
  isCompatible(modelType, modelBaseModel, targetBaseModel) {
    const rules = this.compatibilityRules[modelType];
    if (!rules) return true; // Unknown types are assumed compatible

    const compatibleBases = rules[modelBaseModel];
    if (!compatibleBases) return false;

    return compatibleBases.includes(targetBaseModel);
  }

  /**
   * Get compatible models for a base model
   */
  getCompatibleModels(baseModel, allModels) {
    return allModels.filter(model => {
      return this.isCompatible(model.type, model.baseModel, baseModel);
    });
  }

  /**
   * Build compatibility matrix
   */
  buildCompatibilityMatrix(models) {
    const matrix = {};

    models.forEach(model => {
      if (!matrix[model.id]) {
        matrix[model.id] = {
          model: model,
          compatibleWith: [],
          incompatibleWith: [],
        };
      }

      models.forEach(otherModel => {
        if (model.id === otherModel.id) return;

        const compatible = this.isCompatible(
          otherModel.type,
          otherModel.baseModel,
          model.baseModel
        );

        if (compatible) {
          matrix[model.id].compatibleWith.push(otherModel.id);
        } else {
          matrix[model.id].incompatibleWith.push(otherModel.id);
        }
      });
    });

    return matrix;
  }

  /**
   * Validate workflow model compatibility
   */
  validateWorkflow(workflow, models) {
    const issues = [];
    const modelMap = new Map(models.map(m => [m.id, m]));

    // Find checkpoint node
    const checkpointNode = Object.values(workflow.nodes).find(
      node => node.type === 'CheckpointLoaderSimple'
    );

    if (!checkpointNode) {
      return { valid: true, issues: [] };
    }

    const checkpointName = checkpointNode.data.properties?.find(
      p => p.id === 'ckpt_name'
    )?.value;

    const checkpoint = models.find(m => m.name === checkpointName);
    if (!checkpoint) {
      issues.push({
        type: 'missing_model',
        severity: 'error',
        message: `Checkpoint "${checkpointName}" not found`,
      });
      return { valid: false, issues };
    }

    // Check LoRA compatibility
    Object.values(workflow.nodes).forEach(node => {
      if (node.type === 'LoraLoader') {
        const loraName = node.data.properties?.find(p => p.id === 'lora_name')?.value;
        const lora = models.find(m => m.name === loraName);

        if (!lora) {
          issues.push({
            type: 'missing_model',
            severity: 'error',
            nodeId: node.id,
            message: `LoRA "${loraName}" not found`,
          });
        } else if (!this.isCompatible('lora', lora.baseModel, checkpoint.baseModel)) {
          issues.push({
            type: 'incompatible_model',
            severity: 'warning',
            nodeId: node.id,
            message: `LoRA "${loraName}" may not be compatible with checkpoint "${checkpointName}"`,
          });
        }
      }
    });

    return {
      valid: issues.filter(i => i.severity === 'error').length === 0,
      issues,
    };
  }
}

/**
 * Model Recommendation System
 */
export class ModelRecommender {
  constructor() {
    this.usageHistory = new Map();
    this.ratings = new Map();
  }

  /**
   * Record model usage
   */
  recordUsage(modelId, context = {}) {
    if (!this.usageHistory.has(modelId)) {
      this.usageHistory.set(modelId, {
        count: 0,
        lastUsed: null,
        contexts: [],
      });
    }

    const history = this.usageHistory.get(modelId);
    history.count++;
    history.lastUsed = Date.now();
    history.contexts.push({
      timestamp: Date.now(),
      ...context,
    });

    this.usageHistory.set(modelId, history);
  }

  /**
   * Rate a model
   */
  rateModel(modelId, rating, comment = '') {
    this.ratings.set(modelId, {
      rating,
      comment,
      timestamp: Date.now(),
    });
  }

  /**
   * Get recommendations based on prompt
   */
  recommendForPrompt(prompt, models, limit = 5) {
    const lowerPrompt = prompt.toLowerCase();
    const scores = new Map();

    models.forEach(model => {
      let score = 0;

      // Tag matching
      model.tags?.forEach(tag => {
        if (lowerPrompt.includes(tag.toLowerCase())) {
          score += 10;
        }
      });

      // Usage frequency
      const usage = this.usageHistory.get(model.id);
      if (usage) {
        score += Math.log(usage.count + 1) * 2;

        // Recency bonus
        const daysSinceUse = (Date.now() - usage.lastUsed) / (1000 * 60 * 60 * 24);
        if (daysSinceUse < 7) {
          score += 5;
        }
      }

      // Rating bonus
      const rating = this.ratings.get(model.id);
      if (rating) {
        score += rating.rating * 2;
      }

      scores.set(model.id, score);
    });

    // Sort by score and return top recommendations
    return models
      .map(model => ({
        model,
        score: scores.get(model.id) || 0,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.model);
  }

  /**
   * Get popular models
   */
  getPopularModels(models, limit = 10) {
    return models
      .map(model => ({
        model,
        usage: this.usageHistory.get(model.id)?.count || 0,
      }))
      .sort((a, b) => b.usage - a.usage)
      .slice(0, limit)
      .map(item => item.model);
  }

  /**
   * Get recently used models
   */
  getRecentModels(models, limit = 10) {
    return models
      .map(model => ({
        model,
        lastUsed: this.usageHistory.get(model.id)?.lastUsed || 0,
      }))
      .filter(item => item.lastUsed > 0)
      .sort((a, b) => b.lastUsed - a.lastUsed)
      .slice(0, limit)
      .map(item => item.model);
  }

  /**
   * Get similar models
   */
  getSimilarModels(modelId, models, limit = 5) {
    const targetModel = models.find(m => m.id === modelId);
    if (!targetModel) return [];

    const scores = new Map();

    models.forEach(model => {
      if (model.id === modelId) return;

      let score = 0;

      // Same type
      if (model.type === targetModel.type) {
        score += 10;
      }

      // Same base model
      if (model.baseModel === targetModel.baseModel) {
        score += 15;
      }

      // Shared tags
      const sharedTags = model.tags?.filter(tag =>
        targetModel.tags?.includes(tag)
      ).length || 0;
      score += sharedTags * 5;

      scores.set(model.id, score);
    });

    return models
      .filter(m => m.id !== modelId)
      .map(model => ({
        model,
        score: scores.get(model.id) || 0,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.model);
  }

  /**
   * Export usage data
   */
  exportUsageData() {
    return {
      timestamp: new Date().toISOString(),
      usageHistory: Object.fromEntries(this.usageHistory),
      ratings: Object.fromEntries(this.ratings),
    };
  }

  /**
   * Import usage data
   */
  importUsageData(data) {
    if (data.usageHistory) {
      this.usageHistory = new Map(Object.entries(data.usageHistory));
    }
    if (data.ratings) {
      this.ratings = new Map(Object.entries(data.ratings));
    }
  }
}

/**
 * Model Usage Analytics
 */
export class ModelAnalytics {
  constructor() {
    this.analytics = new Map();
  }

  /**
   * Track model usage
   */
  trackUsage(modelId, duration, success = true, metadata = {}) {
    if (!this.analytics.has(modelId)) {
      this.analytics.set(modelId, {
        totalUsage: 0,
        successfulUsage: 0,
        failedUsage: 0,
        totalDuration: 0,
        avgDuration: 0,
        lastUsed: null,
        metadata: [],
      });
    }

    const stats = this.analytics.get(modelId);
    stats.totalUsage++;
    if (success) {
      stats.successfulUsage++;
    } else {
      stats.failedUsage++;
    }
    stats.totalDuration += duration;
    stats.avgDuration = stats.totalDuration / stats.totalUsage;
    stats.lastUsed = Date.now();
    stats.metadata.push({
      timestamp: Date.now(),
      duration,
      success,
      ...metadata,
    });

    this.analytics.set(modelId, stats);
  }

  /**
   * Get analytics for a model
   */
  getModelAnalytics(modelId) {
    return this.analytics.get(modelId);
  }

  /**
   * Get all analytics
   */
  getAllAnalytics() {
    return Array.from(this.analytics.entries()).map(([modelId, stats]) => ({
      modelId,
      ...stats,
    }));
  }

  /**
   * Get top performing models
   */
  getTopPerformingModels(limit = 10) {
    return this.getAllAnalytics()
      .sort((a, b) => {
        const scoreA = (a.successfulUsage / a.totalUsage) * 100 - a.avgDuration;
        const scoreB = (b.successfulUsage / b.totalUsage) * 100 - b.avgDuration;
        return scoreB - scoreA;
      })
      .slice(0, limit);
  }

  /**
   * Export analytics
   */
  exportAnalytics() {
    return {
      timestamp: new Date().toISOString(),
      analytics: Object.fromEntries(this.analytics),
    };
  }

  /**
   * Clear analytics
   */
  clearAnalytics() {
    this.analytics.clear();
  }
}

export default {
  ModelDetector,
  ModelBenchmark,
  CompatibilityChecker,
  ModelRecommender,
  ModelAnalytics,
};

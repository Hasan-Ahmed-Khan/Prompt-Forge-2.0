import { describe, it, expect, beforeEach } from 'vitest';
import {
  ModelDetector,
  ModelBenchmark,
  CompatibilityChecker,
  ModelRecommender,
  ModelAnalytics,
} from '../renderer/utils/modelManagement';

describe('Model Management', () => {
  describe('ModelDetector', () => {
    let detector;

    beforeEach(() => {
      detector = new ModelDetector();
    });

    it('should detect checkpoint models', () => {
      expect(detector.detectModelType('model.ckpt')).toBe('checkpoint');
      expect(detector.detectModelType('model.safetensors')).toBe('checkpoint');
    });

    it('should detect LoRA models', () => {
      expect(detector.detectModelType('my_lora.safetensors')).toBe('lora');
    });

    it('should detect ControlNet models', () => {
      expect(detector.detectModelType('controlnet_canny.pth')).toBe('controlnet');
    });

    it('should detect VAE models', () => {
      expect(detector.detectModelType('vae-ft-mse.safetensors')).toBe('vae');
    });

    it('should detect base model from filename', () => {
      expect(detector.detectBaseModel('sd_v1-5_model.ckpt')).toBe('sd15');
      expect(detector.detectBaseModel('sdxl_base.safetensors')).toBe('sdxl');
      expect(detector.detectBaseModel('flux_model.safetensors')).toBe('flux');
    });

    it('should extract metadata from filename', () => {
      const metadata = detector.extractMetadata('anime_sd15_model.ckpt');
      expect(metadata.type).toBe('checkpoint');
      expect(metadata.baseModel).toBe('sd15');
      expect(metadata.tags).toContain('anime');
    });

    it('should categorize models', () => {
      const models = [
        { id: '1', name: 'model.ckpt', metadata: {} },
        { id: '2', name: 'lora.safetensors', metadata: {} },
        { id: '3', name: 'controlnet.pth', metadata: {} },
      ];

      const categorized = detector.categorizeModels(models);
      expect(categorized.checkpoint).toHaveLength(1);
      expect(categorized.lora).toHaveLength(1);
      expect(categorized.controlnet).toHaveLength(1);
    });
  });

  describe('ModelBenchmark', () => {
    let benchmark;

    beforeEach(() => {
      benchmark = new ModelBenchmark();
    });

    it('should run a benchmark', async () => {
      const results = await benchmark.runBenchmark('model1', '/path/to/model', {
        iterations: 3,
      });

      expect(results.modelId).toBe('model1');
      expect(results.durations).toHaveLength(3);
      expect(results.avgDuration).toBeGreaterThan(0);
    });

    it('should get benchmark results', async () => {
      await benchmark.runBenchmark('model1', '/path/to/model');
      const results = benchmark.getBenchmark('model1');

      expect(results).toBeDefined();
      expect(results.modelId).toBe('model1');
    });

    it('should compare models', async () => {
      await benchmark.runBenchmark('model1', '/path/to/model1');
      await benchmark.runBenchmark('model2', '/path/to/model2');

      const comparison = benchmark.compareModels(['model1', 'model2']);
      expect(comparison).toHaveLength(2);
      expect(comparison[0].score).toBeGreaterThanOrEqual(comparison[1].score);
    });

    it('should calculate performance score', async () => {
      const results = await benchmark.runBenchmark('model1', '/path/to/model');
      const score = benchmark.calculateScore(results);

      expect(score).toBeGreaterThan(0);
    });

    it('should export benchmarks', async () => {
      await benchmark.runBenchmark('model1', '/path/to/model');
      const exported = benchmark.exportBenchmarks();

      expect(exported.timestamp).toBeDefined();
      expect(exported.benchmarks.model1).toBeDefined();
    });

    it('should clear benchmarks', async () => {
      await benchmark.runBenchmark('model1', '/path/to/model');
      benchmark.clearBenchmarks();

      expect(benchmark.getBenchmark('model1')).toBeUndefined();
    });
  });

  describe('CompatibilityChecker', () => {
    let checker;

    beforeEach(() => {
      checker = new CompatibilityChecker();
    });

    it('should check LoRA compatibility with SD1.5', () => {
      expect(checker.isCompatible('lora', 'sd15', 'sd15')).toBe(true);
      expect(checker.isCompatible('lora', 'sd15', 'sdxl')).toBe(false);
    });

    it('should check LoRA compatibility with SDXL', () => {
      expect(checker.isCompatible('lora', 'sdxl', 'sdxl')).toBe(true);
      expect(checker.isCompatible('lora', 'sdxl', 'sd15')).toBe(false);
    });

    it('should get compatible models', () => {
      const models = [
        { id: '1', type: 'lora', baseModel: 'sd15' },
        { id: '2', type: 'lora', baseModel: 'sdxl' },
        { id: '3', type: 'controlnet', baseModel: 'sd15' },
      ];

      const compatible = checker.getCompatibleModels('sd15', models);
      expect(compatible.length).toBeGreaterThan(0);
      expect(compatible.every(m => m.baseModel === 'sd15' || m.baseModel === 'sd2')).toBe(true);
    });

    it('should build compatibility matrix', () => {
      const models = [
        { id: '1', type: 'checkpoint', baseModel: 'sd15' },
        { id: '2', type: 'lora', baseModel: 'sd15' },
        { id: '3', type: 'lora', baseModel: 'sdxl' },
      ];

      const matrix = checker.buildCompatibilityMatrix(models);
      expect(matrix['1']).toBeDefined();
      expect(matrix['1'].compatibleWith).toBeDefined();
    });

    it('should validate workflow compatibility', () => {
      const workflow = {
        nodes: {
          '1': {
            type: 'CheckpointLoaderSimple',
            data: {
              properties: [{ id: 'ckpt_name', value: 'sd15_model.ckpt' }],
            },
          },
          '2': {
            type: 'LoraLoader',
            data: {
              properties: [{ id: 'lora_name', value: 'sd15_lora.safetensors' }],
            },
          },
        },
      };

      const models = [
        { id: '1', name: 'sd15_model.ckpt', type: 'checkpoint', baseModel: 'sd15' },
        { id: '2', name: 'sd15_lora.safetensors', type: 'lora', baseModel: 'sd15' },
      ];

      const validation = checker.validateWorkflow(workflow, models);
      expect(validation.valid).toBe(true);
    });
  });

  describe('ModelRecommender', () => {
    let recommender;

    beforeEach(() => {
      recommender = new ModelRecommender();
    });

    it('should record model usage', () => {
      recommender.recordUsage('model1', { prompt: 'test' });
      recommender.recordUsage('model1', { prompt: 'test2' });

      const history = recommender.usageHistory.get('model1');
      expect(history.count).toBe(2);
    });

    it('should rate a model', () => {
      recommender.rateModel('model1', 5, 'Great model');
      const rating = recommender.ratings.get('model1');

      expect(rating.rating).toBe(5);
      expect(rating.comment).toBe('Great model');
    });

    it('should recommend models for prompt', () => {
      const models = [
        { id: '1', name: 'anime_model', tags: ['anime'], type: 'checkpoint' },
        { id: '2', name: 'realistic_model', tags: ['realistic'], type: 'checkpoint' },
      ];

      recommender.recordUsage('1');
      const recommendations = recommender.recommendForPrompt('anime girl', models);

      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations[0].id).toBe('1');
    });

    it('should get popular models', () => {
      const models = [
        { id: '1', name: 'model1' },
        { id: '2', name: 'model2' },
      ];

      recommender.recordUsage('1');
      recommender.recordUsage('1');
      recommender.recordUsage('2');

      const popular = recommender.getPopularModels(models);
      expect(popular[0].id).toBe('1');
    });

    it('should get recent models', () => {
      const models = [
        { id: '1', name: 'model1' },
        { id: '2', name: 'model2' },
      ];

      recommender.recordUsage('1');
      recommender.recordUsage('2');

      const recent = recommender.getRecentModels(models);
      expect(recent.length).toBeGreaterThan(0);
    });

    it('should get similar models', () => {
      const models = [
        { id: '1', name: 'model1', type: 'checkpoint', baseModel: 'sd15', tags: ['anime'] },
        { id: '2', name: 'model2', type: 'checkpoint', baseModel: 'sd15', tags: ['anime'] },
        { id: '3', name: 'model3', type: 'checkpoint', baseModel: 'sdxl', tags: ['realistic'] },
      ];

      const similar = recommender.getSimilarModels('1', models);
      expect(similar.length).toBeGreaterThan(0);
      expect(similar[0].id).toBe('2');
    });

    it('should export usage data', () => {
      recommender.recordUsage('model1');
      const exported = recommender.exportUsageData();

      expect(exported.timestamp).toBeDefined();
      expect(exported.usageHistory.model1).toBeDefined();
    });

    it('should import usage data', () => {
      const data = {
        usageHistory: {
          model1: { count: 5, lastUsed: Date.now(), contexts: [] },
        },
        ratings: {
          model1: { rating: 5, comment: 'Great' },
        },
      };

      recommender.importUsageData(data);
      expect(recommender.usageHistory.get('model1').count).toBe(5);
    });
  });

  describe('ModelAnalytics', () => {
    let analytics;

    beforeEach(() => {
      analytics = new ModelAnalytics();
    });

    it('should track model usage', () => {
      analytics.trackUsage('model1', 1000, true);
      const stats = analytics.getModelAnalytics('model1');

      expect(stats.totalUsage).toBe(1);
      expect(stats.successfulUsage).toBe(1);
    });

    it('should track failed usage', () => {
      analytics.trackUsage('model1', 1000, false);
      const stats = analytics.getModelAnalytics('model1');

      expect(stats.failedUsage).toBe(1);
    });

    it('should calculate average duration', () => {
      analytics.trackUsage('model1', 1000, true);
      analytics.trackUsage('model1', 2000, true);

      const stats = analytics.getModelAnalytics('model1');
      expect(stats.avgDuration).toBe(1500);
    });

    it('should get all analytics', () => {
      analytics.trackUsage('model1', 1000, true);
      analytics.trackUsage('model2', 1500, true);

      const allStats = analytics.getAllAnalytics();
      expect(allStats).toHaveLength(2);
    });

    it('should get top performing models', () => {
      analytics.trackUsage('model1', 1000, true);
      analytics.trackUsage('model1', 1000, true);
      analytics.trackUsage('model2', 2000, true);

      const top = analytics.getTopPerformingModels();
      expect(top.length).toBeGreaterThan(0);
    });

    it('should export analytics', () => {
      analytics.trackUsage('model1', 1000, true);
      const exported = analytics.exportAnalytics();

      expect(exported.timestamp).toBeDefined();
      expect(exported.analytics.model1).toBeDefined();
    });

    it('should clear analytics', () => {
      analytics.trackUsage('model1', 1000, true);
      analytics.clearAnalytics();

      expect(analytics.getModelAnalytics('model1')).toBeUndefined();
    });
  });
});

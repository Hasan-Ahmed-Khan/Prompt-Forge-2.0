/**
 * Error Handling Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
const {
  PromptForgeError,
  GPUMemoryError,
  SystemMemoryError,
  ModelNotFoundError,
  ModelCorruptedError,
  ModelIncompatibleError,
  WorkflowError,
  NetworkError,
  PythonBridgeError,
  CloudGPUError,
} = require('../main/errors/ErrorTypes');
import ErrorHandler from '../main/errors/ErrorHandler';
import ErrorRecoveryService from '../main/errors/ErrorRecoveryService';

describe('Error Types', () => {
  it('should create GPUMemoryError with correct properties', () => {
    const error = new GPUMemoryError(16, 8, { modelId: 'test-model' });
    
    expect(error).toBeInstanceOf(GPUMemoryError);
    expect(error).toBeInstanceOf(PromptForgeError);
    expect(error.resourceType).toBe('gpu');
    expect(error.required).toBe(16);
    expect(error.available).toBe(8);
    expect(error.details.deficit).toBe(8);
    expect(error.category).toBe('resource');
  });

  it('should create ModelNotFoundError with correct properties', () => {
    const error = new ModelNotFoundError('/path/to/model.safetensors');
    
    expect(error).toBeInstanceOf(ModelNotFoundError);
    expect(error.modelPath).toBe('/path/to/model.safetensors');
    expect(error.errorType).toBe('not_found');
    expect(error.category).toBe('model');
  });

  it('should create WorkflowError with correct properties', () => {
    const error = new WorkflowError(
      'Invalid connection',
      'node-123',
      'KSampler',
      'validation'
    );
    
    expect(error).toBeInstanceOf(WorkflowError);
    expect(error.nodeId).toBe('node-123');
    expect(error.nodeType).toBe('KSampler');
    expect(error.stage).toBe('validation');
    expect(error.category).toBe('workflow');
  });

  it('should serialize error to JSON', () => {
    const error = new GPUMemoryError(16, 8);
    const json = error.toJSON();
    
    expect(json).toHaveProperty('name');
    expect(json).toHaveProperty('message');
    expect(json).toHaveProperty('code');
    expect(json).toHaveProperty('category');
    expect(json).toHaveProperty('details');
    expect(json).toHaveProperty('timestamp');
  });
});

describe('ErrorHandler', () => {
  let errorHandler;
  let mockServices;

  beforeEach(() => {
    mockServices = {
      cloudGPUService: {
        isAvailable: vi.fn(() => true),
        getAvailableProviders: vi.fn(() => ['runpod', 'vastai']),
      },
      modelRegistry: {
        findSmallerAlternatives: vi.fn(() => [
          { id: 'smaller-model', size: 4 },
        ]),
        findSimilarModels: vi.fn(() => [
          { id: 'similar-model', path: '/path/to/similar.safetensors' },
        ]),
        findCompatibleModels: vi.fn(() => [
          { id: 'compatible-model' },
        ]),
      },
      resourceManager: {
        autoUnloadModels: vi.fn(async () => ({
          freedMemory: 8,
          unloadedModels: ['model-1'],
        })),
        clearAllModels: vi.fn(() => ({
          cleared: 2,
        })),
      },
      modelDownloader: {
        searchModel: vi.fn(async () => [
          { source: 'huggingface', url: 'https://...' },
        ]),
      },
      logger: {
        error: vi.fn(),
      },
    };

    errorHandler = new ErrorHandler(mockServices);
  });

  it('should handle GPU memory error', async () => {
    const error = new GPUMemoryError(16, 8);
    const result = await errorHandler.handleError(error, { modelId: 'test-model' });
    
    expect(result).toHaveProperty('error');
    expect(result).toHaveProperty('recovery');
    expect(result).toHaveProperty('userMessage');
    expect(result.recovery.strategies).toBeInstanceOf(Array);
    expect(result.recovery.strategies.length).toBeGreaterThan(0);
  });

  it('should provide unload models strategy for GPU memory error', async () => {
    const error = new GPUMemoryError(16, 8);
    const result = await errorHandler.handleError(error);
    
    const unloadStrategy = result.recovery.strategies.find(
      s => s.id === 'unload-models'
    );
    
    expect(unloadStrategy).toBeDefined();
    expect(unloadStrategy.automatic).toBe(true);
  });

  it('should handle model not found error', async () => {
    const error = new ModelNotFoundError('/path/to/model.safetensors');
    const result = await errorHandler.handleError(error);
    
    expect(result.recovery.strategies).toBeInstanceOf(Array);
    const downloadStrategy = result.recovery.strategies.find(
      s => s.id === 'download-model'
    );
    expect(downloadStrategy).toBeDefined();
  });

  it('should handle workflow error', async () => {
    const error = new WorkflowError(
      'Invalid connection',
      'node-123',
      'KSampler',
      'validation'
    );
    const result = await errorHandler.handleError(error);
    
    expect(result.recovery.strategies).toBeInstanceOf(Array);
    expect(result.recovery.strategies.length).toBeGreaterThan(0);
  });

  it('should provide user-friendly messages', () => {
    const gpuError = new GPUMemoryError(16, 8);
    const message = errorHandler.getUserFriendlyMessage(gpuError);
    
    expect(message).toContain('GPU');
    expect(message).toContain('memory');
    expect(typeof message).toBe('string');
  });

  it('should track error history', async () => {
    const error1 = new GPUMemoryError(16, 8);
    const error2 = new ModelNotFoundError('/path/to/model');
    
    await errorHandler.handleError(error1);
    await errorHandler.handleError(error2);
    
    const history = errorHandler.getErrorHistory();
    expect(history.length).toBe(2);
    expect(history[0].error.type).toBe('ModelNotFoundError');
    expect(history[1].error.type).toBe('GPUMemoryError');
  });

  it('should provide error statistics', async () => {
    await errorHandler.handleError(new GPUMemoryError(16, 8));
    await errorHandler.handleError(new ModelNotFoundError('/path/to/model'));
    await errorHandler.handleError(new GPUMemoryError(12, 6));
    
    const stats = errorHandler.getErrorStatistics();
    
    expect(stats.total).toBe(3);
    expect(stats.byCategory.resource).toBe(2);
    expect(stats.byCategory.model).toBe(1);
    expect(stats.byType.GPUMemoryError).toBe(2);
  });
});

describe('ErrorRecoveryService', () => {
  let errorHandler;
  let recoveryService;

  beforeEach(() => {
    errorHandler = new ErrorHandler({
      logger: { error: vi.fn() },
    });
    recoveryService = new ErrorRecoveryService(errorHandler);
  });

  it('should attempt automatic recovery', async () => {
    const error = new NetworkError('Connection failed', 'https://api.example.com', 500);
    const result = await recoveryService.attemptRecovery(error);
    
    expect(result).toHaveProperty('success');
    expect(result).toHaveProperty('message');
  });

  it('should limit retry attempts', async () => {
    const error = new NetworkError('Connection failed', 'https://api.example.com', 500);
    
    // Mock the error handler to return no automatic strategies
    const originalHandleError = recoveryService.errorHandler.handleError;
    recoveryService.errorHandler.handleError = vi.fn().mockResolvedValue({
      recovery: {
        strategies: [],
        recommendedStrategy: null
      }
    });
    
    // Attempt recovery multiple times (should fail after max retries)
    await recoveryService.attemptRecovery(error);
    await recoveryService.attemptRecovery(error);
    await recoveryService.attemptRecovery(error);
    const result4 = await recoveryService.attemptRecovery(error);
    
    // After 3 attempts, the 4th should indicate max retries reached
    expect(result4.success).toBe(false);
    expect(result4.requiresUserAction).toBe(true);
    expect(result4.message).toContain('Maximum recovery attempts');
    
    // Restore original
    recoveryService.errorHandler.handleError = originalHandleError;
  });

  it('should reset attempts after successful recovery', async () => {
    const error = new NetworkError('Connection failed', 'https://api.example.com', 500);
    
    await recoveryService.attemptRecovery(error);
    recoveryService.resetAttempts(error, {});
    
    const stats = recoveryService.getStatistics();
    expect(stats.activeAttempts).toBe(0);
  });

  it('should retry with exponential backoff', async () => {
    let attempts = 0;
    const operation = vi.fn(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Temporary failure');
      }
      return 'success';
    });

    const result = await recoveryService.retryWithBackoff(operation, 3, 100);
    
    expect(result).toBe('success');
    expect(attempts).toBe(3);
  });

  it('should provide recovery statistics', async () => {
    const error1 = new NetworkError('Connection failed', 'https://api.example.com', 500);
    const error2 = new GPUMemoryError(16, 8);
    
    await recoveryService.attemptRecovery(error1);
    await recoveryService.attemptRecovery(error2);
    
    const stats = recoveryService.getStatistics();
    expect(stats.activeAttempts).toBeGreaterThan(0);
  });
});

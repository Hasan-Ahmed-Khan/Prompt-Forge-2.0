/**
 * Error Handler
 * Centralized error handling with recovery strategies and user-friendly messages
 */

const {
  PromptForgeError,
  ResourceError,
  GPUMemoryError,
  SystemMemoryError,
  ModelError,
  ModelNotFoundError,
  ModelCorruptedError,
  ModelIncompatibleError,
  WorkflowError,
  NetworkError,
  PythonBridgeError,
  CloudGPUError,
} = require('./ErrorTypes');

class ErrorHandler {
  constructor(options = {}) {
    this.cloudGPUService = options.cloudGPUService;
    this.modelRegistry = options.modelRegistry;
    this.modelDownloader = options.modelDownloader;
    this.resourceManager = options.resourceManager;
    this.logger = options.logger || console;
    this.errorHistory = [];
    this.maxHistorySize = options.maxHistorySize || 100;
  }

  /**
   * Handle error with automatic recovery
   */
  async handleError(error, context = {}) {
    // Log error
    this.logError(error, context);

    // Add to history
    this.addToHistory(error, context);

    // Determine error type and apply recovery strategy
    let recovery = null;

    if (error instanceof GPUMemoryError) {
      recovery = await this.handleGPUMemoryError(error, context);
    } else if (error instanceof SystemMemoryError) {
      recovery = await this.handleSystemMemoryError(error, context);
    } else if (error instanceof ModelNotFoundError) {
      recovery = await this.handleModelNotFoundError(error, context);
    } else if (error instanceof ModelCorruptedError) {
      recovery = await this.handleModelCorruptedError(error, context);
    } else if (error instanceof ModelIncompatibleError) {
      recovery = await this.handleModelIncompatibleError(error, context);
    } else if (error instanceof WorkflowError) {
      recovery = await this.handleWorkflowError(error, context);
    } else if (error instanceof NetworkError) {
      recovery = await this.handleNetworkError(error, context);
    } else if (error instanceof PythonBridgeError) {
      recovery = await this.handlePythonBridgeError(error, context);
    } else if (error instanceof CloudGPUError) {
      recovery = await this.handleCloudGPUError(error, context);
    } else {
      recovery = this.handleGenericError(error, context);
    }

    return {
      error: this.formatError(error),
      recovery,
      userMessage: this.getUserFriendlyMessage(error),
      technicalDetails: this.getTechnicalDetails(error),
    };
  }

  /**
   * Handle GPU memory errors
   */
  async handleGPUMemoryError(error, context) {
    const strategies = [];

    // Strategy 1: Unload unused models
    if (this.resourceManager) {
      strategies.push({
        id: 'unload-models',
        name: 'Unload Unused Models',
        description: 'Free up GPU memory by unloading models that are not currently in use',
        action: async () => {
          const result = await this.resourceManager.autoUnloadModels(error.required);
          return {
            success: result.freedMemory >= error.deficit,
            message: `Freed ${result.freedMemory}GB of GPU memory`,
            data: result,
          };
        },
        automatic: true,
      });
    }

    // Strategy 2: Use CPU fallback
    strategies.push({
      id: 'cpu-fallback',
      name: 'Use CPU Processing',
      description: 'Process on CPU instead of GPU (slower but will work)',
      action: async () => {
        return {
          success: true,
          message: 'Switched to CPU processing',
          data: { backend: 'cpu' },
        };
      },
      automatic: false,
    });

    // Strategy 3: Use cloud GPU
    if (this.cloudGPUService && this.cloudGPUService.isAvailable()) {
      strategies.push({
        id: 'cloud-gpu',
        name: 'Use Cloud GPU',
        description: 'Process on cloud GPU service (requires API key)',
        action: async () => {
          const providers = this.cloudGPUService.getAvailableProviders();
          return {
            success: true,
            message: 'Cloud GPU available',
            data: { providers },
          };
        },
        automatic: false,
      });
    }

    // Strategy 4: Use smaller model
    if (this.modelRegistry && context.modelId) {
      strategies.push({
        id: 'smaller-model',
        name: 'Use Smaller Model',
        description: 'Switch to a smaller model that fits in available memory',
        action: async () => {
          const alternatives = this.modelRegistry.findSmallerAlternatives(
            context.modelId,
            error.available
          );
          return {
            success: alternatives.length > 0,
            message: `Found ${alternatives.length} smaller alternatives`,
            data: { alternatives },
          };
        },
        automatic: false,
      });
    }

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle system memory errors
   */
  async handleSystemMemoryError(error, context) {
    const strategies = [];

    // Strategy 1: Clear cache
    strategies.push({
      id: 'clear-cache',
      name: 'Clear Cache',
      description: 'Clear cached data to free up system memory',
      action: async () => {
        if (this.resourceManager) {
          const result = this.resourceManager.clearAllModels();
          return {
            success: true,
            message: 'Cache cleared',
            data: result,
          };
        }
        return { success: false, message: 'Resource manager not available' };
      },
      automatic: true,
    });

    // Strategy 2: Reduce batch size
    if (context.batchSize && context.batchSize > 1) {
      strategies.push({
        id: 'reduce-batch',
        name: 'Reduce Batch Size',
        description: `Reduce batch size from ${context.batchSize} to 1`,
        action: async () => {
          return {
            success: true,
            message: 'Batch size reduced',
            data: { batchSize: 1 },
          };
        },
        automatic: false,
      });
    }

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle model not found errors
   */
  async handleModelNotFoundError(error, context) {
    const strategies = [];

    // Strategy 1: Download model
    if (this.modelDownloader) {
      strategies.push({
        id: 'download-model',
        name: 'Download Model',
        description: `Download ${error.modelPath} from available sources`,
        action: async () => {
          // Try to find model in HuggingFace or CivitAI
          const searchResults = await this.modelDownloader.searchModel(error.modelPath);
          return {
            success: searchResults.length > 0,
            message: `Found ${searchResults.length} sources`,
            data: { sources: searchResults },
          };
        },
        automatic: false,
      });
    }

    // Strategy 2: Use alternative model
    if (this.modelRegistry) {
      strategies.push({
        id: 'alternative-model',
        name: 'Use Alternative Model',
        description: 'Use a similar model that is already installed',
        action: async () => {
          const alternatives = this.modelRegistry.findSimilarModels(error.modelPath);
          return {
            success: alternatives.length > 0,
            message: `Found ${alternatives.length} alternatives`,
            data: { alternatives },
          };
        },
        automatic: false,
      });
    }

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle model corrupted errors
   */
  async handleModelCorruptedError(error, context) {
    const strategies = [];

    // Strategy 1: Re-download model
    if (this.modelDownloader) {
      strategies.push({
        id: 'redownload-model',
        name: 'Re-download Model',
        description: 'Delete corrupted file and download again',
        action: async () => {
          return {
            success: true,
            message: 'Ready to re-download',
            data: { modelPath: error.modelPath },
          };
        },
        automatic: false,
      });
    }

    // Strategy 2: Use alternative model
    if (this.modelRegistry) {
      strategies.push({
        id: 'alternative-model',
        name: 'Use Alternative Model',
        description: 'Use a different model instead',
        action: async () => {
          const alternatives = this.modelRegistry.findSimilarModels(error.modelPath);
          return {
            success: alternatives.length > 0,
            message: `Found ${alternatives.length} alternatives`,
            data: { alternatives },
          };
        },
        automatic: false,
      });
    }

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle model incompatible errors
   */
  async handleModelIncompatibleError(error, context) {
    const strategies = [];

    // Strategy 1: Find compatible model
    if (this.modelRegistry) {
      strategies.push({
        id: 'compatible-model',
        name: 'Find Compatible Model',
        description: 'Find a model compatible with your hardware',
        action: async () => {
          const compatible = this.modelRegistry.findCompatibleModels(context.hardwareInfo);
          return {
            success: compatible.length > 0,
            message: `Found ${compatible.length} compatible models`,
            data: { models: compatible },
          };
        },
        automatic: false,
      });
    }

    // Strategy 2: Use cloud GPU
    if (this.cloudGPUService && this.cloudGPUService.isAvailable()) {
      strategies.push({
        id: 'cloud-gpu',
        name: 'Use Cloud GPU',
        description: 'Run on cloud GPU with better compatibility',
        action: async () => {
          const providers = this.cloudGPUService.getAvailableProviders();
          return {
            success: true,
            message: 'Cloud GPU available',
            data: { providers },
          };
        },
        automatic: false,
      });
    }

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle workflow errors
   */
  async handleWorkflowError(error, context) {
    const strategies = [];

    // Strategy 1: Fix validation errors
    if (error.stage === 'validation') {
      strategies.push({
        id: 'fix-validation',
        name: 'Fix Validation Errors',
        description: 'Automatically fix common validation issues',
        action: async () => {
          return {
            success: true,
            message: 'Validation fixes available',
            data: {
              nodeId: error.nodeId,
              suggestions: this.getValidationFixes(error),
            },
          };
        },
        automatic: false,
      });
    }

    // Strategy 2: Use fallback workflow
    strategies.push({
      id: 'fallback-workflow',
      name: 'Use Fallback Workflow',
      description: 'Use a simpler workflow that is more likely to succeed',
      action: async () => {
        return {
          success: true,
          message: 'Fallback workflow available',
          data: { workflow: this.generateFallbackWorkflow(error, context) },
        };
      },
      automatic: false,
    });

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle network errors
   */
  async handleNetworkError(error, context) {
    const strategies = [];

    // Strategy 1: Retry with exponential backoff
    strategies.push({
      id: 'retry',
      name: 'Retry Request',
      description: 'Retry the request with exponential backoff',
      action: async () => {
        return {
          success: true,
          message: 'Ready to retry',
          data: { retryCount: context.retryCount || 0 },
        };
      },
      automatic: true,
    });

    // Strategy 2: Use offline mode
    strategies.push({
      id: 'offline-mode',
      name: 'Use Offline Mode',
      description: 'Continue with local resources only',
      action: async () => {
        return {
          success: true,
          message: 'Switched to offline mode',
          data: { offline: true },
        };
      },
      automatic: false,
    });

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle Python bridge errors
   */
  async handlePythonBridgeError(error, context) {
    const strategies = [];

    // Strategy 1: Restart Python process
    strategies.push({
      id: 'restart-python',
      name: 'Restart Python Process',
      description: 'Restart the Python runtime',
      action: async () => {
        return {
          success: true,
          message: 'Ready to restart Python',
          data: { operation: error.operation },
        };
      },
      automatic: true,
    });

    // Strategy 2: Use alternative backend
    strategies.push({
      id: 'alternative-backend',
      name: 'Use Alternative Backend',
      description: 'Try a different execution backend',
      action: async () => {
        return {
          success: true,
          message: 'Alternative backends available',
          data: { backends: ['onnx', 'cpu'] },
        };
      },
      automatic: false,
    });

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle cloud GPU errors
   */
  async handleCloudGPUError(error, context) {
    const strategies = [];

    // Strategy 1: Try different provider
    if (this.cloudGPUService) {
      strategies.push({
        id: 'different-provider',
        name: 'Try Different Provider',
        description: 'Switch to a different cloud GPU provider',
        action: async () => {
          const providers = this.cloudGPUService.getAvailableProviders()
            .filter(p => p !== error.provider);
          return {
            success: providers.length > 0,
            message: `${providers.length} alternative providers available`,
            data: { providers },
          };
        },
        automatic: false,
      });
    }

    // Strategy 2: Fall back to local processing
    strategies.push({
      id: 'local-fallback',
      name: 'Use Local Processing',
      description: 'Process locally instead of using cloud GPU',
      action: async () => {
        return {
          success: true,
          message: 'Switched to local processing',
          data: { backend: 'local' },
        };
      },
      automatic: false,
    });

    return {
      strategies,
      recommendedStrategy: strategies[0]?.id,
    };
  }

  /**
   * Handle generic errors
   */
  handleGenericError(error, context) {
    return {
      strategies: [
        {
          id: 'retry',
          name: 'Retry Operation',
          description: 'Try the operation again',
          action: async () => {
            return {
              success: true,
              message: 'Ready to retry',
              data: {},
            };
          },
          automatic: false,
        },
      ],
      recommendedStrategy: 'retry',
    };
  }

  /**
   * Get user-friendly error message
   */
  getUserFriendlyMessage(error) {
    if (error instanceof GPUMemoryError) {
      return `Your GPU doesn't have enough memory for this operation. You can try using a smaller model, processing on CPU, or using cloud GPU.`;
    }

    if (error instanceof SystemMemoryError) {
      return `Your system is running low on memory. Try closing other applications or reducing the batch size.`;
    }

    if (error instanceof ModelNotFoundError) {
      return `The model "${error.modelPath}" was not found. Would you like to download it or use an alternative?`;
    }

    if (error instanceof ModelCorruptedError) {
      return `The model file appears to be corrupted. You may need to re-download it.`;
    }

    if (error instanceof ModelIncompatibleError) {
      return `This model is not compatible with your hardware. Try using a different model or cloud GPU.`;
    }

    if (error instanceof WorkflowError) {
      return `There was an error in the workflow at node "${error.nodeType}". Check the node configuration and try again.`;
    }

    if (error instanceof NetworkError) {
      return `Network connection failed. Check your internet connection and try again.`;
    }

    if (error instanceof PythonBridgeError) {
      return `There was an error communicating with the Python runtime. The system will attempt to restart it.`;
    }

    if (error instanceof CloudGPUError) {
      return `Cloud GPU service encountered an error. You can try a different provider or process locally.`;
    }

    return error.message || 'An unexpected error occurred. Please try again.';
  }

  /**
   * Get technical details for debugging
   */
  getTechnicalDetails(error) {
    if (error instanceof PromptForgeError) {
      return error.toJSON();
    }

    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: Date.now(),
    };
  }

  /**
   * Format error for API response
   */
  formatError(error) {
    return {
      type: error.constructor.name,
      message: error.message,
      code: error.code,
      category: error.category,
      recoverable: error.recoverable !== false,
      timestamp: error.timestamp || Date.now(),
    };
  }

  /**
   * Log error
   */
  logError(error, context) {
    this.logger.error('Error occurred:', {
      error: this.formatError(error),
      context,
      stack: error.stack,
    });
  }

  /**
   * Add error to history
   */
  addToHistory(error, context) {
    this.errorHistory.unshift({
      error: this.formatError(error),
      context,
      timestamp: Date.now(),
    });

    // Limit history size
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory = this.errorHistory.slice(0, this.maxHistorySize);
    }
  }

  /**
   * Get error history
   */
  getErrorHistory(limit = 50) {
    return this.errorHistory.slice(0, limit);
  }

  /**
   * Get error statistics
   */
  getErrorStatistics() {
    const stats = {
      total: this.errorHistory.length,
      byCategory: {},
      byType: {},
      recent: this.errorHistory.slice(0, 10),
    };

    for (const entry of this.errorHistory) {
      const category = entry.error.category || 'unknown';
      const type = entry.error.type || 'unknown';

      stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;
      stats.byType[type] = (stats.byType[type] || 0) + 1;
    }

    return stats;
  }

  /**
   * Helper: Get validation fixes
   */
  getValidationFixes(error) {
    // Return suggested fixes based on error details
    return [];
  }

  /**
   * Helper: Generate fallback workflow
   */
  generateFallbackWorkflow(error, context) {
    // Generate a simpler workflow
    return null;
  }
}

module.exports = ErrorHandler;

const { ipcMain } = require('electron');

/**
 * IPC Handlers for Model Loading Optimization
 * Connects frontend to model optimization backend
 */
class ModelOptimizationHandlers {
  constructor(modelLoadingOptimizer) {
    this.optimizer = modelLoadingOptimizer;
    this.setupHandlers();
  }

  setupHandlers() {
    // Get optimization metrics
    ipcMain.handle('model-optimization:get-metrics', async () => {
      try {
        return {
          success: true,
          metrics: this.optimizer.getMetrics()
        };
      } catch (error) {
        console.error('Failed to get optimization metrics:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Get loaded models
    ipcMain.handle('model-optimization:get-loaded-models', async () => {
      try {
        return {
          success: true,
          models: this.optimizer.getLoadedModels()
        };
      } catch (error) {
        console.error('Failed to get loaded models:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Get optimization recommendations
    ipcMain.handle('model-optimization:get-recommendations', async () => {
      try {
        return {
          success: true,
          recommendations: this.optimizer.getOptimizationRecommendations()
        };
      } catch (error) {
        console.error('Failed to get recommendations:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Preload a specific model
    ipcMain.handle('model-optimization:preload-model', async (event, modelId) => {
      try {
        await this.optimizer.preloadModel(modelId);
        return {
          success: true,
          message: 'Model preloaded successfully'
        };
      } catch (error) {
        console.error('Failed to preload model:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Unload a specific model
    ipcMain.handle('model-optimization:unload-model', async (event, modelId) => {
      try {
        await this.optimizer.unloadModel(modelId);
        return {
          success: true,
          message: 'Model unloaded successfully'
        };
      } catch (error) {
        console.error('Failed to unload model:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Optimize GPU
    ipcMain.handle('model-optimization:optimize-gpu', async () => {
      try {
        await this.optimizer.optimizeGPU();
        return {
          success: true,
          message: 'GPU optimized successfully'
        };
      } catch (error) {
        console.error('Failed to optimize GPU:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Get system info
    ipcMain.handle('model-optimization:get-system-info', async () => {
      try {
        return {
          success: true,
          systemInfo: this.optimizer.systemInfo
        };
      } catch (error) {
        console.error('Failed to get system info:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Optimize model index
    ipcMain.handle('model-optimization:optimize-index', async () => {
      try {
        await this.optimizer.optimizeModelIndex();
        return {
          success: true,
          message: 'Model index optimized successfully'
        };
      } catch (error) {
        console.error('Failed to optimize model index:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Preload frequent models
    ipcMain.handle('model-optimization:preload-frequent', async () => {
      try {
        await this.optimizer.preloadFrequentModels();
        return {
          success: true,
          message: 'Frequent models preloaded successfully'
        };
      } catch (error) {
        console.error('Failed to preload frequent models:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    // Get VRAM usage
    ipcMain.handle('model-optimization:get-vram-usage', async () => {
      try {
        const vramUsage = await this.optimizer.getVRAMUsage();
        return {
          success: true,
          vramUsage
        };
      } catch (error) {
        console.error('Failed to get VRAM usage:', error);
        return {
          success: false,
          error: error.message
        };
      }
    });

    console.log('Model optimization IPC handlers registered');
  }

  /**
   * Setup event forwarding from optimizer to renderer
   */
  setupEventForwarding(mainWindow) {
    if (!mainWindow) return;

    // Forward optimization events to renderer
    this.optimizer.on('model-loaded', (data) => {
      mainWindow.webContents.send('model-optimization:model-loaded', data);
    });

    this.optimizer.on('model-unloaded', (data) => {
      mainWindow.webContents.send('model-optimization:model-unloaded', data);
    });

    this.optimizer.on('gpu-optimized', (data) => {
      mainWindow.webContents.send('model-optimization:gpu-optimized', data);
    });

    this.optimizer.on('preload-complete', (data) => {
      mainWindow.webContents.send('model-optimization:preload-complete', data);
    });

    this.optimizer.on('index-optimized', () => {
      mainWindow.webContents.send('model-optimization:index-optimized');
    });
  }
}

module.exports = ModelOptimizationHandlers;

const { ipcMain } = require('electron');
const ModelRegistry = require('../modelRegistry');
const ModelDownloader = require('../modelDownloader');
const HardwareUtils = require('../hardwareUtils');

/**
 * IPC Handlers for Model Management Dashboard
 */
class ModelManagementHandlers {
  constructor() {
    this.modelRegistry = new ModelRegistry();
    this.modelDownloader = new ModelDownloader(this.modelRegistry);
    this.hardwareUtils = new HardwareUtils();
    this.initialized = false;
  }

  /**
   * Initialize model registry
   */
  async initialize() {
    if (!this.initialized) {
      await this.modelRegistry.initialize();
      this.initialized = true;
    }
  }

  /**
   * Register all IPC handlers
   */
  registerHandlers() {
    // Model retrieval
    ipcMain.handle('model:getAll', async () => {
      await this.initialize();
      return this.modelRegistry.getAllModels();
    });

    ipcMain.handle('model:getById', async (event, id) => {
      await this.initialize();
      return this.modelRegistry.getModelById(id);
    });

    ipcMain.handle('model:getByType', async (event, type) => {
      await this.initialize();
      return this.modelRegistry.getModelsByType(type);
    });

    ipcMain.handle('model:search', async (event, query) => {
      await this.initialize();
      return this.modelRegistry.searchModels(query);
    });

    ipcMain.handle('model:getStatistics', async () => {
      await this.initialize();
      return this.modelRegistry.getStatistics();
    });

    // Model scanning
    ipcMain.handle('model:scan', async () => {
      await this.initialize();
      return await this.modelRegistry.scanModels();
    });

    // Model metadata management
    ipcMain.handle('model:updateMetadata', async (event, { id, metadata }) => {
      await this.initialize();
      const model = this.modelRegistry.getModelById(id);
      if (!model) {
        throw new Error(`Model ${id} not found`);
      }

      return await this.modelRegistry.updateModel(id, {
        metadata: {
          ...model.metadata,
          ...metadata
        }
      });
    });

    // Model deletion
    ipcMain.handle('model:delete', async (event, id) => {
      await this.initialize();
      const model = this.modelRegistry.getModelById(id);
      if (!model) {
        throw new Error(`Model ${id} not found`);
      }

      // Remove from registry
      await this.modelRegistry.removeModel(id);

      // Optionally delete file (commented out for safety)
      // const fs = require('fs').promises;
      // await fs.unlink(model.path);

      return { success: true };
    });

    // Hardware information
    ipcMain.handle('hardware:getInfo', async () => {
      return await this.hardwareUtils.getHardwareInfo();
    });

    ipcMain.handle('hardware:startMonitoring', async (event, interval = 1000) => {
      const monitorId = setInterval(async () => {
        const info = await this.hardwareUtils.getHardwareInfo();
        event.sender.send('hardware:update', info);
      }, interval);

      return monitorId;
    });

    ipcMain.handle('hardware:stopMonitoring', async (event, monitorId) => {
      clearInterval(monitorId);
      return { success: true };
    });

    // Model downloading
    ipcMain.handle('model:downloadFromHuggingFace', async (event, { repoId, filename, type }) => {
      await this.initialize();
      
      return await this.modelDownloader.downloadFromHuggingFace(repoId, filename, {
        type,
        onProgress: (progress) => {
          event.sender.send('model:downloadProgress', progress);
        }
      });
    });

    ipcMain.handle('model:downloadFromCivitAI', async (event, { modelId, versionId, type }) => {
      await this.initialize();
      
      return await this.modelDownloader.downloadFromCivitAI(modelId, versionId, {
        type,
        onProgress: (progress) => {
          event.sender.send('model:downloadProgress', progress);
        }
      });
    });

    ipcMain.handle('model:downloadFromURL', async (event, { url, filename, type }) => {
      await this.initialize();
      
      return await this.modelDownloader.downloadFromURL(url, filename, {
        type,
        onProgress: (progress) => {
          event.sender.send('model:downloadProgress', progress);
        }
      });
    });

    ipcMain.handle('model:installFromOllama', async (event, modelName) => {
      await this.initialize();
      
      return await this.modelDownloader.installFromOllama(modelName, (progress) => {
        event.sender.send('model:downloadProgress', progress);
      });
    });

    ipcMain.handle('model:cancelDownload', async (event, downloadId) => {
      return this.modelDownloader.cancelDownload(downloadId);
    });

    ipcMain.handle('model:getActiveDownloads', async () => {
      return this.modelDownloader.getActiveDownloads();
    });

    // Model search
    ipcMain.handle('model:searchHuggingFace', async (event, { query, filter, limit }) => {
      return await this.modelDownloader.searchHuggingFace(query, { filter, limit });
    });

    ipcMain.handle('model:searchCivitAI', async (event, { query, types, limit }) => {
      return await this.modelDownloader.searchCivitAI(query, { types, limit });
    });

    // Model benchmarking
    ipcMain.handle('model:benchmark', async (event, modelId) => {
      await this.initialize();
      const model = this.modelRegistry.getModelById(modelId);
      if (!model) {
        throw new Error(`Model ${modelId} not found`);
      }

      // Placeholder for actual benchmarking
      // This would involve loading the model and running test inferences
      return {
        modelId,
        avgDuration: 2500,
        minDuration: 2200,
        maxDuration: 2800,
        avgMemory: model.performance?.vramUsage * 1024 * 1024 * 1024 || 0,
        durations: [2300, 2400, 2500, 2600, 2700],
        timestamp: new Date().toISOString()
      };
    });

    // Model compatibility
    ipcMain.handle('model:checkCompatibility', async (event, modelId) => {
      await this.initialize();
      const model = this.modelRegistry.getModelById(modelId);
      if (!model) {
        throw new Error(`Model ${modelId} not found`);
      }

      const hardware = await this.hardwareUtils.getHardwareInfo();
      return await this.modelRegistry.validateModelCompatibility(modelId, hardware);
    });

    ipcMain.handle('model:selectBestBackend', async (event, modelId) => {
      await this.initialize();
      const hardware = await this.hardwareUtils.getHardwareInfo();
      return this.modelRegistry.selectBestBackend(modelId, hardware);
    });

    console.log('Model management IPC handlers registered');
  }

  /**
   * Unregister all handlers
   */
  unregisterHandlers() {
    const handlers = [
      'model:getAll',
      'model:getById',
      'model:getByType',
      'model:search',
      'model:getStatistics',
      'model:scan',
      'model:updateMetadata',
      'model:delete',
      'hardware:getInfo',
      'hardware:startMonitoring',
      'hardware:stopMonitoring',
      'model:downloadFromHuggingFace',
      'model:downloadFromCivitAI',
      'model:downloadFromURL',
      'model:installFromOllama',
      'model:cancelDownload',
      'model:getActiveDownloads',
      'model:searchHuggingFace',
      'model:searchCivitAI',
      'model:benchmark',
      'model:checkCompatibility',
      'model:selectBestBackend'
    ];

    handlers.forEach(handler => {
      ipcMain.removeHandler(handler);
    });
  }
}

module.exports = ModelManagementHandlers;

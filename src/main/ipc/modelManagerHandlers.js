const { ipcMain } = require('electron');
const ModelManager = require('../models/ModelManager');

/**
 * IPC Handlers for ModelManager
 * Exposes ModelManager functionality to the frontend
 */
class ModelManagerHandlers {
  constructor() {
    this.modelManager = null;
    this.initialized = false;
  }

  /**
   * Initialize model manager
   */
  async initialize() {
    if (!this.initialized) {
      this.modelManager = new ModelManager();
      
      // Set up event forwarding to renderer
      this.setupEventForwarding();
      
      await this.modelManager.initialize();
      this.initialized = true;
    }
  }

  /**
   * Forward ModelManager events to renderer process
   */
  setupEventForwarding() {
    const events = [
      'initialized',
      'config-loaded',
      'config-saved',
      'path-added',
      'path-removed',
      'scan-started',
      'scan-completed',
      'scan-failed',
      'download-started',
      'download-progress',
      'download-completed',
      'download-failed',
      'download-cancelled',
      'download-paused',
      'preview-cached',
      'preview-cache-cleared',
      'tag-added',
      'tag-removed',
      'metadata-updated',
      'favorite-toggled',
      'model-used'
    ];

    events.forEach(eventName => {
      this.modelManager.on(eventName, (data) => {
        // Broadcast to all renderer processes
        const { BrowserWindow } = require('electron');
        BrowserWindow.getAllWindows().forEach(window => {
          window.webContents.send(`modelManager:${eventName}`, data);
        });
      });
    });
  }

  /**
   * Register all IPC handlers
   */
  registerHandlers() {
    // ============================================
    // Model Retrieval
    // ============================================
    
    ipcMain.handle('modelManager:getAllModels', async () => {
      await this.initialize();
      return this.modelManager.getAllModels();
    });

    ipcMain.handle('modelManager:getModelsByType', async (event, type) => {
      await this.initialize();
      return this.modelManager.getModelsByType(type);
    });

    ipcMain.handle('modelManager:getModelById', async (event, id) => {
      await this.initialize();
      return this.modelManager.getModelById(id);
    });

    ipcMain.handle('modelManager:getModelByPath', async (event, filePath) => {
      await this.initialize();
      return this.modelManager.getModelByPath(filePath);
    });

    ipcMain.handle('modelManager:getModelsOrganized', async () => {
      await this.initialize();
      return this.modelManager.getModelsOrganized();
    });

    ipcMain.handle('modelManager:getModelsByBaseModel', async () => {
      await this.initialize();
      return this.modelManager.getModelsByBaseModel();
    });

    ipcMain.handle('modelManager:getModelsByFormat', async () => {
      await this.initialize();
      return this.modelManager.getModelsByFormat();
    });

    // ============================================
    // Scanning
    // ============================================
    
    ipcMain.handle('modelManager:scanModels', async (event, options = {}) => {
      await this.initialize();
      return await this.modelManager.scanModels(options);
    });

    ipcMain.handle('modelManager:getScanStatus', async () => {
      await this.initialize();
      return this.modelManager.getScanStatus();
    });

    // ============================================
    // Search and Filter
    // ============================================
    
    ipcMain.handle('modelManager:searchModels', async (event, { query, options }) => {
      await this.initialize();
      return this.modelManager.searchModels(query, options);
    });

    ipcMain.handle('modelManager:filterModels', async (event, criteria) => {
      await this.initialize();
      return this.modelManager.filterModels(criteria);
    });

    ipcMain.handle('modelManager:sortModels', async (event, { models, sortBy, order }) => {
      await this.initialize();
      return this.modelManager.sortModels(models, sortBy, order);
    });

    ipcMain.handle('modelManager:getSearchOptions', async () => {
      await this.initialize();
      return this.modelManager.getSearchOptions();
    });

    // ============================================
    // Tag Management
    // ============================================
    
    ipcMain.handle('modelManager:getAllTags', async () => {
      await this.initialize();
      return this.modelManager.getAllTags();
    });

    ipcMain.handle('modelManager:getModelsByTag', async (event, tag) => {
      await this.initialize();
      return this.modelManager.getModelsByTag(tag);
    });

    ipcMain.handle('modelManager:addTag', async (event, { modelId, tag }) => {
      await this.initialize();
      return await this.modelManager.addTag(modelId, tag);
    });

    ipcMain.handle('modelManager:removeTag', async (event, { modelId, tag }) => {
      await this.initialize();
      return await this.modelManager.removeTag(modelId, tag);
    });

    // ============================================
    // Favorites and Usage
    // ============================================
    
    ipcMain.handle('modelManager:toggleFavorite', async (event, modelId) => {
      await this.initialize();
      return await this.modelManager.toggleFavorite(modelId);
    });

    ipcMain.handle('modelManager:getFavoriteModels', async () => {
      await this.initialize();
      return this.modelManager.getFavoriteModels();
    });

    ipcMain.handle('modelManager:markModelAsUsed', async (event, modelId) => {
      await this.initialize();
      return await this.modelManager.markModelAsUsed(modelId);
    });

    ipcMain.handle('modelManager:getRecentlyUsedModels', async (event, limit = 10) => {
      await this.initialize();
      return this.modelManager.getRecentlyUsedModels(limit);
    });

    ipcMain.handle('modelManager:getRecommendedModels', async (event, { baseModelId, limit = 5 }) => {
      await this.initialize();
      return this.modelManager.getRecommendedModels(baseModelId, limit);
    });

    // ============================================
    // Metadata Management
    // ============================================
    
    ipcMain.handle('modelManager:updateModelMetadata', async (event, { modelId, metadata }) => {
      await this.initialize();
      return await this.modelManager.updateModelMetadata(modelId, metadata);
    });

    // ============================================
    // Preview Management
    // ============================================
    
    ipcMain.handle('modelManager:extractPreview', async (event, modelId) => {
      await this.initialize();
      const preview = await this.modelManager.extractPreview(modelId);
      
      // Convert buffers to base64 for transmission
      return {
        preview: preview.preview ? preview.preview.toString('base64') : null,
        thumbnail: preview.thumbnail ? preview.thumbnail.toString('base64') : null,
        cached: preview.cached,
        error: preview.error
      };
    });

    ipcMain.handle('modelManager:getPreviewCacheSize', async () => {
      await this.initialize();
      return await this.modelManager.getPreviewCacheSize();
    });

    ipcMain.handle('modelManager:clearPreviewCache', async (event, modelId = null) => {
      await this.initialize();
      return await this.modelManager.clearPreviewCache(modelId);
    });

    // ============================================
    // Path Configuration
    // ============================================
    
    ipcMain.handle('modelManager:getModelPaths', async () => {
      await this.initialize();
      return this.modelManager.getModelPaths();
    });

    ipcMain.handle('modelManager:addModelPath', async (event, { type, dirPath }) => {
      await this.initialize();
      return await this.modelManager.addModelPath(type, dirPath);
    });

    ipcMain.handle('modelManager:removeModelPath', async (event, { type, dirPath }) => {
      await this.initialize();
      return await this.modelManager.removeModelPath(type, dirPath);
    });

    // ============================================
    // Download Management
    // ============================================
    
    ipcMain.handle('modelManager:downloadModel', async (event, { url, options }) => {
      await this.initialize();
      
      // Add progress callback that sends to renderer
      const optionsWithProgress = {
        ...options,
        onProgress: (info) => {
          event.sender.send('modelManager:download-progress', info);
        }
      };
      
      return await this.modelManager.downloadModel(url, optionsWithProgress);
    });

    ipcMain.handle('modelManager:cancelDownload', async (event, downloadId) => {
      await this.initialize();
      return await this.modelManager.cancelDownload(downloadId);
    });

    ipcMain.handle('modelManager:pauseDownload', async (event, downloadId) => {
      await this.initialize();
      return await this.modelManager.pauseDownload(downloadId);
    });

    ipcMain.handle('modelManager:resumeDownload', async (event, downloadId) => {
      await this.initialize();
      return await this.modelManager.resumeDownload(downloadId);
    });

    ipcMain.handle('modelManager:getActiveDownloads', async () => {
      await this.initialize();
      return this.modelManager.getActiveDownloads();
    });

    ipcMain.handle('modelManager:getDownload', async (event, downloadId) => {
      await this.initialize();
      return this.modelManager.getDownload(downloadId);
    });

    ipcMain.handle('modelManager:getDownloadStatistics', async () => {
      await this.initialize();
      return this.modelManager.getDownloadStatistics();
    });

    // ============================================
    // Statistics
    // ============================================
    
    ipcMain.handle('modelManager:getStatistics', async () => {
      await this.initialize();
      return this.modelManager.getStatistics();
    });

    console.log('ModelManager IPC handlers registered');
  }

  /**
   * Unregister all handlers
   */
  unregisterHandlers() {
    const handlers = [
      'modelManager:getAllModels',
      'modelManager:getModelsByType',
      'modelManager:getModelById',
      'modelManager:getModelByPath',
      'modelManager:getModelsOrganized',
      'modelManager:getModelsByBaseModel',
      'modelManager:getModelsByFormat',
      'modelManager:scanModels',
      'modelManager:getScanStatus',
      'modelManager:searchModels',
      'modelManager:filterModels',
      'modelManager:sortModels',
      'modelManager:getSearchOptions',
      'modelManager:getAllTags',
      'modelManager:getModelsByTag',
      'modelManager:addTag',
      'modelManager:removeTag',
      'modelManager:toggleFavorite',
      'modelManager:getFavoriteModels',
      'modelManager:markModelAsUsed',
      'modelManager:getRecentlyUsedModels',
      'modelManager:getRecommendedModels',
      'modelManager:updateModelMetadata',
      'modelManager:extractPreview',
      'modelManager:getPreviewCacheSize',
      'modelManager:clearPreviewCache',
      'modelManager:getModelPaths',
      'modelManager:addModelPath',
      'modelManager:removeModelPath',
      'modelManager:downloadModel',
      'modelManager:cancelDownload',
      'modelManager:pauseDownload',
      'modelManager:resumeDownload',
      'modelManager:getActiveDownloads',
      'modelManager:getDownload',
      'modelManager:getDownloadStatistics',
      'modelManager:getStatistics'
    ];

    handlers.forEach(handler => {
      ipcMain.removeHandler(handler);
    });

    console.log('ModelManager IPC handlers unregistered');
  }
}

module.exports = ModelManagerHandlers;

/**
 * Frontend API for ModelManager
 * Provides a clean interface for interacting with the ModelManager from the renderer process
 */

const { ipcRenderer } = require('electron');

class ModelManagerAPI {
  constructor() {
    this.eventListeners = new Map();
    this.setupEventListeners();
  }

  /**
   * Setup event listeners for ModelManager events
   */
  setupEventListeners() {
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
      ipcRenderer.on(`modelManager:${eventName}`, (event, data) => {
        this.emit(eventName, data);
      });
    });
  }

  /**
   * Event emitter functionality
   */
  on(eventName, callback) {
    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, []);
    }
    this.eventListeners.get(eventName).push(callback);
  }

  off(eventName, callback) {
    if (this.eventListeners.has(eventName)) {
      const listeners = this.eventListeners.get(eventName);
      const index = listeners.indexOf(callback);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    }
  }

  emit(eventName, data) {
    if (this.eventListeners.has(eventName)) {
      this.eventListeners.get(eventName).forEach(callback => {
        callback(data);
      });
    }
  }

  // ============================================
  // Model Retrieval
  // ============================================

  async getAllModels() {
    return await ipcRenderer.invoke('modelManager:getAllModels');
  }

  async getModelsByType(type) {
    return await ipcRenderer.invoke('modelManager:getModelsByType', type);
  }

  async getModelById(id) {
    return await ipcRenderer.invoke('modelManager:getModelById', id);
  }

  async getModelByPath(filePath) {
    return await ipcRenderer.invoke('modelManager:getModelByPath', filePath);
  }

  async getModelsOrganized() {
    return await ipcRenderer.invoke('modelManager:getModelsOrganized');
  }

  async getModelsByBaseModel() {
    return await ipcRenderer.invoke('modelManager:getModelsByBaseModel');
  }

  async getModelsByFormat() {
    return await ipcRenderer.invoke('modelManager:getModelsByFormat');
  }

  // ============================================
  // Scanning
  // ============================================

  async scanModels(options = {}) {
    return await ipcRenderer.invoke('modelManager:scanModels', options);
  }

  async getScanStatus() {
    return await ipcRenderer.invoke('modelManager:getScanStatus');
  }

  // ============================================
  // Search and Filter
  // ============================================

  async searchModels(query, options = {}) {
    return await ipcRenderer.invoke('modelManager:searchModels', { query, options });
  }

  async filterModels(criteria) {
    return await ipcRenderer.invoke('modelManager:filterModels', criteria);
  }

  async sortModels(models, sortBy = 'name', order = 'asc') {
    return await ipcRenderer.invoke('modelManager:sortModels', { models, sortBy, order });
  }

  async getSearchOptions() {
    return await ipcRenderer.invoke('modelManager:getSearchOptions');
  }

  // ============================================
  // Tag Management
  // ============================================

  async getAllTags() {
    return await ipcRenderer.invoke('modelManager:getAllTags');
  }

  async getModelsByTag(tag) {
    return await ipcRenderer.invoke('modelManager:getModelsByTag', tag);
  }

  async addTag(modelId, tag) {
    return await ipcRenderer.invoke('modelManager:addTag', { modelId, tag });
  }

  async removeTag(modelId, tag) {
    return await ipcRenderer.invoke('modelManager:removeTag', { modelId, tag });
  }

  // ============================================
  // Favorites and Usage
  // ============================================

  async toggleFavorite(modelId) {
    return await ipcRenderer.invoke('modelManager:toggleFavorite', modelId);
  }

  async getFavoriteModels() {
    return await ipcRenderer.invoke('modelManager:getFavoriteModels');
  }

  async markModelAsUsed(modelId) {
    return await ipcRenderer.invoke('modelManager:markModelAsUsed', modelId);
  }

  async getRecentlyUsedModels(limit = 10) {
    return await ipcRenderer.invoke('modelManager:getRecentlyUsedModels', limit);
  }

  async getRecommendedModels(baseModelId, limit = 5) {
    return await ipcRenderer.invoke('modelManager:getRecommendedModels', { baseModelId, limit });
  }

  // ============================================
  // Metadata Management
  // ============================================

  async updateModelMetadata(modelId, metadata) {
    return await ipcRenderer.invoke('modelManager:updateModelMetadata', { modelId, metadata });
  }

  // ============================================
  // Preview Management
  // ============================================

  async extractPreview(modelId) {
    const result = await ipcRenderer.invoke('modelManager:extractPreview', modelId);
    
    // Convert base64 back to buffers if needed
    if (result.preview) {
      result.preview = Buffer.from(result.preview, 'base64');
    }
    if (result.thumbnail) {
      result.thumbnail = Buffer.from(result.thumbnail, 'base64');
    }
    
    return result;
  }

  async getPreviewCacheSize() {
    return await ipcRenderer.invoke('modelManager:getPreviewCacheSize');
  }

  async clearPreviewCache(modelId = null) {
    return await ipcRenderer.invoke('modelManager:clearPreviewCache', modelId);
  }

  // ============================================
  // Path Configuration
  // ============================================

  async getModelPaths() {
    return await ipcRenderer.invoke('modelManager:getModelPaths');
  }

  async addModelPath(type, dirPath) {
    return await ipcRenderer.invoke('modelManager:addModelPath', { type, dirPath });
  }

  async removeModelPath(type, dirPath) {
    return await ipcRenderer.invoke('modelManager:removeModelPath', { type, dirPath });
  }

  // ============================================
  // Download Management
  // ============================================

  async downloadModel(url, options = {}) {
    return await ipcRenderer.invoke('modelManager:downloadModel', { url, options });
  }

  async cancelDownload(downloadId) {
    return await ipcRenderer.invoke('modelManager:cancelDownload', downloadId);
  }

  async pauseDownload(downloadId) {
    return await ipcRenderer.invoke('modelManager:pauseDownload', downloadId);
  }

  async resumeDownload(downloadId) {
    return await ipcRenderer.invoke('modelManager:resumeDownload', downloadId);
  }

  async getActiveDownloads() {
    return await ipcRenderer.invoke('modelManager:getActiveDownloads');
  }

  async getDownload(downloadId) {
    return await ipcRenderer.invoke('modelManager:getDownload', downloadId);
  }

  async getDownloadStatistics() {
    return await ipcRenderer.invoke('modelManager:getDownloadStatistics');
  }

  // ============================================
  // Statistics
  // ============================================

  async getStatistics() {
    return await ipcRenderer.invoke('modelManager:getStatistics');
  }
}

// Export singleton instance
module.exports = new ModelManagerAPI();

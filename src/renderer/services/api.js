/**
 * API Service for Universal Model Manager
 * Centralizes all Electron IPC calls
 */

class APIService {
  constructor() {
    this.wsConnection = null;
    this.wsListeners = new Map();
  }

  /**
   * Check if Electron API is available
   */
  isElectronAvailable() {
    return typeof window !== 'undefined' && window.electron && window.electron.invoke;
  }

  /**
   * Safe invoke wrapper
   */
  async safeInvoke(channel, ...args) {
    if (!this.isElectronAvailable()) {
      console.warn(`Electron API not available for channel: ${channel}`);
      return null;
    }
    try {
      return await window.electron.invoke(channel, ...args);
    } catch (error) {
      console.error(`Error invoking ${channel}:`, error);
      throw error;
    }
  }

  /**
   * Connect to WebSocket for real-time updates
   */
  connectWebSocket() {
    if (!this.isElectronAvailable()) {
      console.warn('WebSocket connection requires Electron environment');
      return;
    }
    
    // Placeholder for WebSocket connection
    // This would be implemented based on your backend WebSocket setup
    console.log('WebSocket connection initialized');
  }

  /**
   * Disconnect WebSocket
   */
  disconnectWebSocket() {
    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }
  }

  /**
   * Add WebSocket event listener
   */
  onWebSocketMessage(event, callback) {
    if (!this.wsListeners.has(event)) {
      this.wsListeners.set(event, []);
    }
    this.wsListeners.get(event).push(callback);
  }

  /**
   * Remove WebSocket event listener
   */
  offWebSocketMessage(event, callback) {
    if (this.wsListeners.has(event)) {
      const listeners = this.wsListeners.get(event);
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Add event listener (alias for onWebSocketMessage)
   */
  on(event, callback) {
    this.onWebSocketMessage(event, callback);
  }

  /**
   * Remove event listener (alias for offWebSocketMessage)
   */
  off(event, callback) {
    this.offWebSocketMessage(event, callback);
  }

  // Hardware
  async getHardwareInfo() {
    return await this.safeInvoke('get-hardware-info');
  }

  async canRunModel(modelInfo) {
    return await this.safeInvoke('can-run-model', modelInfo);
  }

  // Ollama
  async isOllamaInstalled() {
    return await this.safeInvoke('is-ollama-installed');
  }

  async getOllamaModels() {
    return await this.safeInvoke('get-ollama-models');
  }

  async getOllamaCloudModels() {
    return await this.safeInvoke('get-ollama-cloud-models');
  }

  async ollamaSignin() {
    return await this.safeInvoke('ollama-signin');
  }

  async installOllamaModel(modelName) {
    return await this.safeInvoke('install-ollama-model', modelName);
  }

  async getOllamaInstallProgress(installId) {
    return await this.safeInvoke('get-ollama-install-progress', installId);
  }

  async cancelOllamaInstall(installId) {
    return await this.safeInvoke('cancel-ollama-install', installId);
  }

  async uninstallOllamaModel(modelName) {
    return await this.safeInvoke('uninstall-ollama-model', modelName);
  }

  async downloadHuggingFaceModel(modelId, downloadPath, useOllama = true) {
    return await this.safeInvoke('download-huggingface-model', modelId, downloadPath, useOllama);
  }

  // Model Registry - Updated to use ModelManager IPC channels
  async getAllModels() {
    return await this.safeInvoke('modelManager:getAllModels');
  }

  async scanModels() {
    return await this.safeInvoke('modelManager:scanModels');
  }

  async getModelStatistics() {
    return await this.safeInvoke('modelManager:getStatistics');
  }

  async getModelsByType(type) {
    return await this.safeInvoke('modelManager:getModelsByType', type);
  }

  async getModelById(id) {
    return await this.safeInvoke('modelManager:getModelById', id);
  }

  async searchModels(query, options = {}) {
    return await this.safeInvoke('modelManager:searchModels', { query, options });
  }

  async removeModel(id) {
    // Note: ModelManager doesn't have removeModel, but has delete functionality
    // This would need to be handled through model metadata updates or file deletion
    return await this.safeInvoke('modelManager:updateModelMetadata', { modelId: id, metadata: { deleted: true } });
  }

  async updateModel(id, updates) {
    return await this.safeInvoke('modelManager:updateModelMetadata', { modelId: id, metadata: updates });
  }

  // HuggingFace
  async searchHuggingFace(query, options = {}) {
    return await this.safeInvoke('search-huggingface', query, options);
  }

  async downloadFromHuggingFace(repoId, filename, options = {}) {
    return await this.safeInvoke('download-from-huggingface', repoId, filename, options);
  }

  // CivitAI
  async searchCivitAI(query, options = {}) {
    return await this.safeInvoke('search-civitai', query, options);
  }

  async downloadFromCivitAI(modelId, versionId, options = {}) {
    return await this.safeInvoke('download-from-civitai', modelId, versionId, options);
  }

  // Downloads
  async getActiveDownloads() {
    return await this.safeInvoke('get-active-downloads');
  }

  async cancelDownload(downloadId) {
    return await this.safeInvoke('cancel-download', downloadId);
  }

  // Model Compatibility - These are legacy handlers, keeping for backward compatibility
  async validateModelCompatibility(modelId) {
    return await this.safeInvoke('validate-model-compatibility', modelId);
  }

  async selectBestBackend(modelId) {
    return await this.safeInvoke('select-best-backend', modelId);
  }

  // Additional ModelManager methods
  async getModelsOrganized() {
    return await this.safeInvoke('modelManager:getModelsOrganized');
  }

  async getModelsByBaseModel() {
    return await this.safeInvoke('modelManager:getModelsByBaseModel');
  }

  async getModelsByFormat() {
    return await this.safeInvoke('modelManager:getModelsByFormat');
  }

  async filterModels(criteria) {
    return await this.safeInvoke('modelManager:filterModels', criteria);
  }

  async sortModels(models, sortBy, order = 'asc') {
    return await this.safeInvoke('modelManager:sortModels', { models, sortBy, order });
  }

  async getAllTags() {
    return await this.safeInvoke('modelManager:getAllTags');
  }

  async getModelsByTag(tag) {
    return await this.safeInvoke('modelManager:getModelsByTag', tag);
  }

  async addTag(modelId, tag) {
    return await this.safeInvoke('modelManager:addTag', { modelId, tag });
  }

  async removeTag(modelId, tag) {
    return await this.safeInvoke('modelManager:removeTag', { modelId, tag });
  }

  async toggleFavorite(modelId) {
    return await this.safeInvoke('modelManager:toggleFavorite', modelId);
  }

  async getFavoriteModels() {
    return await this.safeInvoke('modelManager:getFavoriteModels');
  }

  async markModelAsUsed(modelId) {
    return await this.safeInvoke('modelManager:markModelAsUsed', modelId);
  }

  async getRecentlyUsedModels(limit = 10) {
    return await this.safeInvoke('modelManager:getRecentlyUsedModels', limit);
  }

  async getRecommendedModels(baseModelId, limit = 5) {
    return await this.safeInvoke('modelManager:getRecommendedModels', { baseModelId, limit });
  }

  async extractPreview(modelId) {
    return await this.safeInvoke('modelManager:extractPreview', modelId);
  }

  async getPreviewCacheSize() {
    return await this.safeInvoke('modelManager:getPreviewCacheSize');
  }

  async clearPreviewCache(modelId = null) {
    return await this.safeInvoke('modelManager:clearPreviewCache', modelId);
  }

  async getModelPaths() {
    return await this.safeInvoke('modelManager:getModelPaths');
  }

  async addModelPath(type, dirPath) {
    return await this.safeInvoke('modelManager:addModelPath', { type, dirPath });
  }

  async removeModelPath(type, dirPath) {
    return await this.safeInvoke('modelManager:removeModelPath', { type, dirPath });
  }

  async downloadModel(url, options = {}) {
    return await this.safeInvoke('modelManager:downloadModel', { url, options });
  }

  async pauseDownload(downloadId) {
    return await this.safeInvoke('modelManager:pauseDownload', downloadId);
  }

  async resumeDownload(downloadId) {
    return await this.safeInvoke('modelManager:resumeDownload', downloadId);
  }

  async getDownload(downloadId) {
    return await this.safeInvoke('modelManager:getDownload', downloadId);
  }

  async getDownloadStatistics() {
    return await this.safeInvoke('modelManager:getDownloadStatistics');
  }

  // Image Generation
  async generateImage(options) {
    try {
      const response = await fetch('http://localhost:3000/api/generate/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Image generation failed:', error);
      throw error;
    }
  }

  // Video Generation
  async generateVideo(options) {
    try {
      const response = await fetch('http://localhost:3000/api/generate/video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Video generation failed:', error);
      throw error;
    }
  }
}

export default new APIService();

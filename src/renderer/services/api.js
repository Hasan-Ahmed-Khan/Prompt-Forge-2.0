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

  // Model Registry
  async getAllModels() {
    return await this.safeInvoke('get-all-models');
  }

  async scanModels() {
    return await this.safeInvoke('scan-models');
  }

  async getModelStatistics() {
    return await this.safeInvoke('get-model-statistics');
  }

  async getModelsByType(type) {
    return await this.safeInvoke('get-models-by-type', type);
  }

  async getModelById(id) {
    return await this.safeInvoke('get-model-by-id', id);
  }

  async searchModels(query) {
    return await this.safeInvoke('search-models', query);
  }

  async removeModel(id) {
    return await this.safeInvoke('remove-model', id);
  }

  async updateModel(id, updates) {
    return await this.safeInvoke('update-model', id, updates);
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

  // Model Compatibility
  async validateModelCompatibility(modelId) {
    return await this.safeInvoke('validate-model-compatibility', modelId);
  }

  async selectBestBackend(modelId) {
    return await this.safeInvoke('select-best-backend', modelId);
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

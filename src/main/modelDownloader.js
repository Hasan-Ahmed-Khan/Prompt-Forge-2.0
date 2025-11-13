const fs = require('fs').promises;
const path = require('path');
const https = require('https');
const http = require('http');
const { pipeline } = require('stream/promises');
const { createWriteStream } = require('fs');
const axios = require('axios');
const config = require('./config');

/**
 * Model Downloader - Handles automatic model downloading and installation
 * Supports HuggingFace, CivitAI, and direct URLs
 */
class ModelDownloader {
  constructor(modelRegistry) {
    this.modelRegistry = modelRegistry;
    this.activeDownloads = new Map();
    this.downloadQueue = [];
    this.maxConcurrentDownloads = 2;
  }

  /**
   * Download model from HuggingFace
   */
  async downloadFromHuggingFace(repoId, filename, options = {}) {
    const {
      type = 'checkpoint',
      onProgress = null,
      token = null
    } = options;

    const downloadId = `hf_${repoId}_${filename}`;
    
    if (this.activeDownloads.has(downloadId)) {
      throw new Error('Download already in progress');
    }

    try {
      // Construct HuggingFace URL
      const url = `https://huggingface.co/${repoId}/resolve/main/${filename}`;
      
      // Determine destination path
      const destDir = path.join(config.paths.models, this.getTypeDirectory(type));
      await fs.mkdir(destDir, { recursive: true });
      
      const destPath = path.join(destDir, filename);

      // Create download info
      const downloadInfo = {
        id: downloadId,
        source: 'huggingface',
        url,
        destPath,
        filename,
        repoId,
        type,
        status: 'downloading',
        progress: 0,
        totalSize: 0,
        downloadedSize: 0,
        startTime: Date.now(),
        error: null
      };

      this.activeDownloads.set(downloadId, downloadInfo);

      // Download file
      await this.downloadFile(url, destPath, {
        token,
        onProgress: (progress) => {
          downloadInfo.progress = progress.percentage;
          downloadInfo.totalSize = progress.total;
          downloadInfo.downloadedSize = progress.downloaded;
          
          if (onProgress) {
            onProgress(downloadInfo);
          }
        }
      });

      // Add to model registry
      const modelInfo = await this.modelRegistry.extractModelMetadata(destPath, type);
      if (modelInfo) {
        await this.modelRegistry.addModel(modelInfo);
      }

      downloadInfo.status = 'completed';
      downloadInfo.endTime = Date.now();

      this.activeDownloads.delete(downloadId);

      return {
        success: true,
        downloadInfo,
        modelInfo
      };
    } catch (error) {
      const downloadInfo = this.activeDownloads.get(downloadId);
      if (downloadInfo) {
        downloadInfo.status = 'failed';
        downloadInfo.error = error.message;
        this.activeDownloads.delete(downloadId);
      }

      throw error;
    }
  }

  /**
   * Download model from CivitAI
   */
  async downloadFromCivitAI(modelId, versionId, options = {}) {
    const {
      type = 'checkpoint',
      onProgress = null,
      token = null
    } = options;

    const downloadId = `civitai_${modelId}_${versionId}`;
    
    if (this.activeDownloads.has(downloadId)) {
      throw new Error('Download already in progress');
    }

    try {
      // Get model info from CivitAI API
      const modelInfo = await this.getCivitAIModelInfo(modelId, versionId);
      
      // Construct download URL
      const url = `https://civitai.com/api/download/models/${versionId}`;
      
      // Determine destination path
      const destDir = path.join(config.paths.models, this.getTypeDirectory(type));
      await fs.mkdir(destDir, { recursive: true });
      
      const filename = modelInfo.filename || `civitai_${modelId}_${versionId}.safetensors`;
      const destPath = path.join(destDir, filename);

      // Create download info
      const downloadInfo = {
        id: downloadId,
        source: 'civitai',
        url,
        destPath,
        filename,
        modelId,
        versionId,
        type,
        status: 'downloading',
        progress: 0,
        totalSize: 0,
        downloadedSize: 0,
        startTime: Date.now(),
        error: null,
        metadata: modelInfo
      };

      this.activeDownloads.set(downloadId, downloadInfo);

      // Download file
      await this.downloadFile(url, destPath, {
        token,
        onProgress: (progress) => {
          downloadInfo.progress = progress.percentage;
          downloadInfo.totalSize = progress.total;
          downloadInfo.downloadedSize = progress.downloaded;
          
          if (onProgress) {
            onProgress(downloadInfo);
          }
        }
      });

      // Add to model registry
      const registryInfo = await this.modelRegistry.extractModelMetadata(destPath, type);
      if (registryInfo) {
        // Merge CivitAI metadata
        registryInfo.metadata = {
          ...registryInfo.metadata,
          ...modelInfo.metadata
        };
        await this.modelRegistry.addModel(registryInfo);
      }

      downloadInfo.status = 'completed';
      downloadInfo.endTime = Date.now();

      this.activeDownloads.delete(downloadId);

      return {
        success: true,
        downloadInfo,
        modelInfo: registryInfo
      };
    } catch (error) {
      const downloadInfo = this.activeDownloads.get(downloadId);
      if (downloadInfo) {
        downloadInfo.status = 'failed';
        downloadInfo.error = error.message;
        this.activeDownloads.delete(downloadId);
      }

      throw error;
    }
  }

  /**
   * Download model from direct URL
   */
  async downloadFromURL(url, filename, options = {}) {
    const {
      type = 'checkpoint',
      onProgress = null
    } = options;

    const downloadId = `url_${Buffer.from(url).toString('base64').substring(0, 16)}`;
    
    if (this.activeDownloads.has(downloadId)) {
      throw new Error('Download already in progress');
    }

    try {
      // Determine destination path
      const destDir = path.join(config.paths.models, this.getTypeDirectory(type));
      await fs.mkdir(destDir, { recursive: true });
      
      const destPath = path.join(destDir, filename);

      // Create download info
      const downloadInfo = {
        id: downloadId,
        source: 'url',
        url,
        destPath,
        filename,
        type,
        status: 'downloading',
        progress: 0,
        totalSize: 0,
        downloadedSize: 0,
        startTime: Date.now(),
        error: null
      };

      this.activeDownloads.set(downloadId, downloadInfo);

      // Download file
      await this.downloadFile(url, destPath, {
        onProgress: (progress) => {
          downloadInfo.progress = progress.percentage;
          downloadInfo.totalSize = progress.total;
          downloadInfo.downloadedSize = progress.downloaded;
          
          if (onProgress) {
            onProgress(downloadInfo);
          }
        }
      });

      // Add to model registry
      const modelInfo = await this.modelRegistry.extractModelMetadata(destPath, type);
      if (modelInfo) {
        await this.modelRegistry.addModel(modelInfo);
      }

      downloadInfo.status = 'completed';
      downloadInfo.endTime = Date.now();

      this.activeDownloads.delete(downloadId);

      return {
        success: true,
        downloadInfo,
        modelInfo
      };
    } catch (error) {
      const downloadInfo = this.activeDownloads.get(downloadId);
      if (downloadInfo) {
        downloadInfo.status = 'failed';
        downloadInfo.error = error.message;
        this.activeDownloads.delete(downloadId);
      }

      throw error;
    }
  }

  /**
   * Core download function
   */
  async downloadFile(url, destPath, options = {}) {
    const { token = null, onProgress = null } = options;

    return new Promise((resolve, reject) => {
      const headers = {};
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Determine protocol
      const protocol = url.startsWith('https') ? https : http;

      const request = protocol.get(url, { headers }, (response) => {
        // Handle redirects
        if (response.statusCode === 301 || response.statusCode === 302) {
          const redirectUrl = response.headers.location;
          this.downloadFile(redirectUrl, destPath, options)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (response.statusCode !== 200) {
          reject(new Error(`Download failed with status ${response.statusCode}`));
          return;
        }

        const totalSize = parseInt(response.headers['content-length'], 10);
        let downloadedSize = 0;

        const fileStream = createWriteStream(destPath);

        response.on('data', (chunk) => {
          downloadedSize += chunk.length;
          
          if (onProgress && totalSize) {
            const percentage = Math.round((downloadedSize / totalSize) * 100);
            onProgress({
              downloaded: downloadedSize,
              total: totalSize,
              percentage
            });
          }
        });

        response.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close();
          resolve();
        });

        fileStream.on('error', (error) => {
          fs.unlink(destPath).catch(() => {});
          reject(error);
        });
      });

      request.on('error', (error) => {
        fs.unlink(destPath).catch(() => {});
        reject(error);
      });
    });
  }

  /**
   * Get CivitAI model information
   */
  async getCivitAIModelInfo(modelId, versionId) {
    try {
      const response = await axios.get(`https://civitai.com/api/v1/models/${modelId}`);
      const model = response.data;

      // Find specific version
      const version = model.modelVersions?.find(v => v.id === parseInt(versionId));

      if (!version) {
        console.warn(`Version ${versionId} not found for model ${modelId}, using defaults`);
        return {
          filename: `civitai_${modelId}_${versionId}.safetensors`,
          metadata: {
            description: model.description || '',
            author: model.creator?.username || 'Unknown',
            tags: model.tags || [],
            baseModel: 'Unknown',
            license: 'See CivitAI page'
          }
        };
      }

      return {
        filename: version.files?.[0]?.name || `model_${versionId}.safetensors`,
        metadata: {
          description: model.description || '',
          author: model.creator?.username || 'Unknown',
          tags: model.tags || [],
          baseModel: version.baseModel || 'Unknown',
          license: 'See CivitAI page'
        }
      };
    } catch (error) {
      if (error.response?.status === 404) {
        console.warn(`CivitAI model ${modelId} not found (404). This may be a private model or invalid ID.`);
      } else {
        console.warn('Failed to fetch CivitAI model info:', error.message);
      }
      return {
        filename: `civitai_${modelId}_${versionId}.safetensors`,
        metadata: {}
      };
    }
  }

  /**
   * Get type directory name
   */
  getTypeDirectory(type) {
    const typeMap = {
      'checkpoint': 'checkpoints',
      'lora': 'loras',
      'controlnet': 'controlnet',
      'vae': 'vae',
      'llm': 'llm'
    };

    return typeMap[type] || 'checkpoints';
  }

  /**
   * Cancel download
   */
  cancelDownload(downloadId) {
    const download = this.activeDownloads.get(downloadId);
    
    if (download) {
      download.status = 'cancelled';
      this.activeDownloads.delete(downloadId);
      
      // Try to delete partial file
      fs.unlink(download.destPath).catch(() => {});
      
      return true;
    }
    
    return false;
  }

  /**
   * Get active downloads
   */
  getActiveDownloads() {
    return Array.from(this.activeDownloads.values());
  }

  /**
   * Get download by ID
   */
  getDownload(downloadId) {
    return this.activeDownloads.get(downloadId);
  }

  /**
   * Search HuggingFace models
   */
  async searchHuggingFace(query, options = {}) {
    const {
      filter = 'text-to-image',
      limit = 20,
      token = null,
      sort = 'downloads',
      direction = 'desc'
    } = options;

    try {
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.get('https://huggingface.co/api/models', {
        params: {
          search: query,
          filter,
          limit,
          sort,
          direction
        },
        headers
      });

      return response.data.map(model => ({
        id: model.id,
        name: model.id,
        author: model.author || 'Unknown',
        downloads: model.downloads || 0,
        likes: model.likes || 0,
        tags: model.tags || [],
        lastModified: model.lastModified,
        private: model.private || false,
        gated: model.gated || false,
        pipeline_tag: model.pipeline_tag,
        library_name: model.library_name,
        source: 'huggingface',
        description: model.cardData?.short_description || '',
        requiresAuth: model.gated || model.private
      }));
    } catch (error) {
      console.error('HuggingFace search failed:', error.message);
      return [];
    }
  }

  /**
   * Search CivitAI models
   */
  async searchCivitAI(query, options = {}) {
    const {
      types = ['Checkpoint'],
      limit = 20,
      token = null,
      sort = 'Highest Rated',
      period = 'AllTime',
      nsfw = false
    } = options;

    try {
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.get('https://civitai.com/api/v1/models', {
        params: {
          query,
          types: types.join(','),
          limit,
          sort,
          period,
          nsfw
        },
        headers
      });

      return response.data.items?.map(model => ({
        id: model.id,
        name: model.name,
        description: model.description,
        author: model.creator?.username || 'Unknown',
        downloads: model.stats?.downloadCount || 0,
        likes: model.stats?.favoriteCount || 0,
        rating: model.stats?.rating || 0,
        ratingCount: model.stats?.ratingCount || 0,
        tags: model.tags || [],
        type: model.type,
        nsfw: model.nsfw || false,
        allowCommercialUse: model.allowCommercialUse,
        versions: model.modelVersions?.map(v => ({
          id: v.id,
          name: v.name,
          baseModel: v.baseModel,
          downloadUrl: v.downloadUrl,
          files: v.files?.map(f => ({
            name: f.name,
            size: f.sizeKB,
            type: f.type,
            format: f.metadata?.format,
            fp: f.metadata?.fp
          })) || []
        })) || [],
        images: model.modelVersions?.[0]?.images?.slice(0, 3).map(img => ({
          url: img.url,
          nsfw: img.nsfw,
          width: img.width,
          height: img.height
        })) || [],
        source: 'civitai',
        requiresAuth: false // CivitAI doesn't require auth for public models
      })) || [];
    } catch (error) {
      console.error('CivitAI search failed:', error.message);
      return [];
    }
  }

  /**
   * Get trending HuggingFace models
   */
  async getTrendingHuggingFace(options = {}) {
    const {
      filter = 'text-to-image',
      limit = 20,
      token = null
    } = options;

    return await this.searchHuggingFace('', {
      filter,
      limit,
      token,
      sort: 'trending',
      direction: 'desc'
    });
  }

  /**
   * Get popular CivitAI models
   */
  async getPopularCivitAI(options = {}) {
    const {
      types = ['Checkpoint'],
      limit = 20,
      token = null,
      period = 'Week'
    } = options;

    return await this.searchCivitAI('', {
      types,
      limit,
      token,
      sort: 'Most Downloaded',
      period
    });
  }

  /**
   * Get model details from HuggingFace
   */
  async getHuggingFaceModelDetails(modelId, token = null) {
    try {
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.get(`https://huggingface.co/api/models/${modelId}`, {
        headers
      });

      return {
        id: response.data.id,
        name: response.data.id,
        author: response.data.author || 'Unknown',
        downloads: response.data.downloads || 0,
        likes: response.data.likes || 0,
        tags: response.data.tags || [],
        lastModified: response.data.lastModified,
        private: response.data.private || false,
        gated: response.data.gated || false,
        pipeline_tag: response.data.pipeline_tag,
        library_name: response.data.library_name,
        description: response.data.cardData?.short_description || '',
        readme: response.data.cardData?.text || '',
        siblings: response.data.siblings || [],
        source: 'huggingface',
        requiresAuth: response.data.gated || response.data.private
      };
    } catch (error) {
      console.error('Failed to get HuggingFace model details:', error.message);
      throw error;
    }
  }

  /**
   * Get model details from CivitAI
   */
  async getCivitAIModelDetails(modelId, token = null) {
    try {
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await axios.get(`https://civitai.com/api/v1/models/${modelId}`, {
        headers
      });

      const model = response.data;
      return {
        id: model.id,
        name: model.name,
        description: model.description,
        author: model.creator?.username || 'Unknown',
        downloads: model.stats?.downloadCount || 0,
        likes: model.stats?.favoriteCount || 0,
        rating: model.stats?.rating || 0,
        ratingCount: model.stats?.ratingCount || 0,
        tags: model.tags || [],
        type: model.type,
        nsfw: model.nsfw || false,
        allowCommercialUse: model.allowCommercialUse,
        versions: model.modelVersions?.map(v => ({
          id: v.id,
          name: v.name,
          baseModel: v.baseModel,
          downloadUrl: v.downloadUrl,
          trainedWords: v.trainedWords || [],
          files: v.files?.map(f => ({
            name: f.name,
            size: f.sizeKB,
            type: f.type,
            format: f.metadata?.format,
            fp: f.metadata?.fp,
            downloadUrl: f.downloadUrl
          })) || [],
          images: v.images?.map(img => ({
            url: img.url,
            nsfw: img.nsfw,
            width: img.width,
            height: img.height
          })) || []
        })) || [],
        source: 'civitai'
      };
    } catch (error) {
      console.error('Failed to get CivitAI model details:', error.message);
      throw error;
    }
  }

  /**
   * Install model from Ollama
   */
  async installFromOllama(modelName, onProgress = null) {
    const { execSync } = require('child_process');
    
    try {
      // Check if Ollama is installed
      try {
        execSync('ollama --version', { encoding: 'utf8' });
      } catch (error) {
        throw new Error('Ollama is not installed. Please install Ollama first.');
      }

      // Pull model using Ollama CLI
      const downloadId = `ollama_${modelName}`;
      
      const downloadInfo = {
        id: downloadId,
        source: 'ollama',
        modelName,
        status: 'downloading',
        progress: 0,
        startTime: Date.now()
      };

      this.activeDownloads.set(downloadId, downloadInfo);

      // Execute ollama pull command
      const command = `ollama pull ${modelName}`;
      execSync(command, { 
        encoding: 'utf8',
        stdio: 'inherit'
      });

      downloadInfo.status = 'completed';
      downloadInfo.endTime = Date.now();
      
      this.activeDownloads.delete(downloadId);

      return {
        success: true,
        downloadInfo
      };
    } catch (error) {
      throw new Error(`Failed to install Ollama model: ${error.message}`);
    }
  }
}

module.exports = ModelDownloader;

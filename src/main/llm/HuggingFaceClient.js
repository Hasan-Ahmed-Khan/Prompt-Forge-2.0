const axios = require('axios');
const { EventEmitter } = require('events');
const fs = require('fs').promises;
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');

/**
 * HuggingFace Client - Integration with HuggingFace Hub and Transformers
 * Supports model browsing, downloading, caching, and local inference
 */
class HuggingFaceClient extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.apiUrl = options.apiUrl || 'https://huggingface.co';
    this.apiToken = options.apiToken || process.env.HUGGINGFACE_TOKEN;
    this.cacheDir = options.cacheDir || path.join(process.env.HOME || process.env.USERPROFILE, '.cache', 'huggingface', 'hub');
    this.timeout = options.timeout || 60000;
    
    // Python bridge for Transformers
    this.pythonPath = options.pythonPath || 'python';
    this.pythonProcess = null;
    this.loadedModels = new Map();
    
    // Download management
    this.activeDownloads = new Map();
  }

  /**
   * Initialize the HuggingFace client
   */
  async initialize() {
    try {
      // Ensure cache directory exists
      await this.ensureCacheDir();
      
      // Check Python and transformers availability
      await this.checkPythonEnvironment();
      
      console.log('HuggingFace client initialized successfully');
      return true;
    } catch (error) {
      console.warn('HuggingFace client initialization warning:', error.message);
      return false;
    }
  }

  /**
   * Ensure cache directory exists
   */
  async ensureCacheDir() {
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
    } catch (error) {
      console.warn('Failed to create cache directory:', error.message);
    }
  }

  /**
   * Check if Python and required packages are available
   */
  async checkPythonEnvironment() {
    return new Promise((resolve, reject) => {
      const checkScript = `
import sys
try:
    import transformers
    import torch
    print("OK")
    sys.exit(0)
except ImportError as e:
    print(f"MISSING: {e}")
    sys.exit(1)
`;

      const process = spawn(this.pythonPath, ['-c', checkScript]);
      let output = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0 && output.includes('OK')) {
          resolve(true);
        } else {
          reject(new Error('Python transformers library not available. Install with: pip install transformers torch'));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`Python not found: ${error.message}`));
      });
    });
  }

  /**
   * Search models on HuggingFace Hub
   */
  async searchModels(query, options = {}) {
    try {
      const params = new URLSearchParams({
        search: query,
        filter: options.filter || 'text-generation',
        sort: options.sort || 'downloads',
        direction: options.direction || '-1',
        limit: options.limit || 20
      });

      const headers = {};
      if (this.apiToken) {
        headers['Authorization'] = `Bearer ${this.apiToken}`;
      }

      const response = await axios.get(
        `${this.apiUrl}/api/models?${params.toString()}`,
        {
          headers,
          timeout: this.timeout
        }
      );

      return response.data.map(model => this.formatModelInfo(model));
    } catch (error) {
      console.error('Failed to search HuggingFace models:', error.message);
      throw new Error(`Model search failed: ${error.message}`);
    }
  }

  /**
   * Get detailed information about a specific model
   */
  async getModelInfo(modelId) {
    try {
      const headers = {};
      if (this.apiToken) {
        headers['Authorization'] = `Bearer ${this.apiToken}`;
      }

      const response = await axios.get(
        `${this.apiUrl}/api/models/${modelId}`,
        {
          headers,
          timeout: this.timeout
        }
      );

      return this.formatModelInfo(response.data);
    } catch (error) {
      console.error(`Failed to get model info for ${modelId}:`, error.message);
      throw new Error(`Failed to get model info: ${error.message}`);
    }
  }

  /**
   * Format model information from HuggingFace API
   */
  formatModelInfo(model) {
    return {
      id: model.id || model.modelId,
      name: model.id || model.modelId,
      author: model.author,
      downloads: model.downloads || 0,
      likes: model.likes || 0,
      tags: model.tags || [],
      pipeline_tag: model.pipeline_tag,
      library_name: model.library_name,
      created_at: model.createdAt,
      last_modified: model.lastModified,
      private: model.private || false,
      gated: model.gated || false,
      card_data: model.cardData,
      siblings: model.siblings || [],
      config: model.config
    };
  }

  /**
   * Download a model from HuggingFace Hub
   */
  async downloadModel(modelId, options = {}, onProgress = null) {
    try {
      const downloadId = crypto.randomBytes(16).toString('hex');
      
      // Check if model is already cached
      const cachedPath = await this.getModelCachePath(modelId);
      if (cachedPath && !options.force) {
        console.log(`Model ${modelId} already cached at ${cachedPath}`);
        return {
          success: true,
          modelId,
          path: cachedPath,
          cached: true
        };
      }

      // Use Python to download via transformers
      const downloadScript = `
import sys
import json
from transformers import AutoModel, AutoTokenizer, AutoConfig
from huggingface_hub import snapshot_download

model_id = "${modelId}"
cache_dir = "${this.cacheDir}"

try:
    # Download model files
    path = snapshot_download(
        repo_id=model_id,
        cache_dir=cache_dir,
        resume_download=True
    )
    
    result = {
        "success": True,
        "model_id": model_id,
        "path": path
    }
    print(json.dumps(result))
    sys.exit(0)
    
except Exception as e:
    result = {
        "success": False,
        "error": str(e)
    }
    print(json.dumps(result))
    sys.exit(1)
`;

      return new Promise((resolve, reject) => {
        const process = spawn(this.pythonPath, ['-c', downloadScript]);
        let output = '';
        let errorOutput = '';

        this.activeDownloads.set(downloadId, process);

        process.stdout.on('data', (data) => {
          output += data.toString();
          
          // Emit progress if callback provided
          if (onProgress) {
            onProgress({
              status: 'downloading',
              modelId: modelId
            });
          }

          this.emit('download-progress', {
            modelId,
            status: 'downloading'
          });
        });

        process.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        process.on('close', (code) => {
          this.activeDownloads.delete(downloadId);
          
          if (code === 0) {
            try {
              const result = JSON.parse(output.trim().split('\n').pop());
              
              if (result.success) {
                console.log(`Model ${modelId} downloaded successfully to ${result.path}`);
                resolve({
                  success: true,
                  modelId: result.model_id,
                  path: result.path,
                  cached: false
                });
              } else {
                reject(new Error(result.error));
              }
            } catch (parseError) {
              reject(new Error(`Failed to parse download result: ${parseError.message}`));
            }
          } else {
            reject(new Error(`Download failed: ${errorOutput || 'Unknown error'}`));
          }
        });

        process.on('error', (error) => {
          this.activeDownloads.delete(downloadId);
          reject(new Error(`Download process failed: ${error.message}`));
        });
      });
    } catch (error) {
      console.error(`Failed to download model ${modelId}:`, error.message);
      throw new Error(`Model download failed: ${error.message}`);
    }
  }

  /**
   * Get the cache path for a model if it exists
   */
  async getModelCachePath(modelId) {
    try {
      // HuggingFace cache structure: models--{org}--{model}
      const sanitizedId = modelId.replace('/', '--');
      const modelDir = path.join(this.cacheDir, `models--${sanitizedId}`);
      
      // Check if directory exists
      try {
        await fs.access(modelDir);
        return modelDir;
      } catch {
        return null;
      }
    } catch (error) {
      console.warn(`Failed to check cache for ${modelId}:`, error.message);
      return null;
    }
  }

  /**
   * List all cached models
   */
  async listCachedModels() {
    try {
      const entries = await fs.readdir(this.cacheDir);
      const models = [];

      for (const entry of entries) {
        if (entry.startsWith('models--')) {
          const modelId = entry.replace('models--', '').replace('--', '/');
          const modelPath = path.join(this.cacheDir, entry);
          
          try {
            const stats = await fs.stat(modelPath);
            const size = await this.getDirectorySize(modelPath);
            
            models.push({
              id: modelId,
              path: modelPath,
              size: size,
              cached_at: stats.mtime
            });
          } catch (error) {
            console.warn(`Failed to get stats for ${modelId}:`, error.message);
          }
        }
      }

      return models;
    } catch (error) {
      console.error('Failed to list cached models:', error.message);
      return [];
    }
  }

  /**
   * Get total size of a directory
   */
  async getDirectorySize(dirPath) {
    let totalSize = 0;

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          totalSize += await this.getDirectorySize(fullPath);
        } else {
          const stats = await fs.stat(fullPath);
          totalSize += stats.size;
        }
      }
    } catch (error) {
      console.warn(`Failed to calculate directory size for ${dirPath}:`, error.message);
    }

    return totalSize;
  }

  /**
   * Delete a cached model
   */
  async deleteCachedModel(modelId) {
    try {
      const modelPath = await this.getModelCachePath(modelId);
      
      if (!modelPath) {
        throw new Error(`Model ${modelId} not found in cache`);
      }

      await fs.rm(modelPath, { recursive: true, force: true });
      
      console.log(`Model ${modelId} deleted from cache`);
      return { success: true, modelId };
    } catch (error) {
      console.error(`Failed to delete cached model ${modelId}:`, error.message);
      throw new Error(`Failed to delete model: ${error.message}`);
    }
  }

  /**
   * Load a model for inference using Python Transformers
   */
  async loadModel(modelId, options = {}) {
    try {
      // Check if model is already loaded
      if (this.loadedModels.has(modelId)) {
        console.log(`Model ${modelId} already loaded`);
        return this.loadedModels.get(modelId);
      }

      // Ensure model is downloaded
      const downloadResult = await this.downloadModel(modelId);
      
      const loadScript = `
import sys
import json
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline

model_id = "${modelId}"
device = "${options.device || 'auto'}"

try:
    # Load tokenizer and model
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    model = AutoModelForCausalLM.from_pretrained(
        model_id,
        device_map=device,
        torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
        low_cpu_mem_usage=True
    )
    
    result = {
        "success": True,
        "model_id": model_id,
        "device": str(model.device)
    }
    print(json.dumps(result))
    
    # Keep process alive for inference
    while True:
        line = sys.stdin.readline()
        if not line:
            break
            
        try:
            request = json.loads(line)
            
            if request.get("action") == "generate":
                inputs = tokenizer(request["prompt"], return_tensors="pt").to(model.device)
                
                outputs = model.generate(
                    **inputs,
                    max_new_tokens=request.get("max_tokens", 512),
                    temperature=request.get("temperature", 0.7),
                    top_p=request.get("top_p", 0.9),
                    top_k=request.get("top_k", 40),
                    do_sample=True
                )
                
                text = tokenizer.decode(outputs[0], skip_special_tokens=True)
                
                response = {
                    "success": True,
                    "text": text
                }
                print(json.dumps(response))
                sys.stdout.flush()
                
            elif request.get("action") == "unload":
                break
                
        except Exception as e:
            error_response = {
                "success": False,
                "error": str(e)
            }
            print(json.dumps(error_response))
            sys.stdout.flush()
    
    sys.exit(0)
    
except Exception as e:
    result = {
        "success": False,
        "error": str(e)
    }
    print(json.dumps(result))
    sys.exit(1)
`;

      return new Promise((resolve, reject) => {
        const process = spawn(this.pythonPath, ['-c', loadScript]);
        let output = '';

        process.stdout.on('data', (data) => {
          const lines = data.toString().split('\n');
          
          for (const line of lines) {
            if (line.trim()) {
              try {
                const result = JSON.parse(line);
                
                if (result.success && !this.loadedModels.has(modelId)) {
                  // Model loaded successfully
                  this.loadedModels.set(modelId, {
                    process,
                    device: result.device,
                    loadedAt: Date.now()
                  });
                  
                  console.log(`Model ${modelId} loaded on ${result.device}`);
                  resolve({
                    success: true,
                    modelId,
                    device: result.device
                  });
                }
              } catch (parseError) {
                // Not JSON, might be progress output
                output += line + '\n';
              }
            }
          }
        });

        process.stderr.on('data', (data) => {
          console.warn(`Model loading stderr: ${data.toString()}`);
        });

        process.on('close', (code) => {
          this.loadedModels.delete(modelId);
          
          if (code !== 0) {
            reject(new Error(`Model loading failed with code ${code}`));
          }
        });

        process.on('error', (error) => {
          reject(new Error(`Model loading process failed: ${error.message}`));
        });
      });
    } catch (error) {
      console.error(`Failed to load model ${modelId}:`, error.message);
      throw new Error(`Model loading failed: ${error.message}`);
    }
  }

  /**
   * Generate text with a loaded model
   */
  async generate(modelId, prompt, options = {}) {
    try {
      const modelInfo = this.loadedModels.get(modelId);
      
      if (!modelInfo) {
        throw new Error(`Model ${modelId} not loaded. Call loadModel() first.`);
      }

      const request = {
        action: 'generate',
        prompt,
        max_tokens: options.max_tokens || 512,
        temperature: options.temperature ?? 0.7,
        top_p: options.top_p ?? 0.9,
        top_k: options.top_k ?? 40
      };

      return new Promise((resolve, reject) => {
        let responseReceived = false;

        const dataHandler = (data) => {
          const lines = data.toString().split('\n');
          
          for (const line of lines) {
            if (line.trim()) {
              try {
                const result = JSON.parse(line);
                
                if (!responseReceived) {
                  responseReceived = true;
                  
                  if (result.success) {
                    resolve({
                      text: result.text,
                      model: modelId
                    });
                  } else {
                    reject(new Error(result.error));
                  }
                }
              } catch (parseError) {
                // Ignore non-JSON lines
              }
            }
          }
        };

        modelInfo.process.stdout.once('data', dataHandler);
        
        // Send request
        modelInfo.process.stdin.write(JSON.stringify(request) + '\n');

        // Timeout
        setTimeout(() => {
          if (!responseReceived) {
            modelInfo.process.stdout.removeListener('data', dataHandler);
            reject(new Error('Generation timeout'));
          }
        }, this.timeout);
      });
    } catch (error) {
      console.error(`Generation failed for model ${modelId}:`, error.message);
      throw new Error(`Generation failed: ${error.message}`);
    }
  }

  /**
   * Unload a model from memory
   */
  async unloadModel(modelId) {
    try {
      const modelInfo = this.loadedModels.get(modelId);
      
      if (!modelInfo) {
        console.warn(`Model ${modelId} not loaded`);
        return { success: true, modelId };
      }

      // Send unload command
      const request = { action: 'unload' };
      modelInfo.process.stdin.write(JSON.stringify(request) + '\n');
      
      // Wait a bit then kill process
      setTimeout(() => {
        if (modelInfo.process && !modelInfo.process.killed) {
          modelInfo.process.kill();
        }
      }, 1000);

      this.loadedModels.delete(modelId);
      
      console.log(`Model ${modelId} unloaded`);
      return { success: true, modelId };
    } catch (error) {
      console.error(`Failed to unload model ${modelId}:`, error.message);
      throw new Error(`Failed to unload model: ${error.message}`);
    }
  }

  /**
   * Get model card (README) from HuggingFace
   */
  async getModelCard(modelId) {
    try {
      const headers = {};
      if (this.apiToken) {
        headers['Authorization'] = `Bearer ${this.apiToken}`;
      }

      const response = await axios.get(
        `${this.apiUrl}/${modelId}/raw/main/README.md`,
        {
          headers,
          timeout: this.timeout
        }
      );

      return response.data;
    } catch (error) {
      console.error(`Failed to get model card for ${modelId}:`, error.message);
      return null;
    }
  }

  /**
   * Cancel all active downloads
   */
  cancelAllDownloads() {
    for (const [downloadId, process] of this.activeDownloads.entries()) {
      try {
        process.kill();
        this.activeDownloads.delete(downloadId);
      } catch (error) {
        console.warn(`Failed to cancel download ${downloadId}:`, error.message);
      }
    }
  }

  /**
   * Cleanup - unload all models and cancel downloads
   */
  async cleanup() {
    // Cancel downloads
    this.cancelAllDownloads();
    
    // Unload all models
    const modelIds = Array.from(this.loadedModels.keys());
    for (const modelId of modelIds) {
      try {
        await this.unloadModel(modelId);
      } catch (error) {
        console.warn(`Failed to unload model ${modelId}:`, error.message);
      }
    }
  }

  /**
   * Get resource usage statistics
   */
  getResourceStats() {
    return {
      loadedModels: Array.from(this.loadedModels.keys()),
      activeDownloads: this.activeDownloads.size,
      cacheDir: this.cacheDir
    };
  }
}

module.exports = HuggingFaceClient;

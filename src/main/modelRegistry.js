const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const config = require('./config');
const ModelCompatibility = require('./modelCompatibility');

/**
 * Model Registry - Manages model metadata and storage
 * Provides comprehensive model scanning, categorization, and metadata extraction
 */
class ModelRegistry {
  constructor() {
    this.registryPath = path.join(config.paths.models, 'registry.json');
    this.models = new Map();
    this.initialized = false;
    this.compatibility = new ModelCompatibility();
  }

  /**
   * Initialize the model registry
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Ensure models directory exists with ComfyUI-compatible structure
      await fs.mkdir(config.paths.models, { recursive: true });
      
      // Core model directories (ComfyUI-compatible)
      await fs.mkdir(path.join(config.paths.models, 'checkpoints'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'loras'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'controlnet'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'vae'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'clip'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'clip_vision'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'text_encoders'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'unet'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'diffusion_models'), { recursive: true });
      
      // Additional model directories
      await fs.mkdir(path.join(config.paths.models, 'embeddings'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'hypernetworks'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'upscale_models'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'gligen'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'style_models'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'photomaker'), { recursive: true });
      await fs.mkdir(path.join(config.paths.models, 'audio_encoders'), { recursive: true });

      // Load existing registry
      await this.loadRegistry();
      
      this.initialized = true;
      console.log('Model registry initialized with ComfyUI-compatible structure');
    } catch (error) {
      console.error('Failed to initialize model registry:', error);
      throw error;
    }
  }

  /**
   * Load registry from disk
   */
  async loadRegistry() {
    try {
      const data = await fs.readFile(this.registryPath, 'utf8');
      const registry = JSON.parse(data);
      
      // Convert array to Map
      if (Array.isArray(registry.models)) {
        registry.models.forEach(model => {
          this.models.set(model.id, model);
        });
      }
      
      console.log(`Loaded ${this.models.size} models from registry`);
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('No existing registry found, creating new one');
        this.models = new Map();
      } else {
        throw error;
      }
    }
  }

  /**
   * Save registry to disk
   */
  async saveRegistry() {
    try {
      const registry = {
        version: '1.0.0',
        lastUpdated: new Date().toISOString(),
        models: Array.from(this.models.values())
      };

      await fs.writeFile(
        this.registryPath,
        JSON.stringify(registry, null, 2),
        'utf8'
      );
      
      console.log(`Saved ${this.models.size} models to registry`);
    } catch (error) {
      console.error('Failed to save registry:', error);
      throw error;
    }
  }

  /**
   * Scan all model directories and update registry
   */
  async scanModels() {
    console.log('Starting comprehensive model scan...');
    
    const categories = [
      { type: 'checkpoint', dir: 'checkpoints' },
      { type: 'lora', dir: 'loras' },
      { type: 'controlnet', dir: 'controlnet' },
      { type: 'vae', dir: 'vae' }
    ];

    const scannedModels = [];

    for (const category of categories) {
      const categoryPath = path.join(config.paths.models, category.dir);
      
      try {
        const files = await this.scanDirectory(categoryPath);
        
        for (const file of files) {
          const modelInfo = await this.extractModelMetadata(file, category.type);
          if (modelInfo) {
            scannedModels.push(modelInfo);
          }
        }
      } catch (error) {
        console.warn(`Failed to scan ${category.type} directory:`, error.message);
      }
    }

    // Update registry with scanned models
    for (const model of scannedModels) {
      this.models.set(model.id, model);
    }

    await this.saveRegistry();
    
    console.log(`Model scan complete: ${scannedModels.length} models found`);
    return scannedModels;
  }

  /**
   * Recursively scan directory for model files
   */
  async scanDirectory(dirPath) {
    const modelFiles = [];
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          // Recursively scan subdirectories
          const subFiles = await this.scanDirectory(fullPath);
          modelFiles.push(...subFiles);
        } else if (entry.isFile()) {
          // Check if file is a model file
          const ext = path.extname(entry.name).toLowerCase();
          if (['.ckpt', '.safetensors', '.gguf', '.pt', '.pth', '.bin'].includes(ext)) {
            modelFiles.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Failed to scan directory ${dirPath}:`, error.message);
    }
    
    return modelFiles;
  }

  /**
   * Extract metadata from model file
   */
  async extractModelMetadata(filePath, type) {
    try {
      const stats = await fs.stat(filePath);
      const fileName = path.basename(filePath);
      const ext = path.extname(fileName).toLowerCase();
      
      // Generate unique ID based on file path
      const id = crypto
        .createHash('md5')
        .update(filePath)
        .digest('hex')
        .substring(0, 16);

      // Detect format and validate
      const formatInfo = await this.compatibility.detectFormat(filePath);
      
      // Detect actual model type if not provided
      const detectedType = type || this.compatibility.detectModelType(filePath);

      // Basic metadata
      const metadata = {
        id,
        name: fileName,
        path: filePath,
        type: detectedType,
        format: ext.substring(1), // Remove leading dot
        formatInfo: {
          name: formatInfo.name,
          description: formatInfo.description,
          secure: formatInfo.secure,
          fastLoad: formatInfo.fastLoad,
          valid: formatInfo.valid
        },
        size: stats.size,
        sizeFormatted: this.formatBytes(stats.size),
        created: stats.birthtime,
        modified: stats.mtime,
        metadata: {
          baseModel: this.detectBaseModel(fileName),
          resolution: this.detectResolution(fileName),
          tags: this.extractTags(fileName),
          description: '',
          author: '',
          license: 'Unknown'
        },
        performance: {
          vramUsage: this.estimateVRAM(detectedType, stats.size),
          inferenceTime: 0,
          qualityScore: 0
        },
        compatibility: {
          backends: this.compatibility.getCompatibleBackends(metadata),
          requiredExtensions: []
        }
      };

      // Check integrity
      const integrity = await this.compatibility.checkIntegrity(filePath);
      metadata.integrity = integrity;

      // Try to extract additional metadata from file
      await this.extractAdvancedMetadata(filePath, metadata);

      return metadata;
    } catch (error) {
      console.error(`Failed to extract metadata from ${filePath}:`, error);
      return null;
    }
  }

  /**
   * Detect base model from filename
   */
  detectBaseModel(fileName) {
    const lower = fileName.toLowerCase();
    
    if (lower.includes('sdxl') || lower.includes('xl')) return 'SDXL';
    if (lower.includes('sd15') || lower.includes('sd_1.5') || lower.includes('v1-5')) return 'SD 1.5';
    if (lower.includes('sd2') || lower.includes('sd_2')) return 'SD 2.x';
    if (lower.includes('flux')) return 'Flux';
    if (lower.includes('llama')) return 'Llama';
    if (lower.includes('mistral')) return 'Mistral';
    
    return 'Unknown';
  }

  /**
   * Detect resolution from filename
   */
  detectResolution(fileName) {
    const lower = fileName.toLowerCase();
    
    if (lower.includes('1024') || lower.includes('sdxl')) return '1024x1024';
    if (lower.includes('768')) return '768x768';
    if (lower.includes('512')) return '512x512';
    
    return 'Unknown';
  }

  /**
   * Extract tags from filename
   */
  extractTags(fileName) {
    const tags = [];
    const lower = fileName.toLowerCase();
    
    // Style tags
    if (lower.includes('anime')) tags.push('anime');
    if (lower.includes('realistic') || lower.includes('photo')) tags.push('realistic');
    if (lower.includes('artistic') || lower.includes('art')) tags.push('artistic');
    if (lower.includes('cartoon')) tags.push('cartoon');
    
    // Quality tags
    if (lower.includes('hd') || lower.includes('high')) tags.push('high-quality');
    if (lower.includes('fp16')) tags.push('fp16');
    if (lower.includes('fp32')) tags.push('fp32');
    
    // Type tags
    if (lower.includes('inpaint')) tags.push('inpainting');
    if (lower.includes('controlnet')) tags.push('controlnet');
    if (lower.includes('lora')) tags.push('lora');
    
    return tags;
  }

  /**
   * Estimate VRAM usage based on model type and size
   */
  estimateVRAM(type, sizeBytes) {
    const sizeGB = sizeBytes / (1024 ** 3);
    
    switch (type) {
      case 'checkpoint':
        // Checkpoints typically need 1.5-2x their size in VRAM
        return Math.ceil(sizeGB * 1.8);
      case 'lora':
        // LoRAs are much smaller and add minimal VRAM
        return Math.ceil(sizeGB * 0.5);
      case 'controlnet':
        // ControlNet models need about 1.5x their size
        return Math.ceil(sizeGB * 1.5);
      case 'vae':
        // VAE models are relatively small
        return Math.ceil(sizeGB * 1.2);
      default:
        return Math.ceil(sizeGB * 1.5);
    }
  }

  /**
   * Validate model compatibility with hardware
   */
  async validateModelCompatibility(modelId, hardwareInfo) {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    return await this.compatibility.validateCompatibility(model, hardwareInfo);
  }

  /**
   * Select best backend for model
   */
  selectBestBackend(modelId, hardwareInfo) {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    return this.compatibility.selectBestBackend(model, hardwareInfo);
  }

  /**
   * Extract advanced metadata from model file
   * This is a placeholder for future implementation
   */
  async extractAdvancedMetadata(filePath, metadata) {
    // TODO: Implement safetensors metadata reading
    // TODO: Implement GGUF metadata reading
    // For now, just return the basic metadata
    return metadata;
  }

  /**
   * Format bytes to human-readable string
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Get all models
   */
  getAllModels() {
    return Array.from(this.models.values());
  }

  /**
   * Get models by type
   */
  getModelsByType(type) {
    return this.getAllModels().filter(model => model.type === type);
  }

  /**
   * Get model by ID
   */
  getModelById(id) {
    return this.models.get(id);
  }

  /**
   * Get model by path
   */
  getModelByPath(filePath) {
    return this.getAllModels().find(model => model.path === filePath);
  }

  /**
   * Add or update model in registry
   */
  async addModel(modelInfo) {
    this.models.set(modelInfo.id, modelInfo);
    await this.saveRegistry();
    return modelInfo;
  }

  /**
   * Remove model from registry
   */
  async removeModel(id) {
    const removed = this.models.delete(id);
    if (removed) {
      await this.saveRegistry();
    }
    return removed;
  }

  /**
   * Update model metadata
   */
  async updateModel(id, updates) {
    const model = this.models.get(id);
    if (!model) {
      throw new Error(`Model ${id} not found`);
    }

    const updated = { ...model, ...updates };
    this.models.set(id, updated);
    await this.saveRegistry();
    
    return updated;
  }

  /**
   * Search models by query
   */
  searchModels(query) {
    const lowerQuery = query.toLowerCase();
    
    return this.getAllModels().filter(model => {
      return (
        model.name.toLowerCase().includes(lowerQuery) ||
        model.type.toLowerCase().includes(lowerQuery) ||
        model.metadata.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
        model.metadata.baseModel.toLowerCase().includes(lowerQuery)
      );
    });
  }

  /**
   * Get registry statistics
   */
  getStatistics() {
    const models = this.getAllModels();
    
    return {
      total: models.length,
      byType: {
        checkpoint: models.filter(m => m.type === 'checkpoint').length,
        lora: models.filter(m => m.type === 'lora').length,
        controlnet: models.filter(m => m.type === 'controlnet').length,
        vae: models.filter(m => m.type === 'vae').length
      },
      byFormat: models.reduce((acc, model) => {
        acc[model.format] = (acc[model.format] || 0) + 1;
        return acc;
      }, {}),
      totalSize: models.reduce((sum, model) => sum + model.size, 0),
      totalSizeFormatted: this.formatBytes(
        models.reduce((sum, model) => sum + model.size, 0)
      )
    };
  }
}

module.exports = ModelRegistry;

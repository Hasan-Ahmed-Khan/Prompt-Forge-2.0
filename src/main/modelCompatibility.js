const fs = require('fs').promises;
const path = require('path');

/**
 * Model Compatibility Detection System
 * Handles format detection, backend routing, and validation
 */
class ModelCompatibility {
  constructor() {
    // Supported model formats and their characteristics
    this.formats = {
      '.safetensors': {
        name: 'SafeTensors',
        description: 'Safe serialization format for ML models',
        backends: ['diffusers', 'pytorch', 'comfyui'],
        priority: 1,
        secure: true,
        fastLoad: true
      },
      '.ckpt': {
        name: 'Checkpoint',
        description: 'PyTorch checkpoint format',
        backends: ['pytorch', 'diffusers', 'comfyui'],
        priority: 2,
        secure: false,
        fastLoad: false
      },
      '.gguf': {
        name: 'GGUF',
        description: 'GPT-Generated Unified Format for LLMs',
        backends: ['llama.cpp', 'ollama'],
        priority: 1,
        secure: true,
        fastLoad: true
      },
      '.pt': {
        name: 'PyTorch',
        description: 'PyTorch model file',
        backends: ['pytorch'],
        priority: 2,
        secure: false,
        fastLoad: false
      },
      '.pth': {
        name: 'PyTorch',
        description: 'PyTorch model file',
        backends: ['pytorch'],
        priority: 2,
        secure: false,
        fastLoad: false
      },
      '.bin': {
        name: 'Binary',
        description: 'Binary model format',
        backends: ['pytorch', 'diffusers', 'transformers'],
        priority: 3,
        secure: false,
        fastLoad: false
      },
      '.onnx': {
        name: 'ONNX',
        description: 'Open Neural Network Exchange format',
        backends: ['onnx'],
        priority: 1,
        secure: true,
        fastLoad: true
      }
    };

    // Backend capabilities and requirements
    this.backends = {
      'diffusers': {
        name: 'HuggingFace Diffusers',
        types: ['checkpoint', 'lora', 'vae'],
        formats: ['.safetensors', '.ckpt', '.bin'],
        requirements: ['python', 'torch', 'diffusers'],
        gpu: true,
        cpu: true
      },
      'pytorch': {
        name: 'PyTorch',
        types: ['checkpoint', 'lora', 'controlnet', 'vae'],
        formats: ['.safetensors', '.ckpt', '.pt', '.pth', '.bin'],
        requirements: ['python', 'torch'],
        gpu: true,
        cpu: true
      },
      'comfyui': {
        name: 'ComfyUI',
        types: ['checkpoint', 'lora', 'controlnet', 'vae'],
        formats: ['.safetensors', '.ckpt'],
        requirements: ['python', 'torch', 'comfyui'],
        gpu: true,
        cpu: true
      },
      'llama.cpp': {
        name: 'llama.cpp',
        types: ['llm'],
        formats: ['.gguf'],
        requirements: ['llama.cpp'],
        gpu: true,
        cpu: true
      },
      'ollama': {
        name: 'Ollama',
        types: ['llm'],
        formats: ['.gguf'],
        requirements: ['ollama'],
        gpu: true,
        cpu: true
      },
      'onnx': {
        name: 'ONNX Runtime',
        types: ['checkpoint', 'lora'],
        formats: ['.onnx'],
        requirements: ['onnxruntime'],
        gpu: true,
        cpu: true
      },
      'transformers': {
        name: 'HuggingFace Transformers',
        types: ['llm', 'vision'],
        formats: ['.bin', '.safetensors'],
        requirements: ['python', 'transformers'],
        gpu: true,
        cpu: true
      }
    };
  }

  /**
   * Detect model format from file
   */
  async detectFormat(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    if (!this.formats[ext]) {
      throw new Error(`Unsupported model format: ${ext}`);
    }

    const format = this.formats[ext];
    
    // Additional validation based on file content
    const validation = await this.validateFormat(filePath, ext);

    return {
      extension: ext,
      ...format,
      valid: validation.valid,
      details: validation.details
    };
  }

  /**
   * Validate model format by checking file structure
   */
  async validateFormat(filePath, ext) {
    try {
      const stats = await fs.stat(filePath);
      
      // Basic size validation
      if (stats.size === 0) {
        return {
          valid: false,
          details: 'File is empty'
        };
      }

      // Format-specific validation
      switch (ext) {
        case '.safetensors':
          return await this.validateSafeTensors(filePath);
        case '.gguf':
          return await this.validateGGUF(filePath);
        case '.onnx':
          return await this.validateONNX(filePath);
        default:
          // For other formats, basic checks are sufficient
          return {
            valid: true,
            details: 'Basic validation passed'
          };
      }
    } catch (error) {
      return {
        valid: false,
        details: `Validation error: ${error.message}`
      };
    }
  }

  /**
   * Validate SafeTensors format
   */
  async validateSafeTensors(filePath) {
    try {
      const fd = await fs.open(filePath, 'r');
      const buffer = Buffer.allocUnsafe(8);
      
      // Read first 8 bytes to get header size
      await fd.read(buffer, 0, 8, 0);
      const headerSize = buffer.readBigUInt64LE(0);
      
      await fd.close();

      if (headerSize > 0 && headerSize < 100000000) { // Reasonable header size
        return {
          valid: true,
          details: 'Valid SafeTensors format'
        };
      } else {
        return {
          valid: false,
          details: 'Invalid SafeTensors header'
        };
      }
    } catch (error) {
      return {
        valid: false,
        details: `SafeTensors validation failed: ${error.message}`
      };
    }
  }

  /**
   * Validate GGUF format
   */
  async validateGGUF(filePath) {
    try {
      const fd = await fs.open(filePath, 'r');
      const buffer = Buffer.allocUnsafe(4);
      
      // Read magic number (first 4 bytes should be "GGUF")
      await fd.read(buffer, 0, 4, 0);
      const magic = buffer.toString('ascii');
      
      await fd.close();

      if (magic === 'GGUF') {
        return {
          valid: true,
          details: 'Valid GGUF format'
        };
      } else {
        return {
          valid: false,
          details: 'Invalid GGUF magic number'
        };
      }
    } catch (error) {
      return {
        valid: false,
        details: `GGUF validation failed: ${error.message}`
      };
    }
  }

  /**
   * Validate ONNX format
   */
  async validateONNX(filePath) {
    try {
      const fd = await fs.open(filePath, 'r');
      const buffer = Buffer.allocUnsafe(4);
      
      // ONNX files are protobuf format, check for protobuf signature
      await fd.read(buffer, 0, 4, 0);
      
      await fd.close();

      // Basic check - ONNX files should start with specific bytes
      if (buffer[0] === 0x08 || buffer[0] === 0x0a) {
        return {
          valid: true,
          details: 'Valid ONNX format'
        };
      } else {
        return {
          valid: false,
          details: 'Invalid ONNX format'
        };
      }
    } catch (error) {
      return {
        valid: false,
        details: `ONNX validation failed: ${error.message}`
      };
    }
  }

  /**
   * Get compatible backends for a model
   */
  getCompatibleBackends(modelInfo) {
    const format = modelInfo.format;
    const type = modelInfo.type;
    const ext = `.${format}`;

    const compatible = [];

    for (const [backendId, backend] of Object.entries(this.backends)) {
      // Check if backend supports this format
      if (!backend.formats.includes(ext)) {
        continue;
      }

      // Check if backend supports this model type
      if (!backend.types.includes(type)) {
        continue;
      }

      compatible.push({
        id: backendId,
        name: backend.name,
        requirements: backend.requirements,
        gpu: backend.gpu,
        cpu: backend.cpu,
        priority: this.formats[ext]?.priority || 3
      });
    }

    // Sort by priority (lower is better)
    compatible.sort((a, b) => a.priority - b.priority);

    return compatible;
  }

  /**
   * Select best backend for model
   */
  selectBestBackend(modelInfo, hardwareInfo) {
    const compatible = this.getCompatibleBackends(modelInfo);

    if (compatible.length === 0) {
      throw new Error(`No compatible backend found for ${modelInfo.name}`);
    }

    // If GPU is available, prefer GPU-capable backends
    if (hardwareInfo?.gpu?.detected && hardwareInfo.gpu.vramFree > 0) {
      const gpuBackends = compatible.filter(b => b.gpu);
      if (gpuBackends.length > 0) {
        return gpuBackends[0];
      }
    }

    // Otherwise, use CPU-capable backend
    const cpuBackends = compatible.filter(b => b.cpu);
    if (cpuBackends.length > 0) {
      return cpuBackends[0];
    }

    // Fallback to first compatible backend
    return compatible[0];
  }

  /**
   * Check model integrity
   */
  async checkIntegrity(filePath) {
    try {
      const stats = await fs.stat(filePath);
      
      // Check if file exists and is readable
      await fs.access(filePath, fs.constants.R_OK);

      // Check file size is reasonable
      if (stats.size === 0) {
        return {
          valid: false,
          error: 'File is empty'
        };
      }

      // Check if file is corrupted by trying to read it
      const fd = await fs.open(filePath, 'r');
      const buffer = Buffer.allocUnsafe(1024);
      
      try {
        await fd.read(buffer, 0, 1024, 0);
        await fd.close();
      } catch (error) {
        await fd.close();
        return {
          valid: false,
          error: 'File appears to be corrupted'
        };
      }

      return {
        valid: true,
        size: stats.size,
        modified: stats.mtime
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Get model type from path and metadata
   */
  detectModelType(filePath, metadata = {}) {
    const fileName = path.basename(filePath).toLowerCase();
    const dirName = path.basename(path.dirname(filePath)).toLowerCase();

    // Check directory name first
    if (dirName.includes('checkpoint')) return 'checkpoint';
    if (dirName.includes('lora')) return 'lora';
    if (dirName.includes('controlnet')) return 'controlnet';
    if (dirName.includes('vae')) return 'vae';

    // Check filename
    if (fileName.includes('lora')) return 'lora';
    if (fileName.includes('controlnet') || fileName.includes('control_net')) return 'controlnet';
    if (fileName.includes('vae')) return 'vae';
    if (fileName.includes('llama') || fileName.includes('mistral') || fileName.includes('gpt')) return 'llm';

    // Check file extension
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.gguf') return 'llm';

    // Default to checkpoint for image models
    return 'checkpoint';
  }

  /**
   * Validate model compatibility with system
   */
  async validateCompatibility(modelInfo, hardwareInfo) {
    const results = {
      compatible: true,
      warnings: [],
      errors: [],
      recommendations: []
    };

    // Check format validity
    const formatInfo = await this.detectFormat(modelInfo.path);
    if (!formatInfo.valid) {
      results.compatible = false;
      results.errors.push(`Invalid model format: ${formatInfo.details}`);
      return results;
    }

    // Check file integrity
    const integrity = await this.checkIntegrity(modelInfo.path);
    if (!integrity.valid) {
      results.compatible = false;
      results.errors.push(`Model integrity check failed: ${integrity.error}`);
      return results;
    }

    // Check backend compatibility
    const backends = this.getCompatibleBackends(modelInfo);
    if (backends.length === 0) {
      results.compatible = false;
      results.errors.push('No compatible backend found for this model');
      return results;
    }

    // Check hardware requirements
    if (hardwareInfo) {
      const requiredVRAM = modelInfo.performance?.vramUsage || 0;
      const availableVRAM = hardwareInfo.gpu?.vramFree || 0;

      if (requiredVRAM > availableVRAM) {
        results.warnings.push(
          `Model requires ${requiredVRAM}GB VRAM, but only ${availableVRAM}GB available`
        );
        results.recommendations.push('Consider using CPU mode or cloud GPU');
      }

      // Check if GPU is available
      if (!hardwareInfo.gpu?.detected) {
        results.warnings.push('No GPU detected, will use CPU (slower performance)');
      }
    }

    return results;
  }

  /**
   * Get format information
   */
  getFormatInfo(extension) {
    return this.formats[extension] || null;
  }

  /**
   * Get backend information
   */
  getBackendInfo(backendId) {
    return this.backends[backendId] || null;
  }

  /**
   * Get all supported formats
   */
  getSupportedFormats() {
    return Object.keys(this.formats);
  }

  /**
   * Get all available backends
   */
  getAvailableBackends() {
    return Object.keys(this.backends);
  }
}

module.exports = ModelCompatibility;

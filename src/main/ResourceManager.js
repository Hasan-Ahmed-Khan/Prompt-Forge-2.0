/**
 * ResourceManager - GPU memory management and resource monitoring
 * Extends hardware detection with VRAM monitoring and automatic model unloading
 */

const EventEmitter = require('events');

class ResourceManager extends EventEmitter {
  constructor(hardwareUtils) {
    super();
    this.hardwareUtils = hardwareUtils;
    this.loadedModels = new Map(); // modelId -> { size, lastUsed, priority }
    this.vramLimit = null; // Will be set based on GPU
    this.vramReserved = 512; // MB reserved for system
    this.monitorInterval = null;
    this.monitoringActive = false;
    this.resourceHistory = [];
    this.maxHistorySize = 100;
  }

  /**
   * Initialize resource manager
   */
  async initialize() {
    const hardware = await this.hardwareUtils.getHardwareInfo();
    
    if (hardware.gpu.detected && hardware.gpu.vram > 0) {
      this.vramLimit = hardware.gpu.vram - this.vramReserved;
      console.log(`Resource Manager initialized with ${this.vramLimit}MB VRAM available`);
    } else {
      console.warn('No GPU detected or VRAM information unavailable');
      this.vramLimit = 0;
    }

    return {
      initialized: true,
      vramLimit: this.vramLimit,
      gpuDetected: hardware.gpu.detected,
    };
  }

  /**
   * Start monitoring resource usage
   * @param {number} interval - Monitoring interval in ms (default: 1000)
   */
  startMonitoring(interval = 1000) {
    if (this.monitoringActive) {
      return;
    }

    this.monitoringActive = true;
    this.monitorInterval = setInterval(async () => {
      try {
        const resources = await this.getCurrentResources();
        
        // Add to history
        this.resourceHistory.push({
          timestamp: Date.now(),
          ...resources,
        });

        // Trim history
        if (this.resourceHistory.length > this.maxHistorySize) {
          this.resourceHistory.shift();
        }

        // Emit resource update
        this.emit('resource-update', resources);

        // Check for resource warnings
        this.checkResourceWarnings(resources);
      } catch (error) {
        console.error('Resource monitoring error:', error);
      }
    }, interval);

    console.log(`Resource monitoring started (interval: ${interval}ms)`);
  }

  /**
   * Stop monitoring resource usage
   */
  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
      this.monitoringActive = false;
      console.log('Resource monitoring stopped');
    }
  }

  /**
   * Get current resource usage
   */
  async getCurrentResources() {
    const hardware = await this.hardwareUtils.getHardwareInfo();
    
    const vramUsed = hardware.gpu.vramUsed || 0;
    const vramTotal = hardware.gpu.vram || 0;
    const vramFree = hardware.gpu.vramFree || (vramTotal - vramUsed);
    const vramUtilization = vramTotal > 0 ? (vramUsed / vramTotal) * 100 : 0;

    return {
      gpu: {
        name: hardware.gpu.name,
        vramUsed,
        vramFree,
        vramTotal,
        vramUtilization: Math.round(vramUtilization * 100) / 100,
        utilization: hardware.gpu.utilization || 0,
        temperature: hardware.gpu.temperature || 0,
      },
      cpu: {
        model: hardware.cpu.model,
        utilization: hardware.cpu.utilization || 0,
        cores: hardware.cpu.cores,
      },
      memory: {
        total: hardware.memory.total,
        used: hardware.memory.used,
        free: hardware.memory.free,
        utilization: hardware.memory.utilization,
      },
      loadedModels: Array.from(this.loadedModels.entries()).map(([id, info]) => ({
        id,
        size: info.size,
        lastUsed: info.lastUsed,
        priority: info.priority,
      })),
    };
  }

  /**
   * Check for resource warnings
   */
  checkResourceWarnings(resources) {
    // VRAM warning
    if (resources.gpu.vramUtilization > 90) {
      this.emit('resource-warning', {
        type: 'vram-critical',
        message: 'VRAM usage critical (>90%)',
        vramUtilization: resources.gpu.vramUtilization,
        suggestion: 'Consider unloading unused models or reducing batch size',
      });
    } else if (resources.gpu.vramUtilization > 80) {
      this.emit('resource-warning', {
        type: 'vram-high',
        message: 'VRAM usage high (>80%)',
        vramUtilization: resources.gpu.vramUtilization,
        suggestion: 'Monitor VRAM usage closely',
      });
    }

    // Memory warning
    if (resources.memory.utilization > 90) {
      this.emit('resource-warning', {
        type: 'memory-critical',
        message: 'System memory usage critical (>90%)',
        memoryUtilization: resources.memory.utilization,
        suggestion: 'Close other applications or restart the system',
      });
    }

    // Temperature warning
    if (resources.gpu.temperature > 85) {
      this.emit('resource-warning', {
        type: 'temperature-high',
        message: 'GPU temperature high (>85°C)',
        temperature: resources.gpu.temperature,
        suggestion: 'Check GPU cooling and reduce workload',
      });
    }
  }

  /**
   * Register a loaded model
   * @param {string} modelId - Model identifier
   * @param {number} size - Model size in MB
   * @param {number} priority - Model priority (higher = keep longer)
   */
  registerLoadedModel(modelId, size, priority = 0) {
    this.loadedModels.set(modelId, {
      size,
      lastUsed: Date.now(),
      priority,
    });

    this.emit('model-loaded', {
      modelId,
      size,
      totalLoaded: this.loadedModels.size,
      totalVramUsed: this.getTotalLoadedModelSize(),
    });

    console.log(`Model registered: ${modelId} (${size}MB, priority: ${priority})`);
  }

  /**
   * Update model last used timestamp
   * @param {string} modelId - Model identifier
   */
  touchModel(modelId) {
    const model = this.loadedModels.get(modelId);
    if (model) {
      model.lastUsed = Date.now();
    }
  }

  /**
   * Unregister a loaded model
   * @param {string} modelId - Model identifier
   */
  unregisterLoadedModel(modelId) {
    const model = this.loadedModels.get(modelId);
    if (model) {
      this.loadedModels.delete(modelId);
      
      this.emit('model-unloaded', {
        modelId,
        size: model.size,
        totalLoaded: this.loadedModels.size,
        totalVramUsed: this.getTotalLoadedModelSize(),
      });

      console.log(`Model unregistered: ${modelId}`);
      return true;
    }
    return false;
  }

  /**
   * Get total size of loaded models
   */
  getTotalLoadedModelSize() {
    let total = 0;
    for (const model of this.loadedModels.values()) {
      total += model.size;
    }
    return total;
  }

  /**
   * Check if model can be loaded
   * @param {number} modelSize - Model size in MB
   * @returns {Object} Can load result with details
   */
  async canLoadModel(modelSize) {
    const resources = await this.getCurrentResources();
    const currentVramUsed = resources.gpu.vramUsed;
    const vramAvailable = resources.gpu.vramFree;
    const totalLoadedSize = this.getTotalLoadedModelSize();

    // Check if we have enough VRAM
    const canLoad = vramAvailable >= modelSize;

    return {
      canLoad,
      modelSize,
      vramAvailable,
      vramUsed: currentVramUsed,
      vramTotal: resources.gpu.vramTotal,
      loadedModels: this.loadedModels.size,
      totalLoadedSize,
      recommendation: this.getLoadRecommendation(canLoad, modelSize, vramAvailable, resources),
    };
  }

  /**
   * Get recommendation for loading model
   */
  getLoadRecommendation(canLoad, modelSize, vramAvailable, resources) {
    if (canLoad) {
      return {
        action: 'load',
        message: 'Sufficient VRAM available',
      };
    }

    // Calculate how much we need to free
    const needToFree = modelSize - vramAvailable;

    // Check if unloading models would help
    const unloadableSize = this.getUnloadableModelSize();
    if (unloadableSize >= needToFree) {
      return {
        action: 'unload-and-load',
        message: `Unload ${Math.ceil(needToFree)}MB of models to free space`,
        modelsToUnload: this.getModelsToUnload(needToFree),
      };
    }

    // Check if CPU fallback is viable
    if (resources.memory.free * 1024 >= modelSize) {
      return {
        action: 'cpu-fallback',
        message: 'Insufficient VRAM, use CPU inference (slower)',
      };
    }

    // Suggest cloud GPU
    return {
      action: 'cloud-gpu',
      message: 'Insufficient local resources, use cloud GPU',
    };
  }

  /**
   * Get total size of models that can be unloaded
   */
  getUnloadableModelSize() {
    let total = 0;
    for (const model of this.loadedModels.values()) {
      if (model.priority < 10) { // Don't unload high-priority models
        total += model.size;
      }
    }
    return total;
  }

  /**
   * Get models to unload to free specified amount
   * @param {number} targetSize - Size to free in MB
   * @returns {Array} Models to unload
   */
  getModelsToUnload(targetSize) {
    // Sort models by priority (low first) and last used (old first)
    const sortedModels = Array.from(this.loadedModels.entries())
      .filter(([_, model]) => model.priority < 10) // Don't unload high-priority
      .sort((a, b) => {
        // First by priority
        if (a[1].priority !== b[1].priority) {
          return a[1].priority - b[1].priority;
        }
        // Then by last used
        return a[1].lastUsed - b[1].lastUsed;
      });

    const toUnload = [];
    let freedSize = 0;

    for (const [modelId, model] of sortedModels) {
      if (freedSize >= targetSize) {
        break;
      }
      toUnload.push({
        modelId,
        size: model.size,
        priority: model.priority,
        lastUsed: model.lastUsed,
      });
      freedSize += model.size;
    }

    return toUnload;
  }

  /**
   * Automatically unload models to free space
   * @param {number} targetSize - Size to free in MB
   * @returns {Object} Unload result
   */
  async autoUnloadModels(targetSize) {
    const modelsToUnload = this.getModelsToUnload(targetSize);
    
    if (modelsToUnload.length === 0) {
      return {
        success: false,
        message: 'No models available to unload',
        freedSize: 0,
      };
    }

    const unloadedModels = [];
    let freedSize = 0;

    for (const model of modelsToUnload) {
      this.unregisterLoadedModel(model.modelId);
      unloadedModels.push(model.modelId);
      freedSize += model.size;
      
      // Emit unload request
      this.emit('auto-unload-request', {
        modelId: model.modelId,
        size: model.size,
      });
    }

    return {
      success: true,
      unloadedModels,
      freedSize,
      message: `Unloaded ${unloadedModels.length} models, freed ${freedSize}MB`,
    };
  }

  /**
   * Get resource usage history
   * @param {number} limit - Maximum number of entries
   * @returns {Array} Resource history
   */
  getResourceHistory(limit = 50) {
    return this.resourceHistory.slice(-limit);
  }

  /**
   * Get resource statistics
   */
  getStatistics() {
    if (this.resourceHistory.length === 0) {
      return null;
    }

    const vramUsages = this.resourceHistory.map(r => r.gpu.vramUtilization);
    const memoryUsages = this.resourceHistory.map(r => r.memory.utilization);
    const temperatures = this.resourceHistory.map(r => r.gpu.temperature);

    return {
      vram: {
        current: vramUsages[vramUsages.length - 1],
        average: vramUsages.reduce((a, b) => a + b, 0) / vramUsages.length,
        max: Math.max(...vramUsages),
        min: Math.min(...vramUsages),
      },
      memory: {
        current: memoryUsages[memoryUsages.length - 1],
        average: memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length,
        max: Math.max(...memoryUsages),
        min: Math.min(...memoryUsages),
      },
      temperature: {
        current: temperatures[temperatures.length - 1],
        average: temperatures.reduce((a, b) => a + b, 0) / temperatures.length,
        max: Math.max(...temperatures),
        min: Math.min(...temperatures),
      },
      loadedModels: this.loadedModels.size,
      totalLoadedSize: this.getTotalLoadedModelSize(),
    };
  }

  /**
   * Clear all loaded models
   */
  clearAllModels() {
    const count = this.loadedModels.size;
    const totalSize = this.getTotalLoadedModelSize();
    
    this.loadedModels.clear();
    
    this.emit('all-models-cleared', {
      count,
      totalSize,
    });

    console.log(`Cleared all ${count} loaded models (${totalSize}MB)`);
    
    return { count, totalSize };
  }

  /**
   * Get current status
   */
  async getStatus() {
    const resources = await this.getCurrentResources();
    const stats = this.getStatistics();

    return {
      monitoring: this.monitoringActive,
      resources,
      statistics: stats,
      vramLimit: this.vramLimit,
      vramReserved: this.vramReserved,
    };
  }
}

module.exports = ResourceManager;

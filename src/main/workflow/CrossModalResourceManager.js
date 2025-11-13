/**
 * CrossModalResourceManager - Intelligent resource allocation across model types
 * Handles memory management, execution scheduling, and progress tracking for cross-modal workflows
 */

const EventEmitter = require('events');

class CrossModalResourceManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.hardwareUtils = options.hardwareUtils;
    this.modelRegistry = options.modelRegistry;
    
    // Resource tracking
    this.loadedModels = new Map(); // modelId -> { type, vramUsage, lastUsed }
    this.resourceLimits = {
      maxVRAM: options.maxVRAM || 8192, // MB
      maxRAM: options.maxRAM || 16384, // MB
      maxConcurrentModels: options.maxConcurrentModels || 3,
    };
    
    // Execution scheduling
    this.executionQueue = [];
    this.activeExecutions = new Map(); // executionId -> { type, modelType, startTime, progress }
    this.maxConcurrentExecutions = options.maxConcurrentExecutions || 2;
    
    // Model type priorities (higher = more priority)
    this.modelTypePriorities = {
      text: 1,
      image: 2,
      video: 3,
      audio: 2,
    };
    
    // Resource usage estimates per model type (MB)
    this.resourceEstimates = {
      text: { vram: 2048, ram: 4096 },
      image: { vram: 4096, ram: 8192 },
      video: { vram: 6144, ram: 12288 },
      audio: { vram: 1024, ram: 2048 },
    };
    
    // Progress tracking
    this.progressTrackers = new Map(); // executionId -> { stages, currentStage, progress }
    
    // Start cleanup interval
    this.cleanupInterval = setInterval(() => this.performCleanup(), 60000); // Every minute
  }

  /**
   * Request resources for a model
   * @param {string} modelId - Model identifier
   * @param {string} modelType - Model type (text, image, video, audio)
   * @returns {Promise<boolean>} True if resources allocated
   */
  async requestResources(modelId, modelType) {
    // Check if model is already loaded
    if (this.loadedModels.has(modelId)) {
      const modelInfo = this.loadedModels.get(modelId);
      modelInfo.lastUsed = Date.now();
      return true;
    }

    // Get resource requirements
    const requirements = this.getResourceRequirements(modelId, modelType);
    
    // Check if we have enough resources
    const available = await this.getAvailableResources();
    
    if (available.vram < requirements.vram || available.ram < requirements.ram) {
      // Try to free up resources
      const freed = await this.freeResources(requirements);
      
      if (!freed) {
        this.emit('resource-insufficient', {
          modelId,
          modelType,
          required: requirements,
          available,
        });
        return false;
      }
    }

    // Check concurrent model limit
    if (this.loadedModels.size >= this.resourceLimits.maxConcurrentModels) {
      await this.unloadLeastRecentlyUsedModel();
    }

    // Allocate resources
    this.loadedModels.set(modelId, {
      type: modelType,
      vramUsage: requirements.vram,
      ramUsage: requirements.ram,
      lastUsed: Date.now(),
      loadedAt: Date.now(),
    });

    this.emit('resources-allocated', {
      modelId,
      modelType,
      vram: requirements.vram,
      ram: requirements.ram,
    });

    return true;
  }

  /**
   * Release resources for a model
   * @param {string} modelId - Model identifier
   */
  async releaseResources(modelId) {
    if (!this.loadedModels.has(modelId)) {
      return;
    }

    const modelInfo = this.loadedModels.get(modelId);
    this.loadedModels.delete(modelId);

    this.emit('resources-released', {
      modelId,
      type: modelInfo.type,
      vram: modelInfo.vramUsage,
      ram: modelInfo.ramUsage,
    });
  }

  /**
   * Get resource requirements for a model
   * @param {string} modelId - Model identifier
   * @param {string} modelType - Model type
   * @returns {Object} Resource requirements
   */
  getResourceRequirements(modelId, modelType) {
    // Try to get actual requirements from model registry
    if (this.modelRegistry) {
      const modelInfo = this.modelRegistry.getModelInfo(modelId);
      if (modelInfo && modelInfo.performance) {
        return {
          vram: modelInfo.performance.vramUsage || this.resourceEstimates[modelType].vram,
          ram: modelInfo.performance.ramUsage || this.resourceEstimates[modelType].ram,
        };
      }
    }

    // Use estimates
    return {
      vram: this.resourceEstimates[modelType]?.vram || 2048,
      ram: this.resourceEstimates[modelType]?.ram || 4096,
    };
  }

  /**
   * Get available resources
   * @returns {Promise<Object>} Available resources
   */
  async getAvailableResources() {
    let totalVRAM = this.resourceLimits.maxVRAM;
    let totalRAM = this.resourceLimits.maxRAM;

    // Get actual hardware info if available
    if (this.hardwareUtils) {
      try {
        const hwInfo = await this.hardwareUtils.getHardwareInfo();
        if (hwInfo.gpu && hwInfo.gpu.vram) {
          totalVRAM = hwInfo.gpu.vram;
        }
        if (hwInfo.memory && hwInfo.memory.total) {
          totalRAM = hwInfo.memory.total;
        }
      } catch (error) {
        console.warn('Failed to get hardware info:', error);
      }
    }

    // Calculate used resources
    let usedVRAM = 0;
    let usedRAM = 0;

    for (const modelInfo of this.loadedModels.values()) {
      usedVRAM += modelInfo.vramUsage;
      usedRAM += modelInfo.ramUsage;
    }

    return {
      vram: totalVRAM - usedVRAM,
      ram: totalRAM - usedRAM,
      totalVRAM,
      totalRAM,
      usedVRAM,
      usedRAM,
    };
  }

  /**
   * Free up resources
   * @param {Object} requirements - Required resources
   * @returns {Promise<boolean>} True if enough resources freed
   */
  async freeResources(requirements) {
    // Sort models by last used time (oldest first)
    const models = Array.from(this.loadedModels.entries())
      .sort((a, b) => a[1].lastUsed - b[1].lastUsed);

    let freedVRAM = 0;
    let freedRAM = 0;

    for (const [modelId, modelInfo] of models) {
      if (freedVRAM >= requirements.vram && freedRAM >= requirements.ram) {
        break;
      }

      await this.releaseResources(modelId);
      freedVRAM += modelInfo.vramUsage;
      freedRAM += modelInfo.ramUsage;
    }

    return freedVRAM >= requirements.vram && freedRAM >= requirements.ram;
  }

  /**
   * Unload least recently used model
   */
  async unloadLeastRecentlyUsedModel() {
    if (this.loadedModels.size === 0) {
      return;
    }

    let oldestModelId = null;
    let oldestTime = Infinity;

    for (const [modelId, modelInfo] of this.loadedModels.entries()) {
      if (modelInfo.lastUsed < oldestTime) {
        oldestTime = modelInfo.lastUsed;
        oldestModelId = modelId;
      }
    }

    if (oldestModelId) {
      await this.releaseResources(oldestModelId);
    }
  }

  /**
   * Schedule execution
   * @param {string} executionId - Execution identifier
   * @param {string} modelType - Model type
   * @param {Object} options - Execution options
   * @returns {Promise<void>}
   */
  async scheduleExecution(executionId, modelType, options = {}) {
    const execution = {
      id: executionId,
      modelType,
      priority: options.priority || this.modelTypePriorities[modelType] || 1,
      queuedAt: Date.now(),
      estimatedDuration: options.estimatedDuration || 30000, // 30 seconds default
      stages: options.stages || [],
    };

    // Add to queue
    this.executionQueue.push(execution);
    
    // Sort by priority (higher first)
    this.executionQueue.sort((a, b) => b.priority - a.priority);

    this.emit('execution-queued', {
      executionId,
      modelType,
      queuePosition: this.executionQueue.findIndex(e => e.id === executionId),
      queueLength: this.executionQueue.length,
    });

    // Try to start execution
    await this.processQueue();
  }

  /**
   * Process execution queue
   */
  async processQueue() {
    // Check if we can start more executions
    while (
      this.executionQueue.length > 0 &&
      this.activeExecutions.size < this.maxConcurrentExecutions
    ) {
      const execution = this.executionQueue.shift();
      
      // Start execution
      this.activeExecutions.set(execution.id, {
        ...execution,
        startTime: Date.now(),
        progress: 0,
      });

      // Initialize progress tracker
      if (execution.stages.length > 0) {
        this.progressTrackers.set(execution.id, {
          stages: execution.stages,
          currentStage: 0,
          progress: 0,
        });
      }

      this.emit('execution-started', {
        executionId: execution.id,
        modelType: execution.modelType,
      });
    }
  }

  /**
   * Update execution progress
   * @param {string} executionId - Execution identifier
   * @param {number} progress - Progress percentage (0-100)
   * @param {Object} details - Additional details
   */
  updateProgress(executionId, progress, details = {}) {
    const execution = this.activeExecutions.get(executionId);
    if (!execution) {
      return;
    }

    execution.progress = progress;

    // Update stage progress if tracker exists
    const tracker = this.progressTrackers.get(executionId);
    if (tracker && details.stage !== undefined) {
      tracker.currentStage = details.stage;
      tracker.progress = progress;
    }

    this.emit('execution-progress', {
      executionId,
      progress,
      modelType: execution.modelType,
      elapsed: Date.now() - execution.startTime,
      ...details,
    });
  }

  /**
   * Complete execution
   * @param {string} executionId - Execution identifier
   */
  async completeExecution(executionId) {
    const execution = this.activeExecutions.get(executionId);
    if (!execution) {
      return;
    }

    const duration = Date.now() - execution.startTime;
    
    this.activeExecutions.delete(executionId);
    this.progressTrackers.delete(executionId);

    this.emit('execution-completed', {
      executionId,
      modelType: execution.modelType,
      duration,
    });

    // Process next in queue
    await this.processQueue();
  }

  /**
   * Fail execution
   * @param {string} executionId - Execution identifier
   * @param {Error} error - Error object
   */
  async failExecution(executionId, error) {
    const execution = this.activeExecutions.get(executionId);
    if (!execution) {
      return;
    }

    this.activeExecutions.delete(executionId);
    this.progressTrackers.delete(executionId);

    this.emit('execution-failed', {
      executionId,
      modelType: execution.modelType,
      error: error.message,
    });

    // Process next in queue
    await this.processQueue();
  }

  /**
   * Get execution status
   * @param {string} executionId - Execution identifier
   * @returns {Object|null} Execution status
   */
  getExecutionStatus(executionId) {
    // Check active executions
    if (this.activeExecutions.has(executionId)) {
      const execution = this.activeExecutions.get(executionId);
      const tracker = this.progressTrackers.get(executionId);
      
      return {
        status: 'running',
        progress: execution.progress,
        elapsed: Date.now() - execution.startTime,
        modelType: execution.modelType,
        stages: tracker ? tracker.stages : [],
        currentStage: tracker ? tracker.currentStage : 0,
      };
    }

    // Check queue
    const queueIndex = this.executionQueue.findIndex(e => e.id === executionId);
    if (queueIndex !== -1) {
      return {
        status: 'queued',
        queuePosition: queueIndex,
        queueLength: this.executionQueue.length,
        modelType: this.executionQueue[queueIndex].modelType,
      };
    }

    return null;
  }

  /**
   * Perform cleanup
   */
  async performCleanup() {
    const now = Date.now();
    const maxIdleTime = 5 * 60 * 1000; // 5 minutes

    // Unload models that haven't been used recently
    for (const [modelId, modelInfo] of this.loadedModels.entries()) {
      if (now - modelInfo.lastUsed > maxIdleTime) {
        await this.releaseResources(modelId);
      }
    }

    this.emit('cleanup-performed', {
      loadedModels: this.loadedModels.size,
      activeExecutions: this.activeExecutions.size,
      queuedExecutions: this.executionQueue.length,
    });
  }

  /**
   * Get resource statistics
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics() {
    const available = await this.getAvailableResources();
    
    return {
      loadedModels: this.loadedModels.size,
      activeExecutions: this.activeExecutions.size,
      queuedExecutions: this.executionQueue.length,
      resources: {
        vram: {
          total: available.totalVRAM,
          used: available.usedVRAM,
          available: available.vram,
          percentage: (available.usedVRAM / available.totalVRAM) * 100,
        },
        ram: {
          total: available.totalRAM,
          used: available.usedRAM,
          available: available.ram,
          percentage: (available.usedRAM / available.totalRAM) * 100,
        },
      },
      modelsByType: this.getModelsByType(),
    };
  }

  /**
   * Get loaded models by type
   * @returns {Object} Models grouped by type
   */
  getModelsByType() {
    const byType = {};
    
    for (const [modelId, modelInfo] of this.loadedModels.entries()) {
      if (!byType[modelInfo.type]) {
        byType[modelInfo.type] = [];
      }
      byType[modelInfo.type].push(modelId);
    }
    
    return byType;
  }

  /**
   * Destroy resource manager
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.loadedModels.clear();
    this.activeExecutions.clear();
    this.progressTrackers.clear();
    this.executionQueue = [];
    
    this.removeAllListeners();
  }
}

module.exports = CrossModalResourceManager;

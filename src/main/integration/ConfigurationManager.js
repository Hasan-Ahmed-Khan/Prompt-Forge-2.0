/**
 * Configuration Manager
 * Unified configuration management for backward compatibility
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class ConfigurationManager {
  constructor(options = {}) {
    const userDataPath = options.userDataPath || (app && app.getPath ? app.getPath('userData') : './test-data');
    this.configPath = options.configPath || path.join(userDataPath, 'config.json');
    this.legacyConfigPath = options.legacyConfigPath || path.join(userDataPath, 'settings.json');
    this.config = this.loadConfiguration();
  }

  /**
   * Load configuration with migration support
   */
  loadConfiguration() {
    // Try to load new config format
    if (fs.existsSync(this.configPath)) {
      try {
        const data = fs.readFileSync(this.configPath, 'utf8');
        return JSON.parse(data);
      } catch (error) {
        console.error('Error loading config:', error);
      }
    }

    // Try to load and migrate legacy config
    if (fs.existsSync(this.legacyConfigPath)) {
      try {
        const data = fs.readFileSync(this.legacyConfigPath, 'utf8');
        const legacyConfig = JSON.parse(data);
        const migratedConfig = this.migrateLegacyConfig(legacyConfig);
        this.saveConfiguration(migratedConfig);
        return migratedConfig;
      } catch (error) {
        console.error('Error migrating legacy config:', error);
      }
    }

    // Return default configuration
    return this.getDefaultConfiguration();
  }

  /**
   * Get default configuration
   */
  getDefaultConfiguration() {
    return {
      version: '2.0.0',
      
      // General settings
      general: {
        theme: 'dark',
        language: 'en',
        autoSave: true,
        checkUpdates: true,
      },

      // UI settings
      ui: {
        mode: 'simple', // 'simple' or 'advanced'
        showTutorials: true,
        showGrid: true,
        snapToGrid: false,
        gridSize: 20,
        showMinimap: true,
        compactMode: false,
      },

      // Workflow settings
      workflow: {
        autoSave: true,
        autoLayout: false,
        validateOnChange: true,
        maxConcurrentExecutions: 1,
        cacheResults: true,
        maxCacheSize: 1000, // MB
      },

      // Model settings
      models: {
        defaultCheckpoint: 'stable-diffusion-v1-5',
        autoDownload: false,
        scanOnStartup: true,
        modelPaths: {
          checkpoints: 'models/checkpoints',
          loras: 'models/loras',
          controlnet: 'models/controlnet',
          vae: 'models/vae',
        },
      },

      // Generation settings
      generation: {
        defaultSampler: 'euler_a',
        defaultSteps: 20,
        defaultCfg: 7.0,
        defaultWidth: 512,
        defaultHeight: 512,
        defaultBatchSize: 1,
        saveMetadata: true,
        outputFormat: 'png',
        outputQuality: 95,
      },

      // Resource settings
      resources: {
        maxVRAM: null, // null = auto-detect
        enableAutoUnload: true,
        monitoringInterval: 2000,
        cpuFallback: true,
        lowVRAMMode: false,
      },

      // Cloud GPU settings
      cloudGPU: {
        enabled: false,
        provider: 'runpod', // 'runpod' or 'vastai'
        apiKey: null,
        autoFallback: true,
        maxCostPerHour: 1.0,
      },

      // Advanced settings
      advanced: {
        debugMode: false,
        logLevel: 'info',
        enableTelemetry: false,
        experimentalFeatures: false,
      },

      // Session settings
      sessions: {
        autoRestore: true,
        maxHistory: 100,
        saveInterval: 30000, // 30 seconds
      },
    };
  }

  /**
   * Migrate legacy configuration
   */
  migrateLegacyConfig(legacyConfig) {
    const defaultConfig = this.getDefaultConfiguration();

    return {
      ...defaultConfig,
      version: '2.0.0',
      
      general: {
        ...defaultConfig.general,
        theme: legacyConfig.theme || defaultConfig.general.theme,
        autoSave: legacyConfig.autoSave ?? defaultConfig.general.autoSave,
      },

      ui: {
        ...defaultConfig.ui,
        mode: legacyConfig.mode || defaultConfig.ui.mode,
        showTutorials: legacyConfig.showTutorials ?? defaultConfig.ui.showTutorials,
      },

      generation: {
        ...defaultConfig.generation,
        defaultSampler: legacyConfig.defaultSampler || defaultConfig.generation.defaultSampler,
        defaultSteps: legacyConfig.defaultSteps || defaultConfig.generation.defaultSteps,
        defaultCfg: legacyConfig.defaultCfg || defaultConfig.generation.defaultCfg,
      },

      resources: {
        ...defaultConfig.resources,
        maxVRAM: legacyConfig.maxVRAM,
        enableAutoUnload: legacyConfig.enableAutoUnload ?? defaultConfig.resources.enableAutoUnload,
      },

      metadata: {
        migrated: true,
        migratedAt: Date.now(),
        originalVersion: legacyConfig.version || '1.0.0',
      },
    };
  }

  /**
   * Save configuration
   */
  saveConfiguration(config = this.config) {
    try {
      const dir = path.dirname(this.configPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2), 'utf8');
      this.config = config;
      return true;
    } catch (error) {
      console.error('Error saving config:', error);
      return false;
    }
  }

  /**
   * Get configuration value
   */
  get(key, defaultValue = null) {
    const keys = key.split('.');
    let value = this.config;
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return defaultValue;
      }
    }
    
    return value;
  }

  /**
   * Set configuration value
   */
  set(key, value) {
    const keys = key.split('.');
    let obj = this.config;
    
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in obj) || typeof obj[k] !== 'object') {
        obj[k] = {};
      }
      obj = obj[k];
    }
    
    obj[keys[keys.length - 1]] = value;
    this.saveConfiguration();
  }

  /**
   * Reset to defaults
   */
  reset() {
    this.config = this.getDefaultConfiguration();
    this.saveConfiguration();
  }

  /**
   * Export configuration
   */
  export(filePath) {
    try {
      fs.writeFileSync(filePath, JSON.stringify(this.config, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error exporting config:', error);
      return false;
    }
  }

  /**
   * Import configuration
   */
  import(filePath) {
    try {
      const data = fs.readFileSync(filePath, 'utf8');
      const importedConfig = JSON.parse(data);
      
      // Validate and merge with defaults
      const defaultConfig = this.getDefaultConfiguration();
      this.config = this.mergeDeep(defaultConfig, importedConfig);
      this.saveConfiguration();
      return true;
    } catch (error) {
      console.error('Error importing config:', error);
      return false;
    }
  }

  /**
   * Deep merge objects
   */
  mergeDeep(target, source) {
    const output = { ...target };
    
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target)) {
            output[key] = source[key];
          } else {
            output[key] = this.mergeDeep(target[key], source[key]);
          }
        } else {
          output[key] = source[key];
        }
      });
    }
    
    return output;
  }

  /**
   * Check if value is object
   */
  isObject(item) {
    return item && typeof item === 'object' && !Array.isArray(item);
  }

  /**
   * Get all configuration
   */
  getAll() {
    return { ...this.config };
  }
}

module.exports = ConfigurationManager;

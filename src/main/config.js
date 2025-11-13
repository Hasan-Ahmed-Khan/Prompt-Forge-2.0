const path = require('path');
const os = require('os');

/**
 * Application configuration
 */
module.exports = {
  // Server ports
  ports: {
    api: process.env.API_PORT || 3000,
    websocket: process.env.WS_PORT || 3001
  },

  // Paths
  paths: {
    models: process.env.MODELS_PATH || path.join(os.homedir(), 'PromptForge', 'models'),
    workflows: process.env.WORKFLOWS_PATH || path.join(os.homedir(), 'PromptForge', 'workflows'),
    output: process.env.OUTPUT_PATH || path.join(os.homedir(), 'PromptForge', 'output'),
    cache: process.env.CACHE_PATH || path.join(os.homedir(), 'PromptForge', 'cache'),
    logs: process.env.LOGS_PATH || path.join(os.homedir(), 'PromptForge', 'logs')
  },

  // Python configuration
  python: {
    executable: process.env.PYTHON_PATH || 'python',
    timeout: 300000, // 5 minutes
    maxMemory: 8192 // MB
  },

  // Model defaults
  models: {
    defaultCheckpoint: 'sdxl_base.safetensors',
    defaultSampler: 'dpm++_2m',
    defaultScheduler: 'karras',
    defaultSteps: 30,
    defaultCfg: 7.0
  },

  // Resource limits
  resources: {
    maxConcurrentGenerations: 1,
    maxQueueSize: 10,
    vramThreshold: 0.9 // 90% VRAM usage threshold
  }
};

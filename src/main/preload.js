const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script for secure IPC communication
 * Exposes limited API to renderer process
 */

// Expose generic electron API with invoke method
contextBridge.exposeInMainWorld('electron', {
  // Generic invoke method for all IPC calls
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  
  // Event listeners
  on: (channel, callback) => {
    ipcRenderer.on(channel, (event, ...args) => callback(...args));
  },
  
  removeListener: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
  
  // Expose ipcRenderer for services that need it (like updateService)
  ipcRenderer: {
    invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
    on: (channel, callback) => {
      ipcRenderer.on(channel, (event, ...args) => callback(event, ...args));
    },
    removeAllListeners: (channel) => {
      ipcRenderer.removeAllListeners(channel);
    }
  }
});

// Keep backward compatibility with electronAPI
contextBridge.exposeInMainWorld('electronAPI', {
  // Workflow execution
  executeWorkflow: (workflow, options) => 
    ipcRenderer.invoke('execute-workflow', workflow, options),
  
  // Model management
  scanModels: () => 
    ipcRenderer.invoke('scan-models'),
  
  loadModel: (modelPath, backend) => 
    ipcRenderer.invoke('load-model', modelPath, backend),
  
  unloadModel: (modelId) => 
    ipcRenderer.invoke('unload-model', modelId),
  
  // System information
  getSystemInfo: () => 
    ipcRenderer.invoke('get-system-info'),
  
  // Preset management
  getPresets: () =>
    ipcRenderer.invoke('get-presets'),
  
  getPreset: (name) =>
    ipcRenderer.invoke('get-preset', name),
  
  savePreset: (name, preset) =>
    ipcRenderer.invoke('save-preset', name, preset),
  
  deletePreset: (name) =>
    ipcRenderer.invoke('delete-preset', name),
  
  // Event listeners
  onProgress: (callback) => {
    ipcRenderer.on('progress', (event, data) => callback(data));
  },
  
  onError: (callback) => {
    ipcRenderer.on('error', (event, error) => callback(error));
  },
  
  // Remove listeners
  removeProgressListener: () => {
    ipcRenderer.removeAllListeners('progress');
  },
  
  removeErrorListener: () => {
    ipcRenderer.removeAllListeners('error');
  }
});

/**
 * Integration Example: How to use Prompt-to-Workflow in the main application
 * 
 * This file demonstrates how to integrate the prompt-to-workflow system
 * with the Electron main process and expose it to the renderer.
 */

const { ipcMain } = require('electron');
const PromptToWorkflowService = require('./PromptToWorkflowService');
const ModelRegistry = require('../modelRegistry');
const HardwareUtils = require('../hardwareUtils');

class PromptToWorkflowIntegration {
  constructor() {
    this.service = null;
    this.modelRegistry = null;
    this.hardwareInfo = null;
  }

  /**
   * Initialize the integration
   * Call this during app startup
   */
  async initialize() {
    try {
      console.log('Initializing Prompt-to-Workflow integration...');

      // Initialize model registry
      this.modelRegistry = new ModelRegistry();
      await this.modelRegistry.initialize();
      await this.modelRegistry.scanModels();

      // Get hardware info
      this.hardwareInfo = await HardwareUtils.getHardwareInfo();

      // Initialize prompt-to-workflow service
      this.service = new PromptToWorkflowService(this.modelRegistry, {
        llm: {
          ollamaUrl: 'http://localhost:11434',
          defaultModel: 'llama3.2:3b',
          fallbackToRules: true
        }
      });
      await this.service.initialize();

      // Register IPC handlers
      this.registerIPCHandlers();

      console.log('Prompt-to-Workflow integration initialized successfully');
      console.log('LLM available:', this.service.isLLMAvailable());
    } catch (error) {
      console.error('Failed to initialize Prompt-to-Workflow integration:', error);
      throw error;
    }
  }

  /**
   * Register IPC handlers for renderer communication
   */
  registerIPCHandlers() {
    // Main handler: Convert prompt to workflow
    ipcMain.handle('prompt-to-workflow', async (event, prompt, options = {}) => {
      try {
        // Add hardware info if not provided
        if (!options.hardwareInfo) {
          options.hardwareInfo = this.hardwareInfo;
        }

        const result = await this.service.promptToWorkflow(prompt, options);
        return { success: true, data: result };
      } catch (error) {
        console.error('Prompt-to-workflow error:', error);
        return { success: false, error: error.message };
      }
    });

    // Get parameter suggestions without generating workflow
    ipcMain.handle('get-parameter-suggestions', async (event, prompt, options = {}) => {
      try {
        const suggestions = await this.service.getParameterSuggestions(prompt, options);
        return { success: true, data: suggestions };
      } catch (error) {
        console.error('Parameter suggestions error:', error);
        return { success: false, error: error.message };
      }
    });

    // Classify prompt
    ipcMain.handle('classify-prompt', async (event, prompt) => {
      try {
        const classification = await this.service.classifyPrompt(prompt);
        return { success: true, data: classification };
      } catch (error) {
        console.error('Prompt classification error:', error);
        return { success: false, error: error.message };
      }
    });

    // Enhance prompt
    ipcMain.handle('enhance-prompt', async (event, prompt, style = null) => {
      try {
        const enhanced = await this.service.enhancePrompt(prompt, style);
        return { success: true, data: enhanced };
      } catch (error) {
        console.error('Prompt enhancement error:', error);
        return { success: false, error: error.message };
      }
    });

    // Get available presets
    ipcMain.handle('get-presets', async () => {
      try {
        const presets = this.service.getAvailablePresets();
        return { success: true, data: presets };
      } catch (error) {
        console.error('Get presets error:', error);
        return { success: false, error: error.message };
      }
    });

    // Get specific preset
    ipcMain.handle('get-preset', async (event, name) => {
      try {
        const preset = this.service.getPreset(name);
        return { success: true, data: preset };
      } catch (error) {
        console.error('Get preset error:', error);
        return { success: false, error: error.message };
      }
    });

    // Save custom preset
    ipcMain.handle('save-preset', async (event, name, preset) => {
      try {
        await this.service.savePreset(name, preset);
        return { success: true };
      } catch (error) {
        console.error('Save preset error:', error);
        return { success: false, error: error.message };
      }
    });

    // Delete preset
    ipcMain.handle('delete-preset', async (event, name) => {
      try {
        await this.service.deletePreset(name);
        return { success: true };
      } catch (error) {
        console.error('Delete preset error:', error);
        return { success: false, error: error.message };
      }
    });

    // Check LLM availability
    ipcMain.handle('check-llm-availability', async () => {
      try {
        const available = this.service.isLLMAvailable();
        const models = available ? await this.service.getAvailableLLMModels() : [];
        return { success: true, data: { available, models } };
      } catch (error) {
        console.error('Check LLM availability error:', error);
        return { success: false, error: error.message };
      }
    });

    // Set LLM model
    ipcMain.handle('set-llm-model', async (event, modelName) => {
      try {
        this.service.setLLMModel(modelName);
        return { success: true };
      } catch (error) {
        console.error('Set LLM model error:', error);
        return { success: false, error: error.message };
      }
    });

    console.log('IPC handlers registered for Prompt-to-Workflow');
  }

  /**
   * Cleanup on app shutdown
   */
  async cleanup() {
    // Remove IPC handlers
    ipcMain.removeHandler('prompt-to-workflow');
    ipcMain.removeHandler('get-parameter-suggestions');
    ipcMain.removeHandler('classify-prompt');
    ipcMain.removeHandler('enhance-prompt');
    ipcMain.removeHandler('get-presets');
    ipcMain.removeHandler('get-preset');
    ipcMain.removeHandler('save-preset');
    ipcMain.removeHandler('delete-preset');
    ipcMain.removeHandler('check-llm-availability');
    ipcMain.removeHandler('set-llm-model');

    console.log('Prompt-to-Workflow integration cleaned up');
  }
}

// Export singleton instance
const integration = new PromptToWorkflowIntegration();

module.exports = integration;

/**
 * USAGE IN MAIN.JS:
 * 
 * const promptToWorkflowIntegration = require('./promptToWorkflow/integration-example');
 * 
 * app.whenReady().then(async () => {
 *   await promptToWorkflowIntegration.initialize();
 *   // ... rest of app initialization
 * });
 * 
 * app.on('before-quit', async () => {
 *   await promptToWorkflowIntegration.cleanup();
 * });
 */

/**
 * USAGE IN RENDERER (React Component):
 * 
 * import { useState } from 'react';
 * 
 * function SimpleGenerationMode() {
 *   const [prompt, setPrompt] = useState('');
 *   const [quality, setQuality] = useState('standard');
 *   const [loading, setLoading] = useState(false);
 *   const [result, setResult] = useState(null);
 * 
 *   const handleGenerate = async () => {
 *     setLoading(true);
 *     try {
 *       const response = await window.electron.invoke('prompt-to-workflow', prompt, {
 *         quality,
 *         aspectRatio: '1:1',
 *         batchSize: 1,
 *         enhancePrompt: true
 *       });
 * 
 *       if (response.success) {
 *         setResult(response.data);
 *         // Now execute the workflow
 *         await executeWorkflow(response.data.workflow);
 *       } else {
 *         console.error('Error:', response.error);
 *       }
 *     } catch (error) {
 *       console.error('Generation failed:', error);
 *     } finally {
 *       setLoading(false);
 *     }
 *   };
 * 
 *   return (
 *     <div>
 *       <textarea
 *         value={prompt}
 *         onChange={(e) => setPrompt(e.target.value)}
 *         placeholder="Describe what you want to generate..."
 *       />
 *       <select value={quality} onChange={(e) => setQuality(e.target.value)}>
 *         <option value="draft">Draft (Fast)</option>
 *         <option value="standard">Standard</option>
 *         <option value="high">High Quality</option>
 *         <option value="ultra">Ultra Quality</option>
 *       </select>
 *       <button onClick={handleGenerate} disabled={loading}>
 *         {loading ? 'Generating...' : 'Generate'}
 *       </button>
 *       {result && (
 *         <div>
 *           <p>Style: {result.metadata.classification.style}</p>
 *           <p>Model: {result.metadata.model}</p>
 *           <p>Resolution: {result.metadata.parameters.width}x{result.metadata.parameters.height}</p>
 *           <p>Estimated Time: {result.metadata.estimatedTime}s</p>
 *         </div>
 *       )}
 *     </div>
 *   );
 * }
 */

/**
 * USAGE IN RENDERER (Preset Management):
 * 
 * function PresetManager() {
 *   const [presets, setPresets] = useState([]);
 * 
 *   useEffect(() => {
 *     loadPresets();
 *   }, []);
 * 
 *   const loadPresets = async () => {
 *     const response = await window.electron.invoke('get-presets');
 *     if (response.success) {
 *       setPresets(response.data);
 *     }
 *   };
 * 
 *   const handleDeletePreset = async (name) => {
 *     const response = await window.electron.invoke('delete-preset', name);
 *     if (response.success) {
 *       loadPresets();
 *     }
 *   };
 * 
 *   return (
 *     <div>
 *       <h2>Available Presets</h2>
 *       {presets.map(preset => (
 *         <div key={preset.name}>
 *           <h3>{preset.name}</h3>
 *           <p>{preset.description}</p>
 *           <button onClick={() => handleDeletePreset(preset.name)}>Delete</button>
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 */

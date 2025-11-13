/**
 * Ollama IPC Handlers
 * Handles Ollama model detection and management
 */

const { ipcMain } = require('electron');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

class OllamaHandlers {
  constructor() {
    this.ollamaPath = 'ollama'; // Assumes ollama is in PATH
  }

  /**
   * Check if Ollama is installed
   */
  async isOllamaInstalled() {
    try {
      const { stdout } = await execAsync('ollama --version');
      const result = { installed: true, version: stdout.trim() };
      console.log('[OllamaHandlers] isOllamaInstalled result:', result);
      return result;
    } catch (error) {
      console.error('[OllamaHandlers] isOllamaInstalled error:', error.message);
      return { installed: false, error: error.message };
    }
  }

  /**
   * Get list of installed Ollama models
   */
  async getOllamaModels() {
    try {
      const { stdout } = await execAsync('ollama list');
      const lines = stdout.trim().split('\n');
      
      // Skip header line
      const modelLines = lines.slice(1);
      
      const models = modelLines.map(line => {
        // Parse the ollama list output
        // Format: NAME         ID              SIZE      MODIFIED
        const parts = line.trim().split(/\s+/);
        
        if (parts.length >= 4) {
          return {
            id: `ollama-${parts[0]}`,
            name: parts[0],
            modelId: parts[1],
            size: parts[2],
            sizeBytes: this.parseSizeToBytes(parts[2]),
            modified: parts.slice(3).join(' '),
            type: 'llm',
            source: 'ollama',
            format: 'ollama',
            available: true,
            installed: true,
            backend: 'ollama',
            capabilities: ['text-generation', 'chat', 'completion'],
            metadata: {
              provider: 'Ollama',
              family: this.detectModelFamily(parts[0]),
              parameters: this.estimateParameters(parts[0]),
            }
          };
        }
        return null;
      }).filter(Boolean);

      return models;
    } catch (error) {
      console.error('Failed to get Ollama models:', error);
      return [];
    }
  }

  /**
   * Parse size string to bytes
   */
  parseSizeToBytes(sizeStr) {
    const units = {
      'B': 1,
      'KB': 1024,
      'MB': 1024 * 1024,
      'GB': 1024 * 1024 * 1024,
      'TB': 1024 * 1024 * 1024 * 1024
    };

    const match = sizeStr.match(/^([\d.]+)\s*([A-Z]+)$/i);
    if (match) {
      const value = parseFloat(match[1]);
      const unit = match[2].toUpperCase();
      return value * (units[unit] || 1);
    }
    return 0;
  }

  /**
   * Detect model family from name
   */
  detectModelFamily(modelName) {
    const name = modelName.toLowerCase();
    
    if (name.includes('llama')) return 'Llama';
    if (name.includes('mistral')) return 'Mistral';
    if (name.includes('gemma')) return 'Gemma';
    if (name.includes('phi')) return 'Phi';
    if (name.includes('qwen')) return 'Qwen';
    if (name.includes('codellama')) return 'Code Llama';
    if (name.includes('vicuna')) return 'Vicuna';
    if (name.includes('orca')) return 'Orca';
    
    return 'Unknown';
  }

  /**
   * Estimate parameters from model name
   */
  estimateParameters(modelName) {
    const match = modelName.match(/(\d+)b/i);
    if (match) {
      return `${match[1]}B`;
    }
    return 'Unknown';
  }

  /**
   * Get available cloud models from Ollama library
   */
  async getOllamaCloudModels() {
    try {
      // Ollama library API endpoint
      const response = await fetch('https://ollama.com/api/models');
      const data = await response.json();
      
      // Transform to our format
      const cloudModels = data.models?.map(model => ({
        id: model.name,
        name: model.name,
        description: model.description || '',
        size: model.size || 'Unknown',
        pulls: model.pulls || 0,
        tags: model.tags || [],
        family: this.detectModelFamily(model.name),
        parameters: this.estimateParameters(model.name),
        source: 'ollama-cloud',
        installed: false,
        available: true
      })) || [];

      return cloudModels;
    } catch (error) {
      console.error('Failed to get Ollama cloud models:', error);
      // Return popular models as fallback
      return this.getPopularModels();
    }
  }

  /**
   * Get popular Ollama models as fallback
   */
  getPopularModels() {
    return [
      { id: 'llama3.2', name: 'llama3.2', description: 'Meta Llama 3.2', family: 'Llama', parameters: '3B', source: 'ollama-cloud', installed: false },
      { id: 'llama3.1', name: 'llama3.1', description: 'Meta Llama 3.1', family: 'Llama', parameters: '8B', source: 'ollama-cloud', installed: false },
      { id: 'mistral', name: 'mistral', description: 'Mistral 7B', family: 'Mistral', parameters: '7B', source: 'ollama-cloud', installed: false },
      { id: 'phi3', name: 'phi3', description: 'Microsoft Phi-3', family: 'Phi', parameters: '3.8B', source: 'ollama-cloud', installed: false },
      { id: 'gemma2', name: 'gemma2', description: 'Google Gemma 2', family: 'Gemma', parameters: '9B', source: 'ollama-cloud', installed: false },
      { id: 'qwen2.5', name: 'qwen2.5', description: 'Qwen 2.5', family: 'Qwen', parameters: '7B', source: 'ollama-cloud', installed: false },
      { id: 'codellama', name: 'codellama', description: 'Code Llama', family: 'Code Llama', parameters: '7B', source: 'ollama-cloud', installed: false },
      { id: 'deepseek-coder-v2', name: 'deepseek-coder-v2', description: 'DeepSeek Coder V2', family: 'DeepSeek', parameters: '16B', source: 'ollama-cloud', installed: false },
      { id: 'llama3.2-vision', name: 'llama3.2-vision', description: 'Llama 3.2 Vision', family: 'Llama', parameters: '11B', source: 'ollama-cloud', installed: false },
      { id: 'nomic-embed-text', name: 'nomic-embed-text', description: 'Nomic Embed Text', family: 'Nomic', parameters: '137M', source: 'ollama-cloud', installed: false }
    ];
  }

  /**
   * Pull/download an Ollama model
   */
  async pullOllamaModel(modelName) {
    try {
      return new Promise((resolve, reject) => {
        const process = exec(`ollama pull ${modelName}`);
        
        let output = '';
        
        process.stdout.on('data', (data) => {
          output += data;
          console.log('Ollama pull:', data.toString());
        });
        
        process.stderr.on('data', (data) => {
          console.error('Ollama pull error:', data.toString());
        });
        
        process.on('close', (code) => {
          if (code === 0) {
            resolve({ success: true, output });
          } else {
            reject(new Error(`Ollama pull failed with code ${code}`));
          }
        });
      });
    } catch (error) {
      throw new Error(`Failed to pull model: ${error.message}`);
    }
  }

  /**
   * Remove an Ollama model
   */
  async removeOllamaModel(modelName) {
    try {
      await execAsync(`ollama rm ${modelName}`);
      return { success: true };
    } catch (error) {
      throw new Error(`Failed to remove model: ${error.message}`);
    }
  }

  /**
   * Run inference with Ollama model
   */
  async runOllamaInference(modelName, prompt, options = {}) {
    try {
      const command = `ollama run ${modelName} "${prompt.replace(/"/g, '\\"')}"`;
      const { stdout } = await execAsync(command);
      return { success: true, output: stdout.trim() };
    } catch (error) {
      throw new Error(`Failed to run inference: ${error.message}`);
    }
  }

  /**
   * Register IPC handlers
   */
  registerHandlers() {
    // Check if Ollama is installed
    ipcMain.handle('is-ollama-installed', async () => {
      return await this.isOllamaInstalled();
    });

    // Get Ollama models
    ipcMain.handle('get-ollama-models', async () => {
      return await this.getOllamaModels();
    });

    // Get Ollama cloud models
    ipcMain.handle('get-ollama-cloud-models', async () => {
      return await this.getOllamaCloudModels();
    });

    // New: Ollama CLI sign-in (opens browser for auth)
    ipcMain.handle('ollama-signin', async () => {
      try {
        return await new Promise((resolve, reject) => {
          const child = exec(`${this.ollamaPath} signin`);

          child.stdout?.on('data', (data) => {
            console.log('[Ollama Signin]', data.toString());
          });

          child.stderr?.on('data', (data) => {
            console.error('[Ollama Signin Error]', data.toString());
          });

          child.on('close', (code) => {
            if (code === 0) {
              resolve({ success: true });
            } else {
              reject(new Error(`ollama signin exited with code ${code}`));
            }
          });

          child.on('error', (err) => {
            reject(err);
          });
        });
      } catch (error) {
        console.error('Failed to run ollama signin:', error);
        throw error;
      }
    });

    // Pull Ollama model
    ipcMain.handle('install-ollama-model', async (event, modelName) => {
      return await this.pullOllamaModel(modelName);
    });

    // Remove Ollama model
    ipcMain.handle('uninstall-ollama-model', async (event, modelName) => {
      return await this.removeOllamaModel(modelName);
    });

    // Run inference
    ipcMain.handle('ollama-inference', async (event, modelName, prompt, options) => {
      return await this.runOllamaInference(modelName, prompt, options);
    });

    console.log('Ollama IPC handlers registered');
  }
}

module.exports = OllamaHandlers;

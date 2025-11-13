const os = require('os');
const { execSync } = require('child_process');

/**
 * Hardware Utilities - Detects and monitors system hardware
 * Provides GPU, CPU, and memory information for resource management
 */
class HardwareUtils {
  constructor() {
    this.cachedInfo = null;
    this.cacheTimeout = 5000; // 5 seconds
    this.lastCacheTime = 0;
  }

  /**
   * Get comprehensive hardware information
   */
  async getHardwareInfo() {
    const now = Date.now();
    
    // Return cached info if still valid
    if (this.cachedInfo && (now - this.lastCacheTime) < this.cacheTimeout) {
      return this.cachedInfo;
    }

    const info = {
      gpu: await this.getGPUInfo(),
      cpu: this.getCPUInfo(),
      memory: this.getMemoryInfo(),
      platform: this.getPlatformInfo()
    };

    this.cachedInfo = info;
    this.lastCacheTime = now;

    return info;
  }

  /**
   * Get GPU information
   */
  async getGPUInfo() {
    const platform = os.platform();
    
    try {
      if (platform === 'win32') {
        return await this.getGPUInfoWindows();
      } else if (platform === 'linux') {
        return await this.getGPUInfoLinux();
      } else if (platform === 'darwin') {
        return await this.getGPUInfoMacOS();
      }
    } catch (error) {
      console.warn('Failed to detect GPU:', error.message);
    }

    return {
      detected: false,
      name: 'Unknown',
      vram: 0,
      vramUsed: 0,
      vramFree: 0,
      utilization: 0,
      temperature: 0,
      driver: 'Unknown',
      cuda: false,
      rocm: false,
      metal: false
    };
  }

  /**
   * Get GPU info on Windows
   */
  async getGPUInfoWindows() {
    try {
      // Try NVIDIA first
      const nvidiaInfo = this.getNVIDIAInfo();
      if (nvidiaInfo.detected) {
        return nvidiaInfo;
      }

      // Try AMD
      const amdInfo = this.getAMDInfo();
      if (amdInfo.detected) {
        return amdInfo;
      }

      // Fallback to WMIC
      const wmicOutput = execSync('wmic path win32_VideoController get name', { encoding: 'utf8' });
      const lines = wmicOutput.split('\n').filter(line => line.trim() && !line.includes('Name'));
      
      if (lines.length > 0) {
        return {
          detected: true,
          name: lines[0].trim(),
          vram: 0,
          vramUsed: 0,
          vramFree: 0,
          utilization: 0,
          temperature: 0,
          driver: 'Unknown',
          cuda: false,
          rocm: false,
          metal: false
        };
      }
    } catch (error) {
      console.warn('Windows GPU detection failed:', error.message);
    }

    return { detected: false };
  }

  /**
   * Get NVIDIA GPU info using nvidia-smi
   */
  getNVIDIAInfo() {
    try {
      const output = execSync(
        'nvidia-smi --query-gpu=name,memory.total,memory.used,memory.free,utilization.gpu,temperature.gpu,driver_version --format=csv,noheader,nounits',
        { encoding: 'utf8', timeout: 5000 }
      );

      const [name, vramTotal, vramUsed, vramFree, utilization, temperature, driver] = 
        output.trim().split(',').map(s => s.trim());

      return {
        detected: true,
        name,
        vram: parseInt(vramTotal) || 0,
        vramUsed: parseInt(vramUsed) || 0,
        vramFree: parseInt(vramFree) || 0,
        utilization: parseInt(utilization) || 0,
        temperature: parseInt(temperature) || 0,
        driver,
        cuda: true,
        rocm: false,
        metal: false
      };
    } catch (error) {
      return { detected: false };
    }
  }

  /**
   * Get AMD GPU info using rocm-smi
   */
  getAMDInfo() {
    try {
      const output = execSync('rocm-smi --showproductname', { encoding: 'utf8', timeout: 5000 });
      
      // Parse AMD GPU name
      const nameMatch = output.match(/GPU\[0\].*?:\s*(.+)/);
      const name = nameMatch ? nameMatch[1].trim() : 'AMD GPU';

      return {
        detected: true,
        name,
        vram: 0, // ROCm-SMI requires more complex parsing
        vramUsed: 0,
        vramFree: 0,
        utilization: 0,
        temperature: 0,
        driver: 'ROCm',
        cuda: false,
        rocm: true,
        metal: false
      };
    } catch (error) {
      return { detected: false };
    }
  }

  /**
   * Get GPU info on Linux
   */
  async getGPUInfoLinux() {
    // Try NVIDIA first
    const nvidiaInfo = this.getNVIDIAInfo();
    if (nvidiaInfo.detected) {
      return nvidiaInfo;
    }

    // Try AMD
    const amdInfo = this.getAMDInfo();
    if (amdInfo.detected) {
      return amdInfo;
    }

    // Fallback to lspci
    try {
      const output = execSync('lspci | grep -i vga', { encoding: 'utf8' });
      const lines = output.split('\n').filter(line => line.trim());
      
      if (lines.length > 0) {
        const match = lines[0].match(/VGA.*?:\s*(.+)/);
        const name = match ? match[1].trim() : 'Unknown GPU';
        
        return {
          detected: true,
          name,
          vram: 0,
          vramUsed: 0,
          vramFree: 0,
          utilization: 0,
          temperature: 0,
          driver: 'Unknown',
          cuda: false,
          rocm: false,
          metal: false
        };
      }
    } catch (error) {
      console.warn('Linux GPU detection failed:', error.message);
    }

    return { detected: false };
  }

  /**
   * Get GPU info on macOS
   */
  async getGPUInfoMacOS() {
    try {
      const output = execSync('system_profiler SPDisplaysDataType', { encoding: 'utf8' });
      
      // Parse GPU name
      const nameMatch = output.match(/Chipset Model:\s*(.+)/);
      const name = nameMatch ? nameMatch[1].trim() : 'Unknown GPU';
      
      // Parse VRAM
      const vramMatch = output.match(/VRAM.*?:\s*(\d+)\s*MB/);
      const vram = vramMatch ? parseInt(vramMatch[1]) : 0;

      return {
        detected: true,
        name,
        vram,
        vramUsed: 0,
        vramFree: vram,
        utilization: 0,
        temperature: 0,
        driver: 'Metal',
        cuda: false,
        rocm: false,
        metal: true
      };
    } catch (error) {
      console.warn('macOS GPU detection failed:', error.message);
    }

    return { detected: false };
  }

  /**
   * Get CPU information
   */
  getCPUInfo() {
    const cpus = os.cpus();
    
    return {
      model: cpus[0]?.model || 'Unknown',
      cores: cpus.length,
      speed: cpus[0]?.speed || 0,
      architecture: os.arch(),
      utilization: this.getCPUUtilization()
    };
  }

  /**
   * Calculate CPU utilization
   */
  getCPUUtilization() {
    const cpus = os.cpus();
    let totalIdle = 0;
    let totalTick = 0;

    cpus.forEach(cpu => {
      for (const type in cpu.times) {
        totalTick += cpu.times[type];
      }
      totalIdle += cpu.times.idle;
    });

    const idle = totalIdle / cpus.length;
    const total = totalTick / cpus.length;
    const usage = 100 - ~~(100 * idle / total);

    return usage;
  }

  /**
   * Get memory information
   */
  getMemoryInfo() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;

    return {
      total: Math.round(totalMem / (1024 ** 3) * 100) / 100, // GB
      used: Math.round(usedMem / (1024 ** 3) * 100) / 100,
      free: Math.round(freeMem / (1024 ** 3) * 100) / 100,
      utilization: Math.round((usedMem / totalMem) * 100)
    };
  }

  /**
   * Get platform information
   */
  getPlatformInfo() {
    return {
      os: os.platform(),
      release: os.release(),
      type: os.type(),
      arch: os.arch(),
      hostname: os.hostname(),
      uptime: os.uptime()
    };
  }

  /**
   * Check if system can run model
   */
  async canRunModel(modelInfo) {
    const hardware = await this.getHardwareInfo();
    const requiredVRAM = modelInfo.performance?.vramUsage || 0;
    const availableVRAM = hardware.gpu.vramFree || 0;

    return {
      canRun: availableVRAM >= requiredVRAM,
      requiredVRAM,
      availableVRAM,
      recommendation: this.getRecommendation(requiredVRAM, availableVRAM, hardware)
    };
  }

  /**
   * Get recommendation for running model
   */
  getRecommendation(required, available, hardware) {
    if (available >= required) {
      return 'GPU - Optimal performance';
    }

    const totalRAM = hardware.memory.free;
    
    if (totalRAM >= required) {
      return 'CPU - Slower but possible';
    }

    return 'Cloud GPU - Insufficient local resources';
  }

  /**
   * Monitor resource usage
   */
  async startMonitoring(callback, interval = 1000) {
    const monitor = setInterval(async () => {
      const info = await this.getHardwareInfo();
      callback(info);
    }, interval);

    return monitor;
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(monitor) {
    if (monitor) {
      clearInterval(monitor);
    }
  }

  /**
   * Get installed Ollama models
   */
  async getOllamaModels() {
    try {
      const output = execSync('ollama list', { encoding: 'utf8', timeout: 5000 });
      const lines = output.trim().split('\n').slice(1); // Skip header line
      
      const models = lines
        .filter(line => line.trim())
        .map(line => {
          const parts = line.trim().split(/\s+/);
          const name = parts[0];
          const size = parts.length > 1 ? parts[parts.length - 2] : 'Unknown';
          return { name, size };
        });
      
      return models;
    } catch (error) {
      // Ollama not installed or no models
      return [];
    }
  }

  /**
   * Check if Ollama is installed
   */
  async isOllamaInstalled() {
    try {
      execSync('ollama --version', { encoding: 'utf8', timeout: 5000 });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Download model from Hugging Face and optionally load into Ollama
   */
  async downloadHuggingFaceModel(modelId, downloadPath, useOllama = true) {
    const fs = require('fs');
    const path = require('path');
    const util = require('util');
    const exec = util.promisify(require('child_process').exec);

    try {
      // Validate inputs
      if (!modelId || typeof modelId !== 'string') {
        throw new Error('Invalid modelId provided');
      }
      
      if (!downloadPath || typeof downloadPath !== 'string') {
        throw new Error('Invalid downloadPath provided');
      }
      
      // Create download directory if it doesn't exist
      if (!fs.existsSync(downloadPath)) {
        fs.mkdirSync(downloadPath, { recursive: true });
      }

      // Extract model name from modelId (e.g., "stabilityai/stable-diffusion-3" -> "stable-diffusion-3")
      const modelName = modelId.split('/').pop();
      const modelDir = path.join(downloadPath, modelName);

      // Download using huggingface-cli
      console.log(`Downloading ${modelId} to ${modelDir}...`);
      await exec(`huggingface-cli download ${modelId} --local-dir "${modelDir}"`);

      // If useOllama is true and Ollama is installed, create a Modelfile and load the model
      if (useOllama) {
        const ollamaInstalled = await this.isOllamaInstalled();
        
        if (!ollamaInstalled) {
          return {
            success: true,
            message: `Model downloaded to ${modelDir}`,
            warning: 'Ollama is not installed, so the model was not loaded into Ollama.'
          };
        }

        // Create Modelfile
        const ollamaModelName = modelName.toLowerCase().replace(/\s+/g, '-');
        const modelfilePath = path.join(modelDir, 'Modelfile');
        
        const modelfileContent = `FROM ${modelDir}
PARAMETER temperature 0.7
PARAMETER top_p 0.95
PARAMETER top_k 40
PARAMETER num_ctx 2048`;

        fs.writeFileSync(modelfilePath, modelfileContent.trim());

        // Create Ollama model
        console.log(`Creating Ollama model "${ollamaModelName}"...`);
        await exec(`ollama create ${ollamaModelName} -f "${modelfilePath}"`);

        return {
          success: true,
          message: `Model downloaded to ${modelDir} and loaded into Ollama as "${ollamaModelName}"`
        };
      }

      return {
        success: true,
        message: `Model downloaded to ${modelDir}`
      };
    } catch (error) {
      console.error('Failed to download HuggingFace model:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = HardwareUtils;

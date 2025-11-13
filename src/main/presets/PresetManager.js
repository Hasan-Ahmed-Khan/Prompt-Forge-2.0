const fs = require('fs').promises;
const path = require('path');
const yaml = require('js-yaml');
const config = require('../config');

/**
 * Preset Manager - Manages YAML-based preset configurations
 * Handles preset matching, loading, and workflow conversion
 */
class PresetManager {
  constructor() {
    this.presetsPath = path.join(config.paths.workflows, 'presets');
    this.presets = new Map();
    this.initialized = false;
  }

  /**
   * Initialize the preset manager
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Ensure presets directory exists
      await fs.mkdir(this.presetsPath, { recursive: true });

      // Create default presets if they don't exist
      await this.createDefaultPresets();

      // Load all presets
      await this.loadPresets();

      this.initialized = true;
      console.log(`Preset manager initialized with ${this.presets.size} presets`);
    } catch (error) {
      console.error('Failed to initialize preset manager:', error);
      throw error;
    }
  }

  /**
   * Create default preset files
   */
  async createDefaultPresets() {
    const defaultPresets = [
      {
        name: 'anime',
        config: {
          name: 'Anime Style',
          description: 'High-quality anime and manga style images',
          triggers: ['anime', 'manga', 'kawaii', 'chibi', 'japanese animation'],
          priority: 10,
          model: {
            checkpoint: 'anime-xl-v3.safetensors',
            alternatives: ['anything-v5.safetensors', 'counterfeit-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [
            { name: 'anime-style-xl', weight: 0.8 },
            { name: 'kawaii-v2', weight: 0.6 }
          ],
          sampler: 'dpm++_2m',
          scheduler: 'karras',
          cfg: 7.0,
          steps: 30,
          resolution: { width: 1024, height: 1024 },
          negativePrompt: 'lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry',
          enhancePrompt: true,
          hiresfix: false
        }
      },
      {
        name: 'photorealistic',
        config: {
          name: 'Photorealistic',
          description: 'Realistic photography-style images',
          triggers: ['photo', 'realistic', 'photorealistic', 'real', 'photography', 'portrait', 'commercial'],
          priority: 10,
          model: {
            checkpoint: 'realistic-vision-v5.safetensors',
            alternatives: ['dreamshaper-xl.safetensors', 'juggernaut-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [
            { name: 'detail-enhancer', weight: 0.7 }
          ],
          sampler: 'euler_a',
          scheduler: 'normal',
          cfg: 8.0,
          steps: 25,
          resolution: { width: 1024, height: 1024 },
          negativePrompt: 'cartoon, anime, painting, drawing, illustration, low quality, blurry, distorted',
          enhancePrompt: true,
          hiresfix: true,
          hiresfixOptions: {
            upscaler: 'Latent',
            steps: 15,
            denoisingStrength: 0.5,
            upscaleBy: 1.5
          }
        }
      },
      {
        name: 'artistic',
        config: {
          name: 'Artistic Style',
          description: 'Artistic and painterly images',
          triggers: ['artistic', 'painting', 'art', 'impressionist', 'watercolor', 'oil painting', 'canvas'],
          priority: 8,
          model: {
            checkpoint: 'artistic-xl.safetensors',
            alternatives: ['dreamshaper-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [],
          sampler: 'dpm++_sde',
          scheduler: 'karras',
          cfg: 7.5,
          steps: 35,
          resolution: { width: 1024, height: 1024 },
          negativePrompt: 'photo, photorealistic, 3d render, low quality',
          enhancePrompt: true,
          hiresfix: false
        }
      },
      {
        name: 'cartoon',
        config: {
          name: 'Cartoon Style',
          description: 'Western cartoon and comic book style',
          triggers: ['cartoon', 'comic', 'illustration', 'toon', 'animated'],
          priority: 8,
          model: {
            checkpoint: 'cartoon-xl.safetensors',
            alternatives: ['dreamshaper-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [],
          sampler: 'dpm++_2m',
          scheduler: 'karras',
          cfg: 7.0,
          steps: 28,
          resolution: { width: 1024, height: 1024 },
          negativePrompt: 'realistic, photo, blurry, low quality',
          enhancePrompt: true,
          hiresfix: false
        }
      },
      {
        name: 'landscape',
        config: {
          name: 'Landscape',
          description: 'Beautiful landscape and nature scenes',
          triggers: ['landscape', 'nature', 'scenery', 'mountain', 'forest', 'ocean', 'sky'],
          priority: 7,
          model: {
            checkpoint: 'realistic-vision-v5.safetensors',
            alternatives: ['dreamshaper-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [
            { name: 'landscape-enhancer', weight: 0.6 }
          ],
          sampler: 'euler_a',
          scheduler: 'normal',
          cfg: 7.5,
          steps: 30,
          resolution: { width: 1344, height: 768 },
          negativePrompt: 'people, person, human, low quality, blurry',
          enhancePrompt: true,
          hiresfix: true,
          hiresfixOptions: {
            upscaler: 'Latent',
            steps: 15,
            denoisingStrength: 0.4,
            upscaleBy: 1.5
          }
        }
      },
      {
        name: 'portrait',
        config: {
          name: 'Portrait',
          description: 'Character portraits and headshots',
          triggers: ['portrait', 'face', 'headshot', 'closeup', 'close-up'],
          priority: 9,
          model: {
            checkpoint: 'realistic-vision-v5.safetensors',
            alternatives: ['dreamshaper-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [
            { name: 'detail-enhancer', weight: 0.8 }
          ],
          sampler: 'dpm++_2m',
          scheduler: 'karras',
          cfg: 8.0,
          steps: 30,
          resolution: { width: 768, height: 1024 },
          negativePrompt: 'bad anatomy, bad hands, deformed, disfigured, low quality, blurry',
          enhancePrompt: true,
          hiresfix: true,
          hiresfixOptions: {
            upscaler: 'Latent',
            steps: 20,
            denoisingStrength: 0.5,
            upscaleBy: 1.5
          }
        }
      },
      {
        name: 'default',
        config: {
          name: 'Default',
          description: 'General purpose preset',
          triggers: [],
          priority: 1,
          model: {
            checkpoint: 'sdxl_base.safetensors',
            alternatives: ['dreamshaper-xl.safetensors'],
            vae: 'vae-ft-mse-840000-ema-pruned.safetensors'
          },
          loras: [],
          sampler: 'dpm++_2m',
          scheduler: 'karras',
          cfg: 7.0,
          steps: 30,
          resolution: { width: 1024, height: 1024 },
          negativePrompt: 'low quality, blurry, distorted',
          enhancePrompt: false,
          hiresfix: false
        }
      }
    ];

    for (const preset of defaultPresets) {
      const presetPath = path.join(this.presetsPath, `${preset.name}.yaml`);
      
      try {
        await fs.access(presetPath);
        // File exists, skip
      } catch {
        // File doesn't exist, create it
        const yamlContent = yaml.dump(preset.config, {
          indent: 2,
          lineWidth: 120
        });
        await fs.writeFile(presetPath, yamlContent, 'utf8');
        console.log(`Created default preset: ${preset.name}`);
      }
    }
  }

  /**
   * Load all presets from disk
   */
  async loadPresets() {
    try {
      const files = await fs.readdir(this.presetsPath);
      const yamlFiles = files.filter(f => f.endsWith('.yaml') || f.endsWith('.yml'));

      for (const file of yamlFiles) {
        const presetPath = path.join(this.presetsPath, file);
        const presetName = path.basename(file, path.extname(file));
        
        try {
          const content = await fs.readFile(presetPath, 'utf8');
          const preset = yaml.load(content);
          
          // Validate preset
          if (this.validatePreset(preset)) {
            this.presets.set(presetName, preset);
            console.log(`Loaded preset: ${presetName}`);
          } else {
            console.warn(`Invalid preset: ${presetName}`);
          }
        } catch (error) {
          console.error(`Failed to load preset ${file}:`, error.message);
        }
      }
    } catch (error) {
      console.error('Failed to load presets:', error);
    }
  }

  /**
   * Validate preset configuration
   */
  validatePreset(preset) {
    const required = ['name', 'model', 'sampler', 'cfg', 'steps', 'resolution'];
    
    for (const field of required) {
      if (!preset[field]) {
        console.error(`Preset missing required field: ${field}`);
        return false;
      }
    }

    if (!preset.model.checkpoint) {
      console.error('Preset missing model.checkpoint');
      return false;
    }

    if (!preset.resolution.width || !preset.resolution.height) {
      console.error('Preset missing resolution dimensions');
      return false;
    }

    return true;
  }

  /**
   * Match a prompt to the best preset
   */
  matchPreset(prompt, classification = null) {
    const lower = prompt.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const [name, preset] of this.presets.entries()) {
      let score = 0;

      // Check trigger words
      if (preset.triggers && preset.triggers.length > 0) {
        for (const trigger of preset.triggers) {
          if (lower.includes(trigger.toLowerCase())) {
            score += preset.priority || 5;
          }
        }
      }

      // Boost score based on classification if provided
      if (classification) {
        if (name === classification.style) {
          score += 15;
        }
        if (name === classification.contentType) {
          score += 10;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = { name, preset, score };
      }
    }

    // If no match found, use default
    if (!bestMatch || bestScore === 0) {
      const defaultPreset = this.presets.get('default');
      if (defaultPreset) {
        bestMatch = { name: 'default', preset: defaultPreset, score: 0 };
      }
    }

    return bestMatch;
  }

  /**
   * Convert preset to ComfyUI workflow
   */
  presetToWorkflow(preset, prompt, options = {}) {
    const {
      seed = Math.floor(Math.random() * 2147483647),
      batchSize = 1,
      negativePrompt = preset.negativePrompt || '',
      width = preset.resolution.width,
      height = preset.resolution.height
    } = options;

    // Build ComfyUI-compatible workflow
    const workflow = {
      "1": {
        "class_type": "CheckpointLoaderSimple",
        "inputs": {
          "ckpt_name": preset.model.checkpoint
        }
      },
      "2": {
        "class_type": "CLIPTextEncode",
        "inputs": {
          "text": prompt,
          "clip": ["1", 1]
        }
      },
      "3": {
        "class_type": "CLIPTextEncode",
        "inputs": {
          "text": negativePrompt,
          "clip": ["1", 1]
        }
      },
      "4": {
        "class_type": "EmptyLatentImage",
        "inputs": {
          "width": width,
          "height": height,
          "batch_size": batchSize
        }
      },
      "5": {
        "class_type": "KSampler",
        "inputs": {
          "seed": seed,
          "steps": preset.steps,
          "cfg": preset.cfg,
          "sampler_name": preset.sampler,
          "scheduler": preset.scheduler,
          "denoise": 1.0,
          "model": ["1", 0],
          "positive": ["2", 0],
          "negative": ["3", 0],
          "latent_image": ["4", 0]
        }
      }
    };

    let nextNodeId = 6;

    // Add VAE if specified
    if (preset.model.vae) {
      workflow[nextNodeId.toString()] = {
        "class_type": "VAELoader",
        "inputs": {
          "vae_name": preset.model.vae
        }
      };
      const vaeNodeId = nextNodeId;
      nextNodeId++;

      workflow[nextNodeId.toString()] = {
        "class_type": "VAEDecode",
        "inputs": {
          "samples": ["5", 0],
          "vae": [vaeNodeId.toString(), 0]
        }
      };
    } else {
      workflow[nextNodeId.toString()] = {
        "class_type": "VAEDecode",
        "inputs": {
          "samples": ["5", 0],
          "vae": ["1", 2]
        }
      };
    }

    const vaeDecodeNodeId = nextNodeId;
    nextNodeId++;

    // Add LoRAs if specified
    let currentModelNode = "1";
    if (preset.loras && preset.loras.length > 0) {
      for (const lora of preset.loras) {
        workflow[nextNodeId.toString()] = {
          "class_type": "LoraLoader",
          "inputs": {
            "lora_name": lora.name,
            "strength_model": lora.weight,
            "strength_clip": lora.weight,
            "model": [currentModelNode, 0],
            "clip": [currentModelNode, 1]
          }
        };
        currentModelNode = nextNodeId.toString();
        
        // Update KSampler to use LoRA-modified model
        workflow["5"].inputs.model = [currentModelNode, 0];
        workflow["2"].inputs.clip = [currentModelNode, 1];
        workflow["3"].inputs.clip = [currentModelNode, 1];
        
        nextNodeId++;
      }
    }

    // Add HiresFix if enabled
    if (preset.hiresfix && preset.hiresfixOptions) {
      const hires = preset.hiresfixOptions;
      
      workflow[nextNodeId.toString()] = {
        "class_type": "LatentUpscale",
        "inputs": {
          "upscale_method": hires.upscaler.toLowerCase(),
          "width": Math.floor(width * hires.upscaleBy),
          "height": Math.floor(height * hires.upscaleBy),
          "crop": "disabled",
          "samples": ["5", 0]
        }
      };
      const upscaleNodeId = nextNodeId;
      nextNodeId++;

      workflow[nextNodeId.toString()] = {
        "class_type": "KSampler",
        "inputs": {
          "seed": seed + 1,
          "steps": hires.steps,
          "cfg": preset.cfg,
          "sampler_name": preset.sampler,
          "scheduler": preset.scheduler,
          "denoise": hires.denoisingStrength,
          "model": workflow["5"].inputs.model,
          "positive": ["2", 0],
          "negative": ["3", 0],
          "latent_image": [upscaleNodeId.toString(), 0]
        }
      };
      const hiresKSamplerNodeId = nextNodeId;
      nextNodeId++;

      // Update VAEDecode to use hiresfix output
      workflow[vaeDecodeNodeId.toString()].inputs.samples = [hiresKSamplerNodeId.toString(), 0];
    }

    // Add SaveImage node
    workflow[nextNodeId.toString()] = {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "PromptForge",
        "images": [vaeDecodeNodeId.toString(), 0]
      }
    };

    return workflow;
  }

  /**
   * Get preset by name
   */
  getPreset(name) {
    return this.presets.get(name);
  }

  /**
   * Get all presets
   */
  getAllPresets() {
    return Array.from(this.presets.entries()).map(([name, preset]) => ({
      name,
      ...preset
    }));
  }

  /**
   * Save a new or updated preset
   */
  async savePreset(name, preset) {
    if (!this.validatePreset(preset)) {
      throw new Error('Invalid preset configuration');
    }

    const presetPath = path.join(this.presetsPath, `${name}.yaml`);
    const yamlContent = yaml.dump(preset, {
      indent: 2,
      lineWidth: 120
    });

    await fs.writeFile(presetPath, yamlContent, 'utf8');
    this.presets.set(name, preset);
    
    console.log(`Saved preset: ${name}`);
    return preset;
  }

  /**
   * Delete a preset
   */
  async deletePreset(name) {
    if (name === 'default') {
      throw new Error('Cannot delete default preset');
    }

    const presetPath = path.join(this.presetsPath, `${name}.yaml`);
    
    try {
      await fs.unlink(presetPath);
      this.presets.delete(name);
      console.log(`Deleted preset: ${name}`);
      return true;
    } catch (error) {
      console.error(`Failed to delete preset ${name}:`, error);
      return false;
    }
  }
}

module.exports = PresetManager;

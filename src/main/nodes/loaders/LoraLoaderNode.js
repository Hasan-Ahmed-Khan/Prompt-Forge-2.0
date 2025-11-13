/**
 * LoRA Loader Node
 * Loads and applies LoRA models to modify diffusion and CLIP models
 */

const BaseNode = require('../base/BaseNode');

class LoraLoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL', { tooltip: 'The diffusion model the LoRA will be applied to.' }],
        clip: ['CLIP', { tooltip: 'The CLIP model the LoRA will be applied to.' }],
        lora_name: ['LORA', { tooltip: 'The name of the LoRA.' }],
        strength_model: ['FLOAT', { 
          default: 1.0, 
          min: -100.0, 
          max: 100.0, 
          step: 0.01,
          tooltip: 'How strongly to modify the diffusion model. This value can be negative.' 
        }],
        strength_clip: ['FLOAT', { 
          default: 1.0, 
          min: -100.0, 
          max: 100.0, 
          step: 0.01,
          tooltip: 'How strongly to modify the CLIP model. This value can be negative.' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MODEL', 'CLIP'];
  }

  static RETURN_NAMES() {
    return ['model', 'clip'];
  }

  static FUNCTION() {
    return 'load_lora';
  }

  static CATEGORY() {
    return 'loaders';
  }

  static DESCRIPTION() {
    return 'LoRAs are used to modify diffusion and CLIP models, altering the way in which latents are denoised such as applying styles. Multiple LoRA nodes can be linked together.';
  }

  async execute(inputs) {
    const { model, clip, lora_name, strength_model, strength_clip } = inputs;

    if (!model) {
      throw new Error('Model is required');
    }

    if (!clip) {
      throw new Error('CLIP is required');
    }

    if (!lora_name) {
      throw new Error('LoRA name is required');
    }

    // If both strengths are 0, return unchanged models
    if (strength_model === 0 && strength_clip === 0) {
      return { model, clip };
    }

    // Call Python bridge to load and apply LoRA
    const result = await this.pythonBridge.execute('lora_loader', {
      model,
      clip,
      lora_name,
      strength_model,
      strength_clip
    });

    return {
      model: result.model,
      clip: result.clip
    };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoraLoaderNode;

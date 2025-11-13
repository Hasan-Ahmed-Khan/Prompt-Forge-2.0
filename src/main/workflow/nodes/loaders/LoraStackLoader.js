/**
 * LoraStackLoader - Load and merge multiple LoRAs
 * Allows stacking multiple LoRAs with individual strength controls
 */

const BaseNode = require('../BaseNode');

class LoraStackLoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        clip: ['CLIP'],
      },
      optional: {
        lora_1: ['STRING', { default: '' }],
        strength_model_1: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        strength_clip_1: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        lora_2: ['STRING', { default: '' }],
        strength_model_2: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        strength_clip_2: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        lora_3: ['STRING', { default: '' }],
        strength_model_3: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        strength_clip_3: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['MODEL', 'CLIP'];
  }

  static RETURN_NAMES() {
    return ['model', 'clip'];
  }

  static get FUNCTION() {
    return 'load_lora_stack';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DESCRIPTION() {
    return 'Load and merge multiple LoRAs with individual strength controls';
  }

  async load_lora_stack(
    model,
    clip,
    lora_1 = '',
    strength_model_1 = 1.0,
    strength_clip_1 = 1.0,
    lora_2 = '',
    strength_model_2 = 1.0,
    strength_clip_2 = 1.0,
    lora_3 = '',
    strength_model_3 = 1.0,
    strength_clip_3 = 1.0
  ) {
    try {
      // Collect LoRAs to apply
      const loras = [];
      
      if (lora_1) {
        loras.push({ name: lora_1, strength_model: strength_model_1, strength_clip: strength_clip_1 });
      }
      if (lora_2) {
        loras.push({ name: lora_2, strength_model: strength_model_2, strength_clip: strength_clip_2 });
      }
      if (lora_3) {
        loras.push({ name: lora_3, strength_model: strength_model_3, strength_clip: strength_clip_3 });
      }

      // Send to Python for LoRA stacking
      const result = await this.context.pythonBridge.sendCommand('apply_lora_stack', {
        model,
        clip,
        loras,
      });

      return [result.model, result.clip];
    } catch (error) {
      throw new Error(`Failed to load LoRA stack: ${error.message}`);
    }
  }
}

module.exports = LoraStackLoader;

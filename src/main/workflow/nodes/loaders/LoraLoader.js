/**
 * LoraLoader - Load and apply LoRA to model
 */

const BaseNode = require('../BaseNode');

class LoraLoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        clip: ['CLIP'],
        lora_name: ['STRING', { default: '' }],
        strength_model: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
        strength_clip: ['FLOAT', { default: 1.0, min: -10.0, max: 10.0, step: 0.01 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['MODEL', 'CLIP'];
  }

  static get RETURN_NAMES() {
    return ['model', 'clip'];
  }

  static get FUNCTION() {
    return 'load_lora';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load LoRA';
  }

  static get DESCRIPTION() {
    return 'Load and apply a LoRA to the model and CLIP';
  }

  async load_lora(model, clip, lora_name, strength_model, strength_clip) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load and apply LoRA through Python bridge
    const result = await pythonBridge.applyLora({
      model,
      clip,
      lora_name,
      strength_model,
      strength_clip,
    });

    return [result.model, result.clip];
  }
}

module.exports = LoraLoader;

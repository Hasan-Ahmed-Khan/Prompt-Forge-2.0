/**
 * LoraLoaderModelOnly - Load LoRA and apply to model only
 */

const BaseNode = require('../BaseNode');

class LoraLoaderModelOnly extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        lora_name: ['STRING', { default: '' }],
        strength_model: ['FLOAT', { default: 1.0, min: -20.0, max: 20.0, step: 0.01 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['MODEL'];
  }

  static get RETURN_NAMES() {
    return ['model'];
  }

  static get FUNCTION() {
    return 'load_lora_model_only';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load LoRA (Model Only)';
  }

  static get DESCRIPTION() {
    return 'Load a LoRA and apply it to the model only';
  }

  async load_lora_model_only(model, lora_name, strength_model) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load and apply LoRA through Python bridge
    const result = await pythonBridge.loadLora({
      model,
      lora_name,
      strength_model,
      strength_clip: 0,
    });

    return [result.model];
  }
}

module.exports = LoraLoaderModelOnly;

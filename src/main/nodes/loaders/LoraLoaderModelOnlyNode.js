/**
 * @fileoverview LoraLoaderModelOnly node for loading LoRA models without CLIP
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LoraLoaderModelOnly node - loads a LoRA model and applies it only to the model
 */
class LoraLoaderModelOnlyNode extends ComfyNode {
  static type = 'LoraLoaderModelOnly';
  static category = 'loaders';

  static getInputSpec() {
    return {
      required: {
        model: { type: 'MODEL' },
        lora_name: { type: 'STRING', default: '' },
        strength_model: { type: 'FLOAT', default: 1.0, min: -20.0, max: 20.0, step: 0.01 }
      }
    };
  }

  static getOutputSpec() {
    return ['MODEL'];
  }

  async execute(inputs) {
    const { model, lora_name, strength_model } = inputs;

    return this.callPythonNode('LoraLoaderModelOnly', {
      model,
      lora_name,
      strength_model
    });
  }
}

module.exports = { LoraLoaderModelOnlyNode };

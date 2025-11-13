/**
 * ModelMergeBlocks - Advanced model merging with per-block control
 */

const BaseNode = require('../BaseNode');

class ModelMergeBlocks extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model1: ['MODEL'],
        model2: ['MODEL'],
        input: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }],
        middle: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }],
        out: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }],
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
    return 'merge';
  }

  static get CATEGORY() {
    return 'model_patches';
  }

  static get DISPLAY_NAME() {
    return 'Model Merge Blocks';
  }

  static get DESCRIPTION() {
    return 'Merge two models with per-block control over input, middle, and output blocks';
  }

  async merge(model1, model2, input, middle, out) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Merge models through Python bridge
    const result = await pythonBridge.mergeModelsBlocks({
      model1,
      model2,
      input,
      middle,
      out,
    });

    return [result.model];
  }
}

module.exports = ModelMergeBlocks;

/**
 * ModelMergeSimple - Simple model merging
 */

const BaseNode = require('../BaseNode');

class ModelMergeSimple extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model1: ['MODEL'],
        model2: ['MODEL'],
        ratio: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }],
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
    return 'Model Merge Simple';
  }

  static get DESCRIPTION() {
    return 'Merge two models with a simple ratio';
  }

  async merge(model1, model2, ratio) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Merge models through Python bridge
    const result = await pythonBridge.mergeModels({
      model1,
      model2,
      ratio,
    });

    return [result.model];
  }
}

module.exports = ModelMergeSimple;

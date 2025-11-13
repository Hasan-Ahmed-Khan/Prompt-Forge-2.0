/**
 * UpscaleModelLoader - Load upscale model
 */

const BaseNode = require('../BaseNode');

class UpscaleModelLoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model_name: ['STRING', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['UPSCALE_MODEL'];
  }

  static get RETURN_NAMES() {
    return ['upscale_model'];
  }

  static get FUNCTION() {
    return 'load_model';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load Upscale Model';
  }

  static get DESCRIPTION() {
    return 'Load an upscale model for image upscaling';
  }

  async load_model(model_name) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load upscale model through Python bridge
    const result = await context.loadModel(model_name, 'upscale');

    return [result.upscale_model];
  }
}

module.exports = UpscaleModelLoader;

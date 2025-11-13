/**
 * Upscale Model Loader Node
 * Loads upscale models for image super-resolution
 */

const BaseNode = require('../base/BaseNode');

class UpscaleModelLoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model_name: ['UPSCALE_MODEL', { tooltip: 'The name of the upscale model to load.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['UPSCALE_MODEL'];
  }

  static RETURN_NAMES() {
    return ['upscale_model'];
  }

  static FUNCTION() {
    return 'load_model';
  }

  static CATEGORY() {
    return 'loaders';
  }

  static DESCRIPTION() {
    return 'Loads an upscale model for super-resolution image enhancement.';
  }

  async execute(inputs) {
    const { model_name } = inputs;

    if (!model_name) {
      throw new Error('Model name is required');
    }

    // Call Python bridge to load upscale model
    const result = await this.pythonBridge.execute('upscale_model_loader', {
      model_name
    });

    return { upscale_model: result.upscale_model };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = UpscaleModelLoaderNode;

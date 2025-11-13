/**
 * Image Upscale With Model Node
 * Upscales images using an upscale model
 */

const BaseNode = require('../base/BaseNode');

class ImageUpscaleWithModelNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        upscale_model: ['UPSCALE_MODEL', { tooltip: 'The upscale model to use.' }],
        image: ['IMAGE', { tooltip: 'The image to upscale.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['image'];
  }

  static FUNCTION() {
    return 'upscale';
  }

  static CATEGORY() {
    return 'image/upscaling';
  }

  static DESCRIPTION() {
    return 'Upscales images using a neural network upscale model for enhanced quality.';
  }

  async execute(inputs) {
    const { upscale_model, image } = inputs;

    if (!upscale_model) {
      throw new Error('Upscale model is required');
    }

    if (!image) {
      throw new Error('Image is required');
    }

    // Call Python bridge to upscale with model
    const result = await this.pythonBridge.execute('image_upscale_with_model', {
      upscale_model,
      image
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageUpscaleWithModelNode;

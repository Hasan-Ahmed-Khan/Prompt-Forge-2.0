/**
 * ImageUpscaleWithModel - Upscale image using an upscale model
 */

const BaseNode = require('../BaseNode');

class ImageUpscaleWithModel extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        upscale_model: ['UPSCALE_MODEL'],
        image: ['IMAGE'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get RETURN_NAMES() {
    return ['image'];
  }

  static get FUNCTION() {
    return 'upscale';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DISPLAY_NAME() {
    return 'Upscale Image (using Model)';
  }

  static get DESCRIPTION() {
    return 'Upscale image using an AI upscale model';
  }

  async upscale(upscale_model, image) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Upscale image through Python bridge
    const result = await pythonBridge.upscaleImage({
      upscale_model,
      image,
    });

    return [result.image];
  }
}

module.exports = ImageUpscaleWithModel;

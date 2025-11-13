/**
 * EmptyLatentImage - Create empty latent image
 */

const BaseNode = require('../BaseNode');

class EmptyLatentImage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ['INT', { default: 512, min: 64, max: 8192, step: 8 }],
        height: ['INT', { default: 512, min: 64, max: 8192, step: 8 }],
        batch_size: ['INT', { default: 1, min: 1, max: 64 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['LATENT'];
  }

  static get RETURN_NAMES() {
    return ['latent'];
  }

  static get FUNCTION() {
    return 'generate';
  }

  static get CATEGORY() {
    return 'latent';
  }

  static get DISPLAY_NAME() {
    return 'Empty Latent Image';
  }

  static get DESCRIPTION() {
    return 'Create an empty latent image for generation';
  }

  async generate(width, height, batch_size) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Create empty latent through Python bridge
    const latent = await pythonBridge.createEmptyLatent({
      width,
      height,
      batch_size,
    });

    return [latent];
  }
}

module.exports = EmptyLatentImage;

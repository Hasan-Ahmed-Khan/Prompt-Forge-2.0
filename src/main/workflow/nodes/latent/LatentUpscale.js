/**
 * LatentUpscale - Upscale latent image
 */

const BaseNode = require('../BaseNode');

class LatentUpscale extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT'],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'], { default: 'nearest-exact' }],
        width: ['INT', { default: 512, min: 64, max: 8192, step: 8 }],
        height: ['INT', { default: 512, min: 64, max: 8192, step: 8 }],
        crop: [['disabled', 'center'], { default: 'disabled' }],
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
    return 'upscale';
  }

  static get CATEGORY() {
    return 'latent';
  }

  static get DISPLAY_NAME() {
    return 'Upscale Latent';
  }

  static get DESCRIPTION() {
    return 'Upscale a latent image to a specific size';
  }

  async upscale(samples, upscale_method, width, height, crop) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    const result = await pythonBridge.upscaleLatent({
      samples,
      upscale_method,
      width,
      height,
      crop,
    });

    return [result];
  }
}

module.exports = LatentUpscale;

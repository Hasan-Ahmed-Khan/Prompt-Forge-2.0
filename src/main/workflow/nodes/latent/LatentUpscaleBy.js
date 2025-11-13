/**
 * LatentUpscaleBy - Upscale latent by a scale factor
 */

const BaseNode = require('../BaseNode');

class LatentUpscaleBy extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT'],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'], { default: 'nearest-exact' }],
        scale_by: ['FLOAT', { default: 1.5, min: 0.01, max: 8.0, step: 0.01 }],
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
    return 'Upscale Latent By';
  }

  static get DESCRIPTION() {
    return 'Upscale latent image by a scale factor';
  }

  async upscale(samples, upscale_method, scale_by) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Upscale latent through Python bridge
    const result = await pythonBridge.upscaleLatentBy({
      samples,
      upscale_method,
      scale_by,
    });

    return [result.latent];
  }
}

module.exports = LatentUpscaleBy;

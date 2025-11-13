/**
 * Latent Upscale Node
 * Upscales latent images to a target resolution
 */

const BaseNode = require('../base/BaseNode');

const MAX_RESOLUTION = 16384;

class LatentUpscaleNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT', { tooltip: 'The latent images to upscale.' }],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'], { 
          tooltip: 'The upscaling algorithm to use.' 
        }],
        width: ['INT', { 
          default: 512, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Target width in pixels.' 
        }],
        height: ['INT', { 
          default: 512, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Target height in pixels.' 
        }],
        crop: [['disabled', 'center'], { tooltip: 'Crop method if aspect ratio changes.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static RETURN_NAMES() {
    return ['latent'];
  }

  static FUNCTION() {
    return 'upscale';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Upscales latent images to the specified resolution using the selected upscaling method.';
  }

  async execute(inputs) {
    const { samples, upscale_method, width, height, crop } = inputs;

    if (!samples) {
      throw new Error('Samples are required');
    }

    // Call Python bridge to upscale latent
    const result = await this.pythonBridge.execute('latent_upscale', {
      samples,
      upscale_method,
      width,
      height,
      crop
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LatentUpscaleNode;

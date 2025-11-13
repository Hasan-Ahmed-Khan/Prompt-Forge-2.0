/**
 * @fileoverview LatentUpscaleBy node for upscaling latents by a factor
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LatentUpscaleBy node - upscales latent by a scale factor
 */
class LatentUpscaleByNode extends ComfyNode {
  static type = 'LatentUpscaleBy';
  static category = 'latent';

  static getInputSpec() {
    return {
      required: {
        samples: { type: 'LATENT' },
        upscale_method: {
          type: 'COMBO',
          options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp']
        },
        scale_by: { type: 'FLOAT', default: 1.5, min: 0.01, max: 8.0, step: 0.01 }
      }
    };
  }

  static getOutputSpec() {
    return ['LATENT'];
  }

  async execute(inputs) {
    const { samples, upscale_method, scale_by } = inputs;

    return this.callPythonNode('LatentUpscaleBy', {
      samples,
      upscale_method,
      scale_by
    });
  }
}

module.exports = { LatentUpscaleByNode };

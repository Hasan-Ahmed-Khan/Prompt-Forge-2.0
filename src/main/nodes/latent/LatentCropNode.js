/**
 * @fileoverview LatentCrop node for cropping latents
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LatentCrop node - crops a latent image
 */
class LatentCropNode extends ComfyNode {
  static type = 'LatentCrop';
  static category = 'latent/transform';

  static getInputSpec() {
    return {
      required: {
        samples: { type: 'LATENT' },
        width: { type: 'INT', default: 512, min: 64, max: 16384, step: 8 },
        height: { type: 'INT', default: 512, min: 64, max: 16384, step: 8 },
        x: { type: 'INT', default: 0, min: 0, max: 16384, step: 8 },
        y: { type: 'INT', default: 0, min: 0, max: 16384, step: 8 }
      }
    };
  }

  static getOutputSpec() {
    return ['LATENT'];
  }

  async execute(inputs) {
    const { samples, width, height, x, y } = inputs;

    return this.callPythonNode('LatentCrop', {
      samples,
      width,
      height,
      x,
      y
    });
  }
}

module.exports = { LatentCropNode };

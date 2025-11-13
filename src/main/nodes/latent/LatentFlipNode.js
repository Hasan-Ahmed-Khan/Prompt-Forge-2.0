/**
 * @fileoverview LatentFlip node for flipping latents
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LatentFlip node - flips a latent image
 */
class LatentFlipNode extends ComfyNode {
  static type = 'LatentFlip';
  static category = 'latent/transform';

  static getInputSpec() {
    return {
      required: {
        samples: { type: 'LATENT' },
        flip_method: {
          type: 'COMBO',
          options: ['x-axis: vertically', 'y-axis: horizontally']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['LATENT'];
  }

  async execute(inputs) {
    const { samples, flip_method } = inputs;

    return this.callPythonNode('LatentFlip', {
      samples,
      flip_method
    });
  }
}

module.exports = { LatentFlipNode };

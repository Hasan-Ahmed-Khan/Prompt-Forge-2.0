/**
 * @fileoverview LatentRotate node for rotating latents
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LatentRotate node - rotates a latent image
 */
class LatentRotateNode extends ComfyNode {
  static type = 'LatentRotate';
  static category = 'latent/transform';

  static getInputSpec() {
    return {
      required: {
        samples: { type: 'LATENT' },
        rotation: {
          type: 'COMBO',
          options: ['none', '90 degrees', '180 degrees', '270 degrees']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['LATENT'];
  }

  async execute(inputs) {
    const { samples, rotation } = inputs;

    return this.callPythonNode('LatentRotate', {
      samples,
      rotation
    });
  }
}

module.exports = { LatentRotateNode };

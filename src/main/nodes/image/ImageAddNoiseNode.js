/**
 * @fileoverview ImageAddNoise node for adding noise to images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageAddNoise node - adds random noise to an image
 */
class ImageAddNoiseNode extends ComfyNode {
  static type = 'ImageAddNoise';
  static category = 'image';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        seed: { type: 'INT', default: 0, min: 0, max: 0xffffffffffffffff },
        strength: { type: 'FLOAT', default: 0.5, min: 0.0, max: 1.0, step: 0.01 }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, seed, strength } = inputs;

    return this.callPythonNode('ImageAddNoise', {
      image,
      seed,
      strength
    });
  }
}

module.exports = { ImageAddNoiseNode };

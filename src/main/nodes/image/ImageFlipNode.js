/**
 * @fileoverview ImageFlip node for flipping images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageFlip node - flips an image horizontally or vertically
 */
class ImageFlipNode extends ComfyNode {
  static type = 'ImageFlip';
  static category = 'image/transform';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        flip_method: {
          type: 'COMBO',
          options: ['x-axis: vertically', 'y-axis: horizontally']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, flip_method } = inputs;

    return this.callPythonNode('ImageFlip', {
      image,
      flip_method
    });
  }
}

module.exports = { ImageFlipNode };

/**
 * @fileoverview ResizeAndPadImage node for resizing and padding images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ResizeAndPadImage node - resizes and pads an image to target dimensions
 */
class ResizeAndPadImageNode extends ComfyNode {
  static type = 'ResizeAndPadImage';
  static category = 'image/transform';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        target_width: { type: 'INT', default: 512, min: 1, max: 16384, step: 1 },
        target_height: { type: 'INT', default: 512, min: 1, max: 16384, step: 1 },
        padding_color: {
          type: 'COMBO',
          options: ['white', 'black']
        },
        interpolation: {
          type: 'COMBO',
          options: ['area', 'bicubic', 'nearest-exact', 'bilinear', 'lanczos']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, target_width, target_height, padding_color, interpolation } = inputs;

    return this.callPythonNode('ResizeAndPadImage', {
      image,
      target_width,
      target_height,
      padding_color,
      interpolation
    });
  }
}

module.exports = { ResizeAndPadImageNode };

/**
 * @fileoverview ImageStitch node for stitching images together
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageStitch node - stitches two images together
 */
class ImageStitchNode extends ComfyNode {
  static type = 'ImageStitch';
  static category = 'image/transform';

  static getInputSpec() {
    return {
      required: {
        image1: { type: 'IMAGE' },
        direction: {
          type: 'COMBO',
          options: ['right', 'down', 'left', 'up'],
          default: 'right'
        },
        match_image_size: { type: 'BOOLEAN', default: true },
        spacing_width: { type: 'INT', default: 0, min: 0, max: 1024, step: 2 },
        spacing_color: {
          type: 'COMBO',
          options: ['white', 'black', 'red', 'green', 'blue'],
          default: 'white'
        }
      },
      optional: {
        image2: { type: 'IMAGE' }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image1, direction, match_image_size, spacing_width, spacing_color, image2 } = inputs;

    return this.callPythonNode('ImageStitch', {
      image1,
      direction,
      match_image_size,
      spacing_width,
      spacing_color,
      image2
    });
  }
}

module.exports = { ImageStitchNode };

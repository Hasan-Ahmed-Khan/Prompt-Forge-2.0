/**
 * @fileoverview ImageScaleToMaxDimension node for scaling images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageScaleToMaxDimension node - scales an image to a maximum dimension
 */
class ImageScaleToMaxDimensionNode extends ComfyNode {
  static type = 'ImageScaleToMaxDimension';
  static category = 'image/upscaling';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        upscale_method: {
          type: 'COMBO',
          options: ['area', 'lanczos', 'bilinear', 'nearest-exact', 'bicubic']
        },
        largest_size: { type: 'INT', default: 512, min: 0, max: 16384, step: 1 }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, upscale_method, largest_size } = inputs;

    return this.callPythonNode('ImageScaleToMaxDimension', {
      image,
      upscale_method,
      largest_size
    });
  }
}

module.exports = { ImageScaleToMaxDimensionNode };

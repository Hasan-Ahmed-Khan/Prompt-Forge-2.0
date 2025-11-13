/**
 * @fileoverview ImageCrop node for cropping images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageCrop node - crops an image to specified dimensions
 */
class ImageCropNode extends ComfyNode {
  static type = 'ImageCrop';
  static category = 'image/transform';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        width: { type: 'INT', default: 512, min: 1, max: 16384, step: 1 },
        height: { type: 'INT', default: 512, min: 1, max: 16384, step: 1 },
        x: { type: 'INT', default: 0, min: 0, max: 16384, step: 1 },
        y: { type: 'INT', default: 0, min: 0, max: 16384, step: 1 }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, width, height, x, y } = inputs;

    return this.callPythonNode('ImageCrop', {
      image,
      width,
      height,
      x,
      y
    });
  }
}

module.exports = { ImageCropNode };

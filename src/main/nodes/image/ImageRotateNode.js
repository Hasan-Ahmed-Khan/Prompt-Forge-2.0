/**
 * @fileoverview ImageRotate node for rotating images
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageRotate node - rotates an image by 90, 180, or 270 degrees
 */
class ImageRotateNode extends ComfyNode {
  static type = 'ImageRotate';
  static category = 'image/transform';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        rotation: {
          type: 'COMBO',
          options: ['none', '90 degrees', '180 degrees', '270 degrees']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, rotation } = inputs;

    return this.callPythonNode('ImageRotate', {
      image,
      rotation
    });
  }
}

module.exports = { ImageRotateNode };

/**
 * @fileoverview ImageYUVToRGB node for color space conversion
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageYUVToRGB node - converts YUV color space to RGB image
 */
class ImageYUVToRGBNode extends ComfyNode {
  static type = 'ImageYUVToRGB';
  static category = 'image/batch';

  static INPUT_TYPES() {
    return {
      required: {
        Y: ['IMAGE'],
        U: ['IMAGE'],
        V: ['IMAGE']
      }
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get CATEGORY() {
    return 'image/batch';
  }

  static getInputSpec() {
    return {
      required: {
        Y: { type: 'IMAGE' },
        U: { type: 'IMAGE' },
        V: { type: 'IMAGE' }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { Y, U, V } = inputs;

    return this.callPythonNode('ImageYUVToRGB', { Y, U, V });
  }
}

module.exports = { ImageYUVToRGBNode };

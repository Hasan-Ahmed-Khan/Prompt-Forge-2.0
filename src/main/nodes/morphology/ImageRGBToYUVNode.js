/**
 * @fileoverview ImageRGBToYUV node for color space conversion
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageRGBToYUV node - converts RGB image to YUV color space
 */
class ImageRGBToYUVNode extends ComfyNode {
  static type = 'ImageRGBToYUV';
  static category = 'image/batch';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE', 'IMAGE', 'IMAGE'];
  }

  static getOutputNames() {
    return ['Y', 'U', 'V'];
  }

  async execute(inputs) {
    const { image } = inputs;

    return this.callPythonNode('ImageRGBToYUV', { image });
  }
}

module.exports = { ImageRGBToYUVNode };

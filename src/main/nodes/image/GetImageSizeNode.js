/**
 * @fileoverview GetImageSize node for getting image dimensions
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * GetImageSize node - returns width, height, and batch size of an image
 */
class GetImageSizeNode extends ComfyNode {
  static type = 'GetImageSize';
  static category = 'image';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' }
      }
    };
  }

  static getOutputSpec() {
    return ['INT', 'INT', 'INT'];
  }

  static getOutputNames() {
    return ['width', 'height', 'batch_size'];
  }

  async execute(inputs) {
    const { image } = inputs;

    return this.callPythonNode('GetImageSize', { image });
  }
}

module.exports = { GetImageSizeNode };

/**
 * @fileoverview ImageFromBatch node for extracting images from a batch
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ImageFromBatch node - extracts a subset of images from a batch
 */
class ImageFromBatchNode extends ComfyNode {
  static type = 'ImageFromBatch';
  static category = 'image/batch';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        batch_index: { type: 'INT', default: 0, min: 0, max: 4095 },
        length: { type: 'INT', default: 1, min: 1, max: 4096 }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, batch_index, length } = inputs;

    return this.callPythonNode('ImageFromBatch', {
      image,
      batch_index,
      length
    });
  }
}

module.exports = { ImageFromBatchNode };

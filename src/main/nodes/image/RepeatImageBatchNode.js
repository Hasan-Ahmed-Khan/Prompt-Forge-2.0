/**
 * @fileoverview RepeatImageBatch node for repeating images in a batch
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * RepeatImageBatch node - repeats an image multiple times in a batch
 */
class RepeatImageBatchNode extends ComfyNode {
  static type = 'RepeatImageBatch';
  static category = 'image/batch';

  static getInputSpec() {
    return {
      required: {
        image: { type: 'IMAGE' },
        amount: { type: 'INT', default: 1, min: 1, max: 4096 }
      }
    };
  }

  static getOutputSpec() {
    return ['IMAGE'];
  }

  async execute(inputs) {
    const { image, amount } = inputs;

    return this.callPythonNode('RepeatImageBatch', {
      image,
      amount
    });
  }
}

module.exports = { RepeatImageBatchNode };

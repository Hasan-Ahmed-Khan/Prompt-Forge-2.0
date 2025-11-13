/**
 * @fileoverview ConditioningConcat node for concatenating conditioning
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ConditioningConcat node - concatenates two conditioning tensors
 */
class ConditioningConcatNode extends ComfyNode {
  static type = 'ConditioningConcat';
  static category = 'conditioning';

  static getInputSpec() {
    return {
      required: {
        conditioning_to: { type: 'CONDITIONING' },
        conditioning_from: { type: 'CONDITIONING' }
      }
    };
  }

  static getOutputSpec() {
    return ['CONDITIONING'];
  }

  async execute(inputs) {
    const { conditioning_to, conditioning_from } = inputs;

    return this.callPythonNode('ConditioningConcat', {
      conditioning_to,
      conditioning_from
    });
  }
}

module.exports = { ConditioningConcatNode };

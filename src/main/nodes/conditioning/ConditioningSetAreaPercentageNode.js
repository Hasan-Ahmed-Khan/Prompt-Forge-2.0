/**
 * @fileoverview ConditioningSetAreaPercentage node for setting conditioning area by percentage
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * ConditioningSetAreaPercentage node - sets conditioning area using percentages
 */
class ConditioningSetAreaPercentageNode extends ComfyNode {
  static type = 'ConditioningSetAreaPercentage';
  static category = 'conditioning';

  static getInputSpec() {
    return {
      required: {
        conditioning: { type: 'CONDITIONING' },
        width: { type: 'FLOAT', default: 1.0, min: 0, max: 1.0, step: 0.01 },
        height: { type: 'FLOAT', default: 1.0, min: 0, max: 1.0, step: 0.01 },
        x: { type: 'FLOAT', default: 0, min: 0, max: 1.0, step: 0.01 },
        y: { type: 'FLOAT', default: 0, min: 0, max: 1.0, step: 0.01 },
        strength: { type: 'FLOAT', default: 1.0, min: 0.0, max: 10.0, step: 0.01 }
      }
    };
  }

  static getOutputSpec() {
    return ['CONDITIONING'];
  }

  async execute(inputs) {
    const { conditioning, width, height, x, y, strength } = inputs;

    return this.callPythonNode('ConditioningSetAreaPercentage', {
      conditioning,
      width,
      height,
      x,
      y,
      strength
    });
  }
}

module.exports = { ConditioningSetAreaPercentageNode };

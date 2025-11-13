/**
 * Conditioning Average Node
 * Averages two conditionings with a weighted blend
 */

const BaseNode = require('../base/BaseNode');

class ConditioningAverageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_to: ['CONDITIONING', { tooltip: 'The conditioning to blend to.' }],
        conditioning_from: ['CONDITIONING', { tooltip: 'The conditioning to blend from.' }],
        conditioning_to_strength: ['FLOAT', { 
          default: 1.0, 
          min: 0.0, 
          max: 1.0, 
          step: 0.01,
          tooltip: 'The strength of the conditioning_to (1.0 = full strength, 0.0 = none).'
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static RETURN_NAMES() {
    return ['conditioning'];
  }

  static FUNCTION() {
    return 'addWeighted';
  }

  static CATEGORY() {
    return 'conditioning';
  }

  static DESCRIPTION() {
    return 'Blends two conditioning inputs using a weighted average based on the strength parameter.';
  }

  async execute(inputs) {
    const { conditioning_to, conditioning_from, conditioning_to_strength } = inputs;
    
    if (!conditioning_to || !conditioning_from) {
      throw new Error('Both conditioning inputs are required');
    }

    // Call Python bridge to perform weighted averaging
    const result = await this.pythonBridge.execute('conditioning_average', {
      conditioning_to,
      conditioning_from,
      conditioning_to_strength
    });

    return { conditioning: result.conditioning };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ConditioningAverageNode;

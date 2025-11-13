/**
 * Conditioning Combine Node
 * Combines two conditionings by concatenating them
 */

const BaseNode = require('../base/BaseNode');

class ConditioningCombineNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_1: ['CONDITIONING', { tooltip: 'The first conditioning to combine.' }],
        conditioning_2: ['CONDITIONING', { tooltip: 'The second conditioning to combine.' }]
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
    return 'combine';
  }

  static CATEGORY() {
    return 'conditioning';
  }

  static DESCRIPTION() {
    return 'Combines two conditioning inputs by concatenating them together.';
  }

  async execute(inputs) {
    const { conditioning_1, conditioning_2 } = inputs;
    
    if (!conditioning_1 || !conditioning_2) {
      throw new Error('Both conditioning inputs are required');
    }

    // Combine conditionings by concatenating arrays
    const combined = [...conditioning_1, ...conditioning_2];

    return { conditioning: combined };
  }
}

module.exports = ConditioningCombineNode;

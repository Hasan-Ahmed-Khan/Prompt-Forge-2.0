/**
 * Switch Node
 * Switches between two inputs based on a boolean condition
 */

const BaseNode = require('../base/BaseNode');

class SwitchNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        input1: ['*', { tooltip: 'First input option.' }],
        input2: ['*', { tooltip: 'Second input option.' }],
        select: ['INT', { 
          default: 0,
          min: 0,
          max: 1,
          tooltip: 'Select which input to output (0 or 1).' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['*'];
  }

  static RETURN_NAMES() {
    return ['output'];
  }

  static FUNCTION() {
    return 'switch';
  }

  static CATEGORY() {
    return 'utils';
  }

  static DESCRIPTION() {
    return 'Switches between two inputs based on a selection value. Useful for conditional workflows.';
  }

  async execute(inputs) {
    const { input1, input2, select } = inputs;
    const output = select === 0 ? input1 : input2;
    return { output };
  }
}

module.exports = SwitchNode;

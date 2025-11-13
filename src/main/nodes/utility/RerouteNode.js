/**
 * Reroute Node
 * Passes through any input unchanged - useful for organizing workflows
 */

const BaseNode = require('../base/BaseNode');

class RerouteNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        input: ['*', { tooltip: 'Any input to pass through.' }]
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
    return 'route';
  }

  static CATEGORY() {
    return 'utils';
  }

  static DESCRIPTION() {
    return 'Passes through any input unchanged. Useful for organizing and routing connections in complex workflows.';
  }

  async execute(inputs) {
    // Simply pass through the input
    return { output: inputs.input };
  }
}

module.exports = RerouteNode;

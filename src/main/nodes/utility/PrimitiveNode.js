/**
 * Primitive Node
 * Provides primitive values (INT, FLOAT, STRING) as outputs
 */

const BaseNode = require('../base/BaseNode');

class PrimitiveNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        value: ['*', { 
          default: 0,
          tooltip: 'The primitive value to output.' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['*'];
  }

  static RETURN_NAMES() {
    return ['value'];
  }

  static FUNCTION() {
    return 'get_value';
  }

  static CATEGORY() {
    return 'utils';
  }

  static DESCRIPTION() {
    return 'Provides primitive values (numbers, strings, etc.) as outputs for connecting to other nodes.';
  }

  async execute(inputs) {
    return { value: inputs.value };
  }
}

module.exports = PrimitiveNode;

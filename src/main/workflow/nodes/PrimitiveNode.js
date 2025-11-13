/**
 * PrimitiveNode - Simple value node for constants
 */

const BaseNode = require('./BaseNode');

class PrimitiveNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        value: ['*', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['*'];
  }

  static get RETURN_NAMES() {
    return ['value'];
  }

  static get FUNCTION() {
    return 'execute';
  }

  static get CATEGORY() {
    return 'utils';
  }

  static get DISPLAY_NAME() {
    return 'Primitive';
  }

  static get DESCRIPTION() {
    return 'Outputs a constant value';
  }

  async execute(value) {
    return [value];
  }
}

module.exports = PrimitiveNode;

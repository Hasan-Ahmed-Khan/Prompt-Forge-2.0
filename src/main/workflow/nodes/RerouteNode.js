/**
 * RerouteNode - Pass-through node for organizing workflows
 */

const BaseNode = require('./BaseNode');

class RerouteNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        input: ['*'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['*'];
  }

  static get RETURN_NAMES() {
    return ['output'];
  }

  static get FUNCTION() {
    return 'execute';
  }

  static get CATEGORY() {
    return 'utils';
  }

  static get DISPLAY_NAME() {
    return 'Reroute';
  }

  static get DESCRIPTION() {
    return 'Pass-through node for organizing connections';
  }

  async execute(input) {
    return [input];
  }
}

module.exports = RerouteNode;

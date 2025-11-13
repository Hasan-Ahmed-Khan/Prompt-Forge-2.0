/**
 * Loop End Node
 * Marks the end of a loop
 */

const BaseNode = require('../base/BaseNode');

class LoopEndNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        loop_context: ['LOOP_CONTEXT']
      }
    };
  }

  static RETURN_TYPES() {
    return [];
  }

  static CATEGORY() {
    return 'workflow/control';
  }

  async execute(inputs) {
    await this.pythonBridge.execute('loop_end', inputs);
    return {};
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoopEndNode;

/**
 * Loop Start Node
 * Marks the beginning of a loop
 */

const BaseNode = require('../base/BaseNode');

class LoopStartNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        iterations: ['INT', { default: 1, min: 1, max: 10000 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LOOP_CONTEXT'];
  }

  static CATEGORY() {
    return 'workflow/control';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('loop_start', inputs);
    return { loop_context: result.loop_context };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoopStartNode;

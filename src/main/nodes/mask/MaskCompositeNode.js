const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class MaskCompositeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        destination: ['MASK'],
        source: ['MASK'],
        x: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        y: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        operation: [['multiply', 'add', 'subtract', 'and', 'or', 'xor']]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'combine';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('mask_composite', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = MaskCompositeNode;

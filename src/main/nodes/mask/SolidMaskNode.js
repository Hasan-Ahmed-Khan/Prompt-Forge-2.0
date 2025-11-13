const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class SolidMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        value: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01 }],
        width: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }],
        height: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'solid';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('solid_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = SolidMaskNode;

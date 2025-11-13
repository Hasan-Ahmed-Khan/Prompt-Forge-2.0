const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class FeatherMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK'],
        left: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        top: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        right: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        bottom: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'feather';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('feather_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = FeatherMaskNode;

const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class GrowMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK'],
        expand: ['INT', { default: 0, min: -MAX_RESOLUTION, max: MAX_RESOLUTION, step: 1 }],
        tapered_corners: ['BOOLEAN', { default: true }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'expand_mask';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('grow_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = GrowMaskNode;

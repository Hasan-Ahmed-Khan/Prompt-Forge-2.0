const BaseNode = require('../base/BaseNode');

class ThresholdMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK'],
        value: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'image_to_mask';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('threshold_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ThresholdMaskNode;

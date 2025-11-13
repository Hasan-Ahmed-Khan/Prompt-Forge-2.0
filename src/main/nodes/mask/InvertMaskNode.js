const BaseNode = require('../base/BaseNode');

class InvertMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK']
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static FUNCTION() {
    return 'invert';
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('invert_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = InvertMaskNode;

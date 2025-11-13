const BaseNode = require('../base/BaseNode');

class ImageColorToMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        color: ['INT', { default: 0, min: 0, max: 0xFFFFFF, step: 1, display: 'color' }]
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
    const result = await this.pythonBridge.execute('image_color_to_mask', inputs);
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageColorToMaskNode;

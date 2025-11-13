const BaseNode = require('../base/BaseNode');

class MaskPreviewNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK']
      },
      hidden: {
        prompt: 'PROMPT',
        extra_pnginfo: 'EXTRA_PNGINFO'
      }
    };
  }

  static RETURN_TYPES() {
    return [];
  }

  static FUNCTION() {
    return 'execute';
  }

  static OUTPUT_NODE() {
    return true;
  }

  static CATEGORY() {
    return 'mask';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('mask_preview', inputs);
    return { ui: { images: result.images } };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = MaskPreviewNode;

const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class ImagePadForOutpaintNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        left: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        top: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        right: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        bottom: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        feathering: ['INT', { default: 40, min: 0, max: MAX_RESOLUTION, step: 1 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static FUNCTION() {
    return 'expand_image';
  }

  static CATEGORY() {
    return 'image';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_pad_for_outpaint', inputs);
    return { image: result.image, mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImagePadForOutpaintNode;

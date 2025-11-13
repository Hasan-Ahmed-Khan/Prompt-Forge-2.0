const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class ImageCompositeMaskedNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        destination: ['IMAGE'],
        source: ['IMAGE'],
        x: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        y: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        resize_source: ['BOOLEAN', { default: false }]
      },
      optional: {
        mask: ['MASK']
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'composite';
  }

  static CATEGORY() {
    return 'image';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_composite_masked', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageCompositeMaskedNode;

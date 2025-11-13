const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class ImageCropNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        width: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }],
        height: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }],
        x: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }],
        y: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 1 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'crop';
  }

  static CATEGORY() {
    return 'image/transform';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_crop', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageCropNode;

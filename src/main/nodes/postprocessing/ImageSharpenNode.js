/**
 * Image Sharpen Node
 * Sharpens images
 */

const BaseNode = require('../base/BaseNode');

class ImageSharpenNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        sharpen_radius: ['INT', { default: 1, min: 1, max: 31, step: 2 }],
        sigma: ['FLOAT', { default: 1.0, min: 0.1, max: 10.0, step: 0.1 }],
        alpha: ['FLOAT', { default: 1.0, min: 0.0, max: 5.0, step: 0.1 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static CATEGORY() {
    return 'image/postprocessing';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_sharpen', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageSharpenNode;

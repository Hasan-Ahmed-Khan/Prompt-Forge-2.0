const BaseNode = require('../base/BaseNode');

class ImageScaleByNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos']],
        scale_by: ['FLOAT', { default: 1.0, min: 0.01, max: 8.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'upscale';
  }

  static CATEGORY() {
    return 'image/upscaling';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_scale_by', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageScaleByNode;

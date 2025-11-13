const BaseNode = require('../base/BaseNode');

class ImageInvertNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE']
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'invert';
  }

  static CATEGORY() {
    return 'image';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('image_invert', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageInvertNode;

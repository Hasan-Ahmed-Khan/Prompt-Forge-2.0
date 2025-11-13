/**
 * Line Art Preprocessor Node
 * Extracts line art from images
 */

const BaseNode = require('../base/BaseNode');

class LineArtPreprocessorNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        coarse: ['BOOLEAN', { default: false }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static CATEGORY() {
    return 'image/preprocessors';
  }

  static DESCRIPTION() {
    return 'Extracts line art from images for ControlNet lineart conditioning.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('lineart_preprocessor', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LineArtPreprocessorNode;

/**
 * Canny Edge Preprocessor Node
 * Detects edges using Canny algorithm
 */

const BaseNode = require('../base/BaseNode');

class CannyEdgePreprocessorNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        low_threshold: ['INT', { default: 100, min: 0, max: 255 }],
        high_threshold: ['INT', { default: 200, min: 0, max: 255 }]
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
    return 'Detects edges in images using the Canny edge detection algorithm for ControlNet.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('canny_edge_preprocessor', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CannyEdgePreprocessorNode;

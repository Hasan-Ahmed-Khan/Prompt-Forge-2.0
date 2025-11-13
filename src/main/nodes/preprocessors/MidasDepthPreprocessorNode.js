/**
 * Midas Depth Preprocessor Node
 * Estimates depth maps
 */

const BaseNode = require('../base/BaseNode');

class MidasDepthPreprocessorNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        a: ['FLOAT', { default: 6.2, min: 0.0, max: 15.0, step: 0.01 }],
        bg_threshold: ['FLOAT', { default: 0.1, min: 0.0, max: 1.0, step: 0.01 }]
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
    return 'Estimates depth maps from images using MiDaS for ControlNet depth conditioning.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('midas_depth_preprocessor', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = MidasDepthPreprocessorNode;

/**
 * LeReS Depth Map Preprocessor Node
 * Generates depth maps using LeReS (Learning to Recover Shape)
 * Source: ComfyUI ControlNet preprocessors
 */

const BaseNode = require('../base/BaseNode');

class LeReSDepthMapPreprocessorNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        rm_nearest: ['FLOAT', { default: 0.0, min: 0.0, max: 100.0, step: 0.1 }],
        rm_background: ['FLOAT', { default: 0.0, min: 0.0, max: 100.0, step: 0.1 }],
        boost: ['BOOLEAN', { default: false }],
        resolution: ['INT', { default: 512, min: 64, max: 2048, step: 64 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'process';
  }

  static CATEGORY() {
    return 'image/preprocessors';
  }

  static DESCRIPTION() {
    return 'Generates high-quality depth maps using LeReS (Learning to Recover Shape) algorithm.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('leres_depth_preprocessor', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LeReSDepthMapPreprocessorNode;

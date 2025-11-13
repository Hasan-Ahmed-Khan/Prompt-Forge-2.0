/**
 * Openpose Preprocessor Node
 * Detects human poses
 */

const BaseNode = require('../base/BaseNode');

class OpenposePreprocessorNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        detect_hand: ['BOOLEAN', { default: false }],
        detect_body: ['BOOLEAN', { default: true }],
        detect_face: ['BOOLEAN', { default: false }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'POSE_KEYPOINT'];
  }

  static CATEGORY() {
    return 'image/preprocessors';
  }

  static DESCRIPTION() {
    return 'Detects human poses using OpenPose for ControlNet pose conditioning.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('openpose_preprocessor', inputs);
    return { image: result.image, pose_keypoint: result.pose_keypoint };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = OpenposePreprocessorNode;

/**
 * Face Restore With Model Node
 * Restores faces using GFPGAN or CodeFormer
 */

const BaseNode = require('../base/BaseNode');

class FaceRestoreWithModelNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        face_restore_model: ['FACE_RESTORE_MODEL'],
        fidelity: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.05 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static CATEGORY() {
    return 'image/postprocessing';
  }

  static DESCRIPTION() {
    return 'Restores and enhances faces in images using models like GFPGAN or CodeFormer.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('face_restore', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = FaceRestoreWithModelNode;

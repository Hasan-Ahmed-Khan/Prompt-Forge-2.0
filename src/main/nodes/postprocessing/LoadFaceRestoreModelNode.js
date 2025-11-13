/**
 * Load Face Restore Model Node
 */

const BaseNode = require('../base/BaseNode');

class LoadFaceRestoreModelNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model_name: ['FACE_RESTORE_MODEL_NAME']
      }
    };
  }

  static RETURN_TYPES() {
    return ['FACE_RESTORE_MODEL'];
  }

  static CATEGORY() {
    return 'loaders';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('load_face_restore_model', inputs);
    return { face_restore_model: result.face_restore_model };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoadFaceRestoreModelNode;

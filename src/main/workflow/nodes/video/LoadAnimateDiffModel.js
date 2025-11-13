/**
 * LoadAnimateDiffModel - Load AnimateDiff model for text-to-video generation
 */

const BaseNode = require('../BaseNode');

class LoadAnimateDiffModel extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model_path: ['STRING', { default: '' }],
      },
      optional: {
        motion_module_path: ['STRING', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['ANIMATEDIFF_PIPELINE'];
  }

  static get RETURN_NAMES() {
    return ['pipeline'];
  }

  static get FUNCTION() {
    return 'load_model';
  }

  static get CATEGORY() {
    return 'video/loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load AnimateDiff Model';
  }

  static get DESCRIPTION() {
    return 'Load AnimateDiff model for text-to-video generation';
  }

  async load_model(model_path, motion_module_path = '') {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load AnimateDiff pipeline
    const result = await pythonBridge.sendCommand('load_animatediff_pipeline', {
      model_path,
      motion_module_path: motion_module_path || undefined,
    });

    if (result.status === 'error') {
      throw new Error(`Failed to load AnimateDiff model: ${result.error}`);
    }

    return [result.pipeline_id];
  }
}

module.exports = LoadAnimateDiffModel;

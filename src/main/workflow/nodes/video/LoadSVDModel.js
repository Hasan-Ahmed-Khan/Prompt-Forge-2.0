/**
 * LoadSVDModel - Load Stable Video Diffusion model for image-to-video generation
 */

const BaseNode = require('../BaseNode');

class LoadSVDModel extends BaseNode {
  static INPUT_TYPES() {
    return {
      optional: {
        model_path: ['STRING', { default: 'stabilityai/stable-video-diffusion-img2vid' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['SVD_PIPELINE'];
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
    return 'Load SVD Model';
  }

  static get DESCRIPTION() {
    return 'Load Stable Video Diffusion model for image-to-video generation';
  }

  async load_model(model_path = 'stabilityai/stable-video-diffusion-img2vid') {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load SVD pipeline
    const result = await pythonBridge.sendCommand('load_svd_pipeline', {
      model_path,
    });

    if (result.status === 'error') {
      throw new Error(`Failed to load SVD model: ${result.error}`);
    }

    return [result.pipeline_id];
  }
}

module.exports = LoadSVDModel;

/**
 * CheckpointLoaderSimple - Load Stable Diffusion checkpoint
 */

const BaseNode = require('../BaseNode');

class CheckpointLoaderSimple extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        ckpt_name: ['STRING', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['MODEL', 'CLIP', 'VAE'];
  }

  static get RETURN_NAMES() {
    return ['model', 'clip', 'vae'];
  }

  static get FUNCTION() {
    return 'load_checkpoint';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load Checkpoint';
  }

  static get DESCRIPTION() {
    return 'Load a Stable Diffusion checkpoint file';
  }

  async load_checkpoint(ckpt_name) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Load checkpoint through Python bridge
    const checkpoint = await context.loadModel(ckpt_name, 'checkpoint');

    return [
      checkpoint.model,
      checkpoint.clip,
      checkpoint.vae,
    ];
  }
}

module.exports = CheckpointLoaderSimple;

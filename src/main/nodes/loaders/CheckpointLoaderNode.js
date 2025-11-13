/**
 * Checkpoint Loader Simple Node
 * Loads diffusion model checkpoints
 */

const BaseNode = require('../base/BaseNode');

class CheckpointLoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        ckpt_name: ['CHECKPOINT', { tooltip: 'The name of the checkpoint (model) to load.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MODEL', 'CLIP', 'VAE'];
  }

  static RETURN_NAMES() {
    return ['model', 'clip', 'vae'];
  }

  static FUNCTION() {
    return 'load_checkpoint';
  }

  static CATEGORY() {
    return 'loaders';
  }

  static DESCRIPTION() {
    return 'Loads a diffusion model checkpoint, diffusion models are used to denoise latents.';
  }

  async execute(inputs) {
    const { ckpt_name } = inputs;
    
    if (!ckpt_name) {
      throw new Error('Checkpoint name is required');
    }

    // Call Python bridge to load checkpoint
    const result = await this.pythonBridge.execute('checkpoint_loader_simple', {
      ckpt_name
    });

    return {
      model: result.model,
      clip: result.clip,
      vae: result.vae
    };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CheckpointLoaderNode;

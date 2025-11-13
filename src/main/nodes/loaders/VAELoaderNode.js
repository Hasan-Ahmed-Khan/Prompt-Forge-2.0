/**
 * VAE Loader Node
 * Loads VAE models for encoding/decoding images
 */

const BaseNode = require('../base/BaseNode');

class VAELoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        vae_name: ['VAE_NAME', { tooltip: 'The name of the VAE model to load.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['VAE'];
  }

  static RETURN_NAMES() {
    return ['vae'];
  }

  static FUNCTION() {
    return 'load_vae';
  }

  static CATEGORY() {
    return 'loaders';
  }

  static DESCRIPTION() {
    return 'Loads a VAE model for encoding images to latent space and decoding latents back to images.';
  }

  async execute(inputs) {
    const { vae_name } = inputs;

    if (!vae_name) {
      throw new Error('VAE name is required');
    }

    // Call Python bridge to load VAE
    const result = await this.pythonBridge.execute('vae_loader', {
      vae_name
    });

    return { vae: result.vae };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAELoaderNode;

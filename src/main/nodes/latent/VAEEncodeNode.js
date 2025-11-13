/**
 * VAE Encode Node
 * Encodes pixel images into latent space
 */

const BaseNode = require('../base/BaseNode');

class VAEEncodeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pixels: ['IMAGE', { tooltip: 'The image to encode into latent space.' }],
        vae: ['VAE', { tooltip: 'The VAE model used for encoding.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static RETURN_NAMES() {
    return ['latent'];
  }

  static FUNCTION() {
    return 'encode';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Encodes pixel space images into latent space using a VAE model.';
  }

  async execute(inputs) {
    const { pixels, vae } = inputs;

    if (!pixels) {
      throw new Error('Pixels are required');
    }

    if (!vae) {
      throw new Error('VAE model is required');
    }

    // Call Python bridge to encode image
    const result = await this.pythonBridge.execute('vae_encode', {
      pixels,
      vae
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEEncodeNode;

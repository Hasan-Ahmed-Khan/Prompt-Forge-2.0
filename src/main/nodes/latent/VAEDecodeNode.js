/**
 * VAE Decode Node
 * Decodes latent images back into pixel space
 */

const BaseNode = require('../base/BaseNode');

class VAEDecodeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT', { tooltip: 'The latent to be decoded.' }],
        vae: ['VAE', { tooltip: 'The VAE model used for decoding the latent.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['image'];
  }

  static FUNCTION() {
    return 'decode';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Decodes latent images back into pixel space images.';
  }

  async execute(inputs) {
    const { samples, vae } = inputs;

    if (!samples) {
      throw new Error('Samples are required');
    }

    if (!vae) {
      throw new Error('VAE model is required');
    }

    // Call Python bridge to decode latent
    const result = await this.pythonBridge.execute('vae_decode', {
      samples,
      vae
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEDecodeNode;

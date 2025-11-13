/**
 * VAEDecode - Decode latent to image
 */

const BaseNode = require('../BaseNode');

class VAEDecode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT'],
        vae: ['VAE'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get RETURN_NAMES() {
    return ['image'];
  }

  static get FUNCTION() {
    return 'decode';
  }

  static get CATEGORY() {
    return 'latent';
  }

  static get DISPLAY_NAME() {
    return 'VAE Decode';
  }

  static get DESCRIPTION() {
    return 'Decode latent samples to images using VAE';
  }

  async decode(samples, vae) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    const image = await pythonBridge.vaeDecode({
      samples,
      vae,
    });

    return [image];
  }
}

module.exports = VAEDecode;

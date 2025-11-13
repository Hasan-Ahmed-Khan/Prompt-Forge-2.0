/**
 * VAEEncode - Encode image to latent
 */

const BaseNode = require('../BaseNode');

class VAEEncode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pixels: ['IMAGE'],
        vae: ['VAE'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['LATENT'];
  }

  static get RETURN_NAMES() {
    return ['latent'];
  }

  static get FUNCTION() {
    return 'encode';
  }

  static get CATEGORY() {
    return 'latent';
  }

  static get DISPLAY_NAME() {
    return 'VAE Encode';
  }

  static get DESCRIPTION() {
    return 'Encode images to latent space using VAE';
  }

  async encode(pixels, vae) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    const latent = await pythonBridge.vaeEncode({
      pixels,
      vae,
    });

    return [latent];
  }
}

module.exports = VAEEncode;

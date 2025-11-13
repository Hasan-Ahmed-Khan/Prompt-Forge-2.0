/**
 * ImageToLatent Node - Convert image to latent space for img2img
 * Uses VAE encoder to convert image to latent representation
 */

const BaseNode = require('../BaseNode');

class ImageToLatent extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        vae: ['VAE'],
      },
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static get FUNCTION() {
    return 'encode';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Encode image to latent space using VAE for img2img workflows';
  }

  async encode(image, vae) {
    try {
      // Send to Python for VAE encoding
      const result = await this.context.pythonBridge.sendCommand('vae_encode_image', {
        image,
        vae,
      });

      return [{ samples: result.latent }];
    } catch (error) {
      throw new Error(`Failed to encode image to latent: ${error.message}`);
    }
  }
}

module.exports = ImageToLatent;

/**
 * VAELoader - Load VAE model
 */

const BaseNode = require('../BaseNode');

class VAELoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        vae_name: ['STRING', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['VAE'];
  }

  static get RETURN_NAMES() {
    return ['vae'];
  }

  static get FUNCTION() {
    return 'load_vae';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load VAE';
  }

  static get DESCRIPTION() {
    return 'Load a VAE model';
  }

  async load_vae(vae_name) {
    const context = this.getContext();
    const vae = await context.loadModel(vae_name, 'vae');
    return [vae];
  }
}

module.exports = VAELoader;

/**
 * LatentComposite - Composite two latent images together
 */

const BaseNode = require('../BaseNode');

class LatentComposite extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples_to: ['LATENT'],
        samples_from: ['LATENT'],
        x: ['INT', { default: 0, min: 0, max: 8192, step: 8 }],
        y: ['INT', { default: 0, min: 0, max: 8192, step: 8 }],
        feather: ['INT', { default: 0, min: 0, max: 8192 }],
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
    return 'composite';
  }

  static get CATEGORY() {
    return 'latent';
  }

  static get DISPLAY_NAME() {
    return 'Latent Composite';
  }

  static get DESCRIPTION() {
    return 'Composite two latent images together at specified position';
  }

  async composite(samples_to, samples_from, x, y, feather) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Composite latents through Python bridge
    const result = await pythonBridge.compositeLatent({
      samples_to,
      samples_from,
      x,
      y,
      feather,
    });

    return [result.latent];
  }
}

module.exports = LatentComposite;

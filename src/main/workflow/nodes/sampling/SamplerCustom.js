/**
 * SamplerCustom - Custom sampler with full control over sampling process
 */

const BaseNode = require('../BaseNode');

class SamplerCustom extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        add_noise: ['BOOLEAN', { default: true }],
        noise_seed: ['INT', { default: 0, min: 0, max: 0xffffffffffffffff }],
        cfg: ['FLOAT', { default: 8.0, min: 0.0, max: 100.0, step: 0.1 }],
        positive: ['CONDITIONING'],
        negative: ['CONDITIONING'],
        sampler: ['SAMPLER'],
        sigmas: ['SIGMAS'],
        latent_image: ['LATENT'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['LATENT', 'LATENT'];
  }

  static get RETURN_NAMES() {
    return ['output', 'denoised_output'];
  }

  static get FUNCTION() {
    return 'sample';
  }

  static get CATEGORY() {
    return 'sampling';
  }

  static get DISPLAY_NAME() {
    return 'Sampler Custom';
  }

  static get DESCRIPTION() {
    return 'Custom sampler with full control over the sampling process using custom sigmas';
  }

  async sample(model, add_noise, noise_seed, cfg, positive, negative, sampler, sigmas, latent_image) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Sample through Python bridge
    const result = await pythonBridge.sampleCustom({
      model,
      add_noise,
      noise_seed,
      cfg,
      positive,
      negative,
      sampler,
      sigmas,
      latent_image,
    });

    return [result.output, result.denoised_output];
  }
}

module.exports = SamplerCustom;

/**
 * KSampler - Main sampling node for image generation
 */

const BaseNode = require('../BaseNode');

class KSampler extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        seed: ['INT', { default: 0, min: 0, max: 0xffffffffffffffff }],
        steps: ['INT', { default: 20, min: 1, max: 10000 }],
        cfg: ['FLOAT', { default: 8.0, min: 0.0, max: 100.0, step: 0.1 }],
        sampler_name: [
          ['euler', 'euler_ancestral', 'heun', 'dpm_2', 'dpm_2_ancestral',
           'lms', 'dpm_fast', 'dpm_adaptive', 'dpmpp_2s_ancestral', 'dpmpp_sde',
           'dpmpp_2m', 'dpmpp_2m_sde', 'ddim', 'uni_pc', 'uni_pc_bh2'],
          { default: 'euler' }
        ],
        scheduler: [
          ['normal', 'karras', 'exponential', 'sgm_uniform', 'simple', 'ddim_uniform'],
          { default: 'normal' }
        ],
        positive: ['CONDITIONING'],
        negative: ['CONDITIONING'],
        latent_image: ['LATENT'],
        denoise: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01 }],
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
    return 'sample';
  }

  static get CATEGORY() {
    return 'sampling';
  }

  static get DISPLAY_NAME() {
    return 'KSampler';
  }

  static get DESCRIPTION() {
    return 'Sample latent images using various samplers and schedulers';
  }

  async sample(model, seed, steps, cfg, sampler_name, scheduler, positive, negative, latent_image, denoise) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Sample through Python bridge
    const result = await pythonBridge.sample({
      model,
      seed,
      steps,
      cfg,
      sampler_name,
      scheduler,
      positive,
      negative,
      latent_image,
      denoise,
    });

    return [result.latent];
  }
}

module.exports = KSampler;

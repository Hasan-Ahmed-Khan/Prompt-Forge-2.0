/**
 * KSamplerAdvanced - Advanced sampling node with more control
 */

const BaseNode = require('../BaseNode');

class KSamplerAdvanced extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        add_noise: [['enable', 'disable'], { default: 'enable' }],
        noise_seed: ['INT', { default: 0, min: 0, max: 0xffffffffffffffff }],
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
        start_at_step: ['INT', { default: 0, min: 0, max: 10000 }],
        end_at_step: ['INT', { default: 10000, min: 0, max: 10000 }],
        return_with_leftover_noise: [['disable', 'enable'], { default: 'disable' }],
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
    return 'KSampler (Advanced)';
  }

  static get DESCRIPTION() {
    return 'Advanced sampling with control over noise, step range, and leftover noise';
  }

  async sample(model, add_noise, noise_seed, steps, cfg, sampler_name, scheduler, positive, negative, latent_image, start_at_step, end_at_step, return_with_leftover_noise) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Sample through Python bridge
    const result = await pythonBridge.sampleAdvanced({
      model,
      add_noise: add_noise === 'enable',
      noise_seed,
      steps,
      cfg,
      sampler_name,
      scheduler,
      positive,
      negative,
      latent_image,
      start_at_step,
      end_at_step,
      return_with_leftover_noise: return_with_leftover_noise === 'enable',
    });

    return [result.latent];
  }
}

module.exports = KSamplerAdvanced;

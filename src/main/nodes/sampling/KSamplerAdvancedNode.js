/**
 * KSampler Advanced Node
 * Advanced sampling node with more control options
 */

const BaseNode = require('../base/BaseNode');

class KSamplerAdvancedNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL', { tooltip: 'The model used for denoising.' }],
        add_noise: [['enable', 'disable'], { tooltip: 'Whether to add noise to the latent.' }],
        noise_seed: ['INT', { 
          default: 0, 
          min: 0, 
          max: 0xffffffffffffffff, 
          control_after_generate: true,
          tooltip: 'The random seed for noise generation.' 
        }],
        steps: ['INT', { 
          default: 20, 
          min: 1, 
          max: 10000,
          tooltip: 'Total number of sampling steps.' 
        }],
        cfg: ['FLOAT', { 
          default: 8.0, 
          min: 0.0, 
          max: 100.0, 
          step: 0.1, 
          round: 0.01,
          tooltip: 'Classifier-Free Guidance scale.' 
        }],
        sampler_name: ['SAMPLER', { tooltip: 'The sampling algorithm to use.' }],
        scheduler: ['SCHEDULER', { tooltip: 'The noise scheduler to use.' }],
        positive: ['CONDITIONING', { tooltip: 'Positive conditioning.' }],
        negative: ['CONDITIONING', { tooltip: 'Negative conditioning.' }],
        latent_image: ['LATENT', { tooltip: 'The latent image to denoise.' }],
        start_at_step: ['INT', { 
          default: 0, 
          min: 0, 
          max: 10000,
          tooltip: 'Step to start sampling at.' 
        }],
        end_at_step: ['INT', { 
          default: 10000, 
          min: 0, 
          max: 10000,
          tooltip: 'Step to end sampling at.' 
        }],
        return_with_leftover_noise: [['disable', 'enable'], { 
          tooltip: 'Whether to return the latent with remaining noise (useful for chaining samplers).' 
        }]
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
    return 'sample';
  }

  static CATEGORY() {
    return 'sampling';
  }

  static DESCRIPTION() {
    return 'Advanced sampler with control over noise addition, step range, and leftover noise for multi-stage sampling.';
  }

  async execute(inputs) {
    const {
      model,
      add_noise,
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
      return_with_leftover_noise,
      denoise = 1.0
    } = inputs;

    // Validate inputs
    if (!model) throw new Error('Model is required');
    if (!positive) throw new Error('Positive conditioning is required');
    if (!negative) throw new Error('Negative conditioning is required');
    if (!latent_image) throw new Error('Latent image is required');

    const force_full_denoise = return_with_leftover_noise === 'enable' ? false : true;
    const disable_noise = add_noise === 'disable';

    // Call Python bridge to perform advanced sampling
    const result = await this.pythonBridge.execute('ksampler_advanced', {
      model,
      noise_seed,
      steps,
      cfg,
      sampler_name,
      scheduler,
      positive,
      negative,
      latent_image,
      denoise,
      disable_noise,
      start_step: start_at_step,
      last_step: end_at_step,
      force_full_denoise
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = KSamplerAdvancedNode;

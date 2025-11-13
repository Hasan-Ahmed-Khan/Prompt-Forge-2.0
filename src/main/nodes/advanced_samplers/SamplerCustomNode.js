/**
 * Sampler Custom Node
 * Custom sampler with advanced control
 * Source: ComfyUI-master/comfy_extras/nodes_advanced_samplers.py
 */

const BaseNode = require('../base/BaseNode');

class SamplerCustomNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL', { tooltip: 'The model to use for sampling.' }],
        add_noise: [['enable', 'disable'], { tooltip: 'Whether to add noise.' }],
        noise_seed: ['INT', { default: 0, min: 0, max: 0xffffffffffffffff }],
        cfg: ['FLOAT', { default: 8.0, min: 0.0, max: 100.0, step: 0.1 }],
        positive: ['CONDITIONING', { tooltip: 'Positive conditioning.' }],
        negative: ['CONDITIONING', { tooltip: 'Negative conditioning.' }],
        sampler: ['SAMPLER', { tooltip: 'The sampler to use.' }],
        sigmas: ['SIGMAS', { tooltip: 'The noise schedule sigmas.' }],
        latent_image: ['LATENT', { tooltip: 'The latent to denoise.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT', 'LATENT'];
  }

  static RETURN_NAMES() {
    return ['output', 'denoised_output'];
  }

  static FUNCTION() {
    return 'sample';
  }

  static CATEGORY() {
    return 'sampling/custom_sampling';
  }

  static DESCRIPTION() {
    return 'Custom sampler with full control over the sampling process including noise schedule.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('sampler_custom', inputs);
    return { output: result.output, denoised_output: result.denoised_output };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = SamplerCustomNode;

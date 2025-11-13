/**
 * KSampler Node
 * Main sampling node for image generation
 */

const BaseNode = require('../base/BaseNode');

class KSamplerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL', { tooltip: 'The model used for denoising the input latent.' }],
        seed: ['INT', { 
          default: 0, 
          min: 0, 
          max: 0xffffffffffffffff, 
          control_after_generate: true,
          tooltip: 'The random seed used for creating the noise.' 
        }],
        steps: ['INT', { 
          default: 20, 
          min: 1, 
          max: 10000, 
          tooltip: 'The number of steps used in the denoising process.' 
        }],
        cfg: ['FLOAT', { 
          default: 8.0, 
          min: 0.0, 
          max: 100.0, 
          step: 0.1, 
          round: 0.01,
          tooltip: 'The Classifier-Free Guidance scale balances creativity and adherence to the prompt. Higher values result in images more closely matching the prompt however too high values will negatively impact quality.' 
        }],
        sampler_name: ['SAMPLER', { tooltip: 'The algorithm used when sampling, this can affect the quality, speed, and style of the generated output.' }],
        scheduler: ['SCHEDULER', { tooltip: 'The scheduler controls how noise is gradually removed to form the image.' }],
        positive: ['CONDITIONING', { tooltip: 'The conditioning describing the attributes you want to include in the image.' }],
        negative: ['CONDITIONING', { tooltip: 'The conditioning describing the attributes you want to exclude from the image.' }],
        latent_image: ['LATENT', { tooltip: 'The latent image to denoise.' }],
        denoise: ['FLOAT', { 
          default: 1.0, 
          min: 0.0, 
          max: 1.0, 
          step: 0.01, 
          tooltip: 'The amount of denoising applied, lower values will maintain the structure of the initial image allowing for image to image sampling.' 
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
    return 'Uses the provided model, positive and negative conditioning to denoise the latent image.';
  }

  async execute(inputs) {
    const {
      model,
      seed,
      steps,
      cfg,
      sampler_name,
      scheduler,
      positive,
      negative,
      latent_image,
      denoise
    } = inputs;

    // Validate inputs
    if (!model) throw new Error('Model is required');
    if (!positive) throw new Error('Positive conditioning is required');
    if (!negative) throw new Error('Negative conditioning is required');
    if (!latent_image) throw new Error('Latent image is required');

    // Call Python bridge to perform sampling
    const result = await this.pythonBridge.execute('ksampler', {
      model,
      seed,
      steps,
      cfg,
      sampler_name,
      scheduler,
      positive,
      negative,
      latent_image,
      denoise
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = KSamplerNode;

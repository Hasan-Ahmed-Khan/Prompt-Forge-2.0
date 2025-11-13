/**
 * Sampling Node Definitions
 * Nodes for sampling and generation
 */

export const samplingNodes = {
  KSampler: {
    name: 'KSampler',
    category: 'sampling',
    color: '#8e44ad',
    description: 'Sample latent images using various schedulers',
    inputs: [
      { id: 'model', name: 'model', type: 'MODEL' },
      { id: 'positive', name: 'positive', type: 'CONDITIONING' },
      { id: 'negative', name: 'negative', type: 'CONDITIONING' },
      { id: 'latent_image', name: 'latent_image', type: 'LATENT' },
    ],
    outputs: [
      { id: 'latent', name: 'LATENT', type: 'LATENT' },
    ],
    properties: [
      {
        id: 'seed',
        name: 'Seed',
        type: 'seed',
        value: 0,
      },
      {
        id: 'steps',
        name: 'Steps',
        type: 'int',
        value: 20,
        min: 1,
        max: 150,
      },
      {
        id: 'cfg',
        name: 'CFG',
        type: 'float',
        value: 7.0,
        min: 0.0,
        max: 30.0,
        step: 0.5,
      },
      {
        id: 'sampler_name',
        name: 'Sampler',
        type: 'select',
        value: 'euler',
        options: ['euler', 'euler_ancestral', 'heun', 'dpm_2', 'dpm_2_ancestral', 'lms', 'dpm_fast', 'dpm_adaptive', 'dpmpp_2s_ancestral', 'dpmpp_sde', 'dpmpp_2m', 'ddim', 'uni_pc'],
      },
      {
        id: 'scheduler',
        name: 'Scheduler',
        type: 'select',
        value: 'normal',
        options: ['normal', 'karras', 'exponential', 'simple', 'ddim_uniform'],
      },
      {
        id: 'denoise',
        name: 'Denoise',
        type: 'float',
        value: 1.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
    ],
  },

  KSamplerAdvanced: {
    name: 'KSampler (Advanced)',
    category: 'sampling',
    color: '#8e44ad',
    description: 'Advanced sampler with more control',
    inputs: [
      { id: 'model', name: 'model', type: 'MODEL' },
      { id: 'positive', name: 'positive', type: 'CONDITIONING' },
      { id: 'negative', name: 'negative', type: 'CONDITIONING' },
      { id: 'latent_image', name: 'latent_image', type: 'LATENT' },
    ],
    outputs: [
      { id: 'latent', name: 'LATENT', type: 'LATENT' },
    ],
    properties: [
      {
        id: 'add_noise',
        name: 'Add Noise',
        type: 'boolean',
        value: true,
      },
      {
        id: 'noise_seed',
        name: 'Noise Seed',
        type: 'seed',
        value: 0,
      },
      {
        id: 'steps',
        name: 'Steps',
        type: 'int',
        value: 20,
        min: 1,
        max: 150,
      },
      {
        id: 'cfg',
        name: 'CFG',
        type: 'float',
        value: 7.0,
        min: 0.0,
        max: 30.0,
        step: 0.5,
      },
      {
        id: 'sampler_name',
        name: 'Sampler',
        type: 'select',
        value: 'euler',
        options: ['euler', 'euler_ancestral', 'heun', 'dpm_2', 'dpmpp_2m', 'ddim'],
      },
      {
        id: 'scheduler',
        name: 'Scheduler',
        type: 'select',
        value: 'normal',
        options: ['normal', 'karras', 'exponential'],
      },
      {
        id: 'start_at_step',
        name: 'Start at Step',
        type: 'int',
        value: 0,
        min: 0,
        max: 150,
      },
      {
        id: 'end_at_step',
        name: 'End at Step',
        type: 'int',
        value: 20,
        min: 0,
        max: 150,
      },
      {
        id: 'return_with_leftover_noise',
        name: 'Return with Leftover Noise',
        type: 'boolean',
        value: false,
      },
    ],
  },
};

/**
 * SGM Uniform Scheduler Node
 * Implements SGM (Score-based Generative Models) uniform noise scheduling
 */

const BaseNode = require('../base/BaseNode');

class SGMUniformSchedulerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        steps: ['INT', { default: 20, min: 1, max: 10000, tooltip: 'Number of sampling steps' }],
        denoise: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01, tooltip: 'Amount of denoising' }]
      }
    };
  }

  static RETURN_TYPES = ['SIGMAS'];
  static RETURN_NAMES = ['sigmas'];
  static FUNCTION = 'get_sigmas';
  static CATEGORY = 'sampling/schedulers';

  static DESCRIPTION() {
    return 'Creates an SGM (Score-based Generative Models) uniform noise schedule with evenly spaced sigma values.';
  }

  async execute(inputs) {
    const { steps, denoise } = inputs;

    if (steps < 1) {
      throw new Error('Steps must be at least 1');
    }
    if (denoise < 0 || denoise > 1) {
      throw new Error('Denoise must be between 0 and 1');
    }

    try {
      // SGM uniform scheduler generates evenly spaced sigma values
      const sigmas = this.generateSGMUniformSigmas(steps, denoise);
      return { sigmas };
    } catch (error) {
      throw new Error(`SGM Uniform scheduler failed: ${error.message}`);
    }
  }

  generateSGMUniformSigmas(steps, denoise) {
    // Uniform spacing in linear space
    const sigmas = [];
    const sigma_max = 14.6146;
    const sigma_min = 0.0292;
    
    const total_steps = Math.floor(steps * denoise);
    
    for (let i = 0; i <= total_steps; i++) {
      const t = i / total_steps;
      const sigma = sigma_max * (1 - t) + sigma_min * t;
      sigmas.push(sigma);
    }
    
    return sigmas;
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = SGMUniformSchedulerNode;

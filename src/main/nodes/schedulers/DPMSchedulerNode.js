/**
 * DPM Scheduler Node
 * Implements DPM (Diffusion Probabilistic Models) noise scheduling
 */

const BaseNode = require('../base/BaseNode');

class DPMSchedulerNode extends BaseNode {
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
    return 'Creates a DPM (Diffusion Probabilistic Models) noise schedule with linear spacing in log space.';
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
      // DPM scheduler generates sigma values for noise scheduling
      const sigmas = this.generateDPMSigmas(steps, denoise);
      return { sigmas };
    } catch (error) {
      throw new Error(`DPM scheduler failed: ${error.message}`);
    }
  }

  generateDPMSigmas(steps, denoise) {
    // DPM scheduling: linear in log space
    const sigmas = [];
    const sigma_max = 14.6146;
    const sigma_min = 0.0292;
    
    const total_steps = Math.floor(steps * denoise);
    
    for (let i = 0; i <= total_steps; i++) {
      const t = i / total_steps;
      const log_sigma = Math.log(sigma_max) * (1 - t) + Math.log(sigma_min) * t;
      sigmas.push(Math.exp(log_sigma));
    }
    
    return sigmas;
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = DPMSchedulerNode;

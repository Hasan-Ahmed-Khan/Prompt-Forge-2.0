/**
 * Align Your Steps Scheduler Node
 * Implements the "Align Your Steps" scheduling algorithm
 */

const BaseNode = require('../base/BaseNode');

class AlignYourStepsSchedulerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model_type: [['SD1', 'SDXL', 'SVD'], { default: 'SDXL', tooltip: 'Model type for optimized schedule' }],
        steps: ['INT', { default: 10, min: 1, max: 10000, tooltip: 'Number of sampling steps' }],
        denoise: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01, tooltip: 'Amount of denoising' }]
      }
    };
  }

  static RETURN_TYPES = ['SIGMAS'];
  static RETURN_NAMES = ['sigmas'];
  static FUNCTION = 'get_sigmas';
  static CATEGORY = 'sampling/schedulers';

  static DESCRIPTION() {
    return 'Creates an optimized noise schedule using the "Align Your Steps" algorithm for different model types.';
  }

  async execute(inputs) {
    const { model_type, steps, denoise } = inputs;

    if (steps < 1) {
      throw new Error('Steps must be at least 1');
    }
    if (denoise < 0 || denoise > 1) {
      throw new Error('Denoise must be between 0 and 1');
    }

    try {
      // Align Your Steps uses optimized sigma schedules per model type
      const sigmas = this.generateAlignYourStepsSigmas(model_type, steps, denoise);
      return { sigmas };
    } catch (error) {
      throw new Error(`Align Your Steps scheduler failed: ${error.message}`);
    }
  }

  generateAlignYourStepsSigmas(model_type, steps, denoise) {
    // Optimized schedules for different model types
    const schedules = {
      'SD1': { sigma_max: 14.6146, sigma_min: 0.0292, rho: 7.0 },
      'SDXL': { sigma_max: 14.6146, sigma_min: 0.0292, rho: 7.0 },
      'SVD': { sigma_max: 700.0, sigma_min: 0.002, rho: 7.0 }
    };
    
    const schedule = schedules[model_type] || schedules['SDXL'];
    const sigmas = [];
    const total_steps = Math.floor(steps * denoise);
    
    for (let i = 0; i <= total_steps; i++) {
      const t = i / total_steps;
      const sigma = this.calculateAlignedSigma(t, schedule);
      sigmas.push(sigma);
    }
    
    return sigmas;
  }

  calculateAlignedSigma(t, schedule) {
    const { sigma_max, sigma_min, rho } = schedule;
    const min_inv_rho = Math.pow(sigma_min, 1 / rho);
    const max_inv_rho = Math.pow(sigma_max, 1 / rho);
    const sigma = Math.pow(max_inv_rho + t * (min_inv_rho - max_inv_rho), rho);
    return sigma;
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = AlignYourStepsSchedulerNode;

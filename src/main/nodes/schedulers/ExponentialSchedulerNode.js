/**
 * Exponential Scheduler Node
 */

const BaseNode = require('../base/BaseNode');

class ExponentialSchedulerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        steps: ['INT', { default: 20, min: 1, max: 10000, tooltip: 'Number of sampling steps' }],
        sigma_max: ['FLOAT', { default: 14.614642, min: 0.0, max: 5000.0, step: 0.01, tooltip: 'Maximum noise level' }],
        sigma_min: ['FLOAT', { default: 0.0291675, min: 0.0, max: 5000.0, step: 0.01, tooltip: 'Minimum noise level' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['SIGMAS'];
  }

  static RETURN_NAMES() {
    return ['sigmas'];
  }

  static FUNCTION() {
    return 'get_sigmas';
  }

  static CATEGORY() {
    return 'sampling/schedulers';
  }

  static DESCRIPTION() {
    return 'Creates an exponential noise schedule for sampling.';
  }

  async execute(inputs) {
    const { steps, sigma_max, sigma_min } = inputs;

    if (!this.pythonBridge) {
      throw new Error('Python bridge not initialized');
    }
    if (steps < 1) {
      throw new Error('Steps must be at least 1');
    }

    try {
      const result = await this.pythonBridge.execute('exponential_scheduler', inputs);
      return { sigmas: result.sigmas };
    } catch (error) {
      throw new Error(`Exponential scheduler failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ExponentialSchedulerNode;

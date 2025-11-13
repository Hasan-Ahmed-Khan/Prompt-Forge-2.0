/**
 * Basic Scheduler Node
 * Standard noise scheduler for sampling
 */

const BaseNode = require('../base/BaseNode');

class BasicSchedulerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL', { tooltip: 'The model to get the scheduler for.' }],
        scheduler: ['SCHEDULER', { tooltip: 'The scheduler algorithm to use.' }],
        steps: ['INT', { default: 20, min: 1, max: 10000, tooltip: 'Number of sampling steps.' }],
        denoise: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01, tooltip: 'Amount of denoising to apply.' }]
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
    return 'Creates a noise schedule (sigmas) for the sampling process.';
  }

  async execute(inputs) {
    const { model, scheduler, steps, denoise } = inputs;

    if (!model) throw new Error('Model is required');
    if (!scheduler) throw new Error('Scheduler is required');

    const result = await this.pythonBridge.execute('basic_scheduler', {
      model,
      scheduler,
      steps,
      denoise
    });

    return { sigmas: result.sigmas };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = BasicSchedulerNode;

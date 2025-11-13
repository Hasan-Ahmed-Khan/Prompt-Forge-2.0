/**
 * Simple Scheduler Node
 * Simple uniform noise scheduling
 * Based on ComfyUI's simple_scheduler
 */

const BaseNode = require('../base/BaseNode');

class SimpleScheduler extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ["MODEL", { tooltip: "Model to get sigma range from" }],
        steps: ["INT", { default: 20, min: 1, max: 10000, tooltip: "Number of sampling steps" }]
      }
    };
  }

  static RETURN_TYPES = ["SIGMAS"];
  static RETURN_NAMES = ["sigmas"];
  static CATEGORY = "sampling/custom_sampling/schedulers";
  static FUNCTION = "get_sigmas";

  static DESCRIPTION() {
    return "Creates a simple uniform noise schedule based on the model's sigma range.";
  }

  async execute(inputs) {
    const { model, steps } = inputs;

    if (!model) {
      throw new Error('Model is required');
    }
    if (steps < 1) {
      throw new Error('Steps must be at least 1');
    }

    try {
      // Use Python bridge for simple scheduler
      const result = await this.pythonBridge.execute('simple_scheduler', {
        model,
        steps
      });

      return { sigmas: result.sigmas };
    } catch (error) {
      throw new Error(`Simple scheduler failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = SimpleScheduler;

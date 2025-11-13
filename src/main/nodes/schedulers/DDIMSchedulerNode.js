/**
 * DDIM Scheduler Node
 * DDIM (Denoising Diffusion Implicit Models) noise scheduling
 * Based on ComfyUI's ddim_scheduler
 */

const BaseNode = require('../base/BaseNode');

class DDIMScheduler extends BaseNode {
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
    return "Creates a DDIM (Denoising Diffusion Implicit Models) noise schedule with evenly spaced timesteps.";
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
      // Use Python bridge for DDIM scheduler
      const result = await this.pythonBridge.execute('ddim_scheduler', {
        model,
        steps
      });

      return { sigmas: result.sigmas };
    } catch (error) {
      throw new Error(`DDIM scheduler failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = DDIMScheduler;

/**
 * ControlNet Loader Node
 * Loads ControlNet models for guided image generation
 */

const BaseNode = require('../base/BaseNode');

class ControlNetLoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        control_net_name: ['CONTROLNET', { tooltip: 'The name of the ControlNet model to load.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONTROL_NET'];
  }

  static RETURN_NAMES() {
    return ['control_net'];
  }

  static FUNCTION() {
    return 'load_controlnet';
  }

  static CATEGORY() {
    return 'loaders';
  }

  static DESCRIPTION() {
    return 'Loads a ControlNet model for guided image generation using control images like edges, depth maps, or poses.';
  }

  async execute(inputs) {
    const { control_net_name } = inputs;

    if (!control_net_name) {
      throw new Error('ControlNet name is required');
    }

    // Call Python bridge to load ControlNet
    const result = await this.pythonBridge.execute('controlnet_loader', {
      control_net_name
    });

    if (!result.control_net) {
      throw new Error('ERROR: controlnet file is invalid and does not contain a valid controlnet model.');
    }

    return { control_net: result.control_net };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ControlNetLoaderNode;

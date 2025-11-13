/**
 * Differential ControlNet Loader Node
 * Loads differential ControlNet models
 * Source: ComfyUI controlnet nodes
 */

const BaseNode = require('../base/BaseNode');

class DiffControlNetLoaderNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        model: ['MODEL'],
        control_net_name: ['CONTROLNET', { tooltip: 'The name of the differential ControlNet model to load.' }]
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
    return 'Loads a differential ControlNet model that works with specific model architectures.';
  }

  async execute(inputs) {
    const { model, control_net_name } = inputs;

    if (!control_net_name) {
      throw new Error('ControlNet name is required');
    }

    const result = await this.pythonBridge.execute('diff_controlnet_loader', {
      model,
      control_net_name
    });

    return { control_net: result.control_net };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = DiffControlNetLoaderNode;

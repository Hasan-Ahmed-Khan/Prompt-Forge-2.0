/**
 * ControlNet Apply Node
 * Applies ControlNet to conditioning
 * Source: ComfyUI-master/nodes.py
 */

const BaseNode = require('../base/BaseNode');

class ControlNetApplyNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: ['CONDITIONING'],
        control_net: ['CONTROL_NET'],
        image: ['IMAGE'],
        strength: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static FUNCTION() {
    return 'apply_controlnet';
  }

  static CATEGORY() {
    return 'conditioning/controlnet';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('controlnet_apply', inputs);
    return { conditioning: result.conditioning };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ControlNetApplyNode;

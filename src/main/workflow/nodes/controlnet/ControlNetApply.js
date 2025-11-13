/**
 * ControlNetApply - Apply ControlNet to conditioning
 */

const BaseNode = require('../BaseNode');

class ControlNetApply extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: ['CONDITIONING'],
        control_net: ['CONTROL_NET'],
        image: ['IMAGE'],
        strength: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static get RETURN_NAMES() {
    return ['conditioning'];
  }

  static get FUNCTION() {
    return 'apply_controlnet';
  }

  static get CATEGORY() {
    return 'conditioning';
  }

  static get DISPLAY_NAME() {
    return 'Apply ControlNet';
  }

  static get DESCRIPTION() {
    return 'Apply ControlNet guidance to conditioning';
  }

  async apply_controlnet(conditioning, control_net, image, strength) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    const result = await pythonBridge.applyControlNet({
      conditioning,
      control_net,
      image,
      strength,
    });

    return [result];
  }
}

module.exports = ControlNetApply;

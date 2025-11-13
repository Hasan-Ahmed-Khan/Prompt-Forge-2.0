/**
 * ControlNetApplyAdvanced - Apply ControlNet with advanced options
 */

const BaseNode = require('../BaseNode');

class ControlNetApplyAdvanced extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        positive: ['CONDITIONING'],
        negative: ['CONDITIONING'],
        control_net: ['CONTROL_NET'],
        image: ['IMAGE'],
        strength: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }],
        start_percent: ['FLOAT', { default: 0.0, min: 0.0, max: 1.0, step: 0.001 }],
        end_percent: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.001 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['CONDITIONING', 'CONDITIONING'];
  }

  static get RETURN_NAMES() {
    return ['positive', 'negative'];
  }

  static get FUNCTION() {
    return 'apply_controlnet';
  }

  static get CATEGORY() {
    return 'controlnet';
  }

  static get DISPLAY_NAME() {
    return 'Apply ControlNet (Advanced)';
  }

  static get DESCRIPTION() {
    return 'Apply ControlNet to conditioning with advanced control over strength and timing';
  }

  async apply_controlnet(positive, negative, control_net, image, strength, start_percent, end_percent) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Apply ControlNet through Python bridge
    const result = await pythonBridge.applyControlNet({
      positive,
      negative,
      control_net,
      image,
      strength,
      start_percent,
      end_percent,
    });

    return [result.positive, result.negative];
  }
}

module.exports = ControlNetApplyAdvanced;

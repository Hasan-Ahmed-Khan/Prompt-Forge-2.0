/**
 * ConditioningAverage - Average two conditioning inputs
 */

const BaseNode = require('../BaseNode');

class ConditioningAverage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_to: ['CONDITIONING'],
        conditioning_from: ['CONDITIONING'],
        conditioning_to_strength: ['FLOAT', { default: 1.0, min: 0.0, max: 1.0, step: 0.01 }],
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
    return 'average';
  }

  static get CATEGORY() {
    return 'conditioning';
  }

  static get DISPLAY_NAME() {
    return 'Conditioning (Average)';
  }

  static get DESCRIPTION() {
    return 'Average two conditioning inputs with adjustable strength';
  }

  async average(conditioning_to, conditioning_from, conditioning_to_strength) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Average conditioning through Python bridge
    const result = await pythonBridge.averageConditioning({
      conditioning_to,
      conditioning_from,
      conditioning_to_strength,
    });

    return [result.conditioning];
  }
}

module.exports = ConditioningAverage;

/**
 * ConditioningCombine - Combine multiple conditioning inputs
 */

const BaseNode = require('../BaseNode');

class ConditioningCombine extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_1: ['CONDITIONING'],
        conditioning_2: ['CONDITIONING'],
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
    return 'combine';
  }

  static get CATEGORY() {
    return 'conditioning';
  }

  static get DISPLAY_NAME() {
    return 'Conditioning (Combine)';
  }

  static get DESCRIPTION() {
    return 'Combine two conditioning inputs';
  }

  async combine(conditioning_1, conditioning_2) {
    // Combine conditioning arrays
    const combined = [...conditioning_1, ...conditioning_2];
    return [combined];
  }
}

module.exports = ConditioningCombine;

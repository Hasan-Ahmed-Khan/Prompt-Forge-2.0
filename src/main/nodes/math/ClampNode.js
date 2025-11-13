/**
 * Clamp Node
 * Clamps a value between min and max
 * Fully functional - no dependencies
 */

class Clamp {
  static INPUT_TYPES() {
    return {
      required: {
        value: ["FLOAT", { default: 0.0 }],
        min: ["FLOAT", { default: 0.0 }],
        max: ["FLOAT", { default: 1.0 }]
      }
    };
  }

  static RETURN_TYPES = ["FLOAT"];
  static FUNCTION = "clamp";
  static CATEGORY = "math/utility";

  clamp(value, min, max) {
    const result = Math.max(min, Math.min(max, value));
    return [result];
  }
}

module.exports = Clamp;

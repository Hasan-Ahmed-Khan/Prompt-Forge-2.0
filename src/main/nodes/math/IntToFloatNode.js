/**
 * Int To Float Node
 * Converts integer to float
 * Fully functional - no dependencies
 */

class IntToFloat {
  static INPUT_TYPES() {
    return {
      required: {
        int: ["INT", { default: 0 }]
      }
    };
  }

  static RETURN_TYPES = ["FLOAT"];
  static FUNCTION = "convert";
  static CATEGORY = "math/conversion";

  convert(int) {
    return [parseFloat(int)];
  }
}

module.exports = IntToFloat;

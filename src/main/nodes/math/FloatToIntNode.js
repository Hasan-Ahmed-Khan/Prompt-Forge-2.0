/**
 * Float To Int Node
 * Converts float to integer with rounding options
 * Fully functional - no dependencies
 */

class FloatToInt {
  static INPUT_TYPES() {
    return {
      required: {
        float: ["FLOAT", { default: 0.0 }],
        rounding: [["floor", "ceil", "round"], { default: "round" }]
      }
    };
  }

  static RETURN_TYPES = ["INT"];
  static FUNCTION = "convert";
  static CATEGORY = "math/conversion";

  convert(float, rounding) {
    let result;
    
    switch (rounding) {
      case "floor":
        result = Math.floor(float);
        break;
      case "ceil":
        result = Math.ceil(float);
        break;
      case "round":
      default:
        result = Math.round(float);
        break;
    }
    
    return [result];
  }
}

module.exports = FloatToInt;

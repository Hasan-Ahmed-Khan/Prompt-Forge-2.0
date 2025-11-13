/**
 * Compare Node
 * Compares two values
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class Compare extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        a: ["FLOAT", { default: 0.0, tooltip: "First value to compare" }],
        b: ["FLOAT", { default: 0.0, tooltip: "Second value to compare" }],
        comparison: [["equal", "not_equal", "less_than", "less_or_equal", "greater_than", "greater_or_equal"], { default: "equal", tooltip: "Comparison operation" }]
      }
    };
  }

  static RETURN_TYPES = ["BOOLEAN"];
  static RETURN_NAMES = ["result"];
  static FUNCTION = "compare";
  static CATEGORY = "math/comparison";

  static DESCRIPTION() {
    return "Compares two numeric values using various comparison operators.";
  }

  async compare(inputs) {
    const { a, b, comparison } = inputs;

    // Validate inputs
    if (typeof a !== 'number' || isNaN(a)) {
      throw new Error('Input "a" must be a valid number');
    }
    if (typeof b !== 'number' || isNaN(b)) {
      throw new Error('Input "b" must be a valid number');
    }

    let result;
    
    switch (comparison) {
      case "equal":
        result = Math.abs(a - b) < 0.0001; // Float comparison with epsilon
        break;
      case "not_equal":
        result = Math.abs(a - b) >= 0.0001;
        break;
      case "less_than":
        result = a < b;
        break;
      case "less_or_equal":
        result = a <= b;
        break;
      case "greater_than":
        result = a > b;
        break;
      case "greater_or_equal":
        result = a >= b;
        break;
      default:
        throw new Error(`Unknown comparison: ${comparison}`);
    }
    
    return { result };
  }
}

module.exports = Compare;

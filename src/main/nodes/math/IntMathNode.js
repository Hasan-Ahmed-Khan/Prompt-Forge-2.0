/**
 * Int Math Node
 * Performs integer math operations
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class IntMath extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        a: ["INT", { default: 0, min: -0xffffffffffffffff, max: 0xffffffffffffffff, tooltip: "First operand" }],
        b: ["INT", { default: 0, min: -0xffffffffffffffff, max: 0xffffffffffffffff, tooltip: "Second operand" }],
        operation: [["add", "subtract", "multiply", "divide", "modulo", "power"], { default: "add", tooltip: "Mathematical operation to perform" }]
      }
    };
  }

  static RETURN_TYPES = ["INT"];
  static RETURN_NAMES = ["result"];
  static FUNCTION = "calculate";
  static CATEGORY = "math/integer";

  static DESCRIPTION() {
    return "Performs integer mathematical operations: add, subtract, multiply, divide, modulo, or power.";
  }

  async calculate(inputs) {
    const { a, b, operation } = inputs;

    // Validate inputs
    if (typeof a !== 'number' || isNaN(a)) {
      throw new Error('Input "a" must be a valid number');
    }
    if (typeof b !== 'number' || isNaN(b)) {
      throw new Error('Input "b" must be a valid number');
    }

    let result;
    
    switch (operation) {
      case "add":
        result = a + b;
        break;
      case "subtract":
        result = a - b;
        break;
      case "multiply":
        result = a * b;
        break;
      case "divide":
        if (b === 0) {
          throw new Error('Division by zero is not allowed');
        }
        result = Math.floor(a / b);
        break;
      case "modulo":
        if (b === 0) {
          throw new Error('Modulo by zero is not allowed');
        }
        result = a % b;
        break;
      case "power":
        result = Math.pow(a, b);
        // Check for overflow
        if (!isFinite(result)) {
          throw new Error('Power operation resulted in overflow');
        }
        break;
      default:
        throw new Error(`Unknown operation: ${operation}`);
    }
    
    // Ensure result is an integer
    result = Math.floor(result);
    
    // Check for NaN
    if (isNaN(result)) {
      throw new Error('Operation resulted in NaN');
    }
    
    return { result };
  }
}

module.exports = IntMath;

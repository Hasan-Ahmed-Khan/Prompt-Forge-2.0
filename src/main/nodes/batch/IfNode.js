/**
 * If Node
 * Conditional branching
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class If extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        condition: ["BOOLEAN", { tooltip: "Boolean condition to evaluate" }],
        if_true: ["*", { tooltip: "Value to return if condition is true" }],
        if_false: ["*", { tooltip: "Value to return if condition is false" }]
      }
    };
  }

  static RETURN_TYPES = ["*"];
  static RETURN_NAMES = ["output"];
  static FUNCTION = "branch";
  static CATEGORY = "logic/conditional";

  static DESCRIPTION() {
    return "Returns one of two values based on a boolean condition.";
  }

  async branch(inputs) {
    const { condition, if_true, if_false } = inputs;

    // Validate condition is boolean
    if (typeof condition !== 'boolean') {
      throw new Error(`Condition must be a boolean value, got ${typeof condition}`);
    }

    return { output: condition ? if_true : if_false };
  }
}

module.exports = If;

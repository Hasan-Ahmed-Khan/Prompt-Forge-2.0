/**
 * Switch Node
 * Selects one of multiple inputs based on index
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class Switch extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        select: ["INT", { default: 0, min: 0, max: 4, tooltip: "Index of input to select (0-4)" }],
        input_0: ["*", { tooltip: "Input option 0" }],
        input_1: ["*", { tooltip: "Input option 1" }],
        input_2: ["*", { tooltip: "Input option 2" }],
        input_3: ["*", { tooltip: "Input option 3" }],
        input_4: ["*", { tooltip: "Input option 4" }]
      }
    };
  }

  static RETURN_TYPES = ["*"];
  static RETURN_NAMES = ["output"];
  static FUNCTION = "switch";
  static CATEGORY = "logic/conditional";

  static DESCRIPTION() {
    return "Selects one of five inputs based on an integer index (0-4).";
  }

  async switch(inputs) {
    const { select, input_0, input_1, input_2, input_3, input_4 } = inputs;

    // Validate select is a number
    if (typeof select !== 'number' || isNaN(select)) {
      throw new Error('Select must be a valid integer');
    }

    const inputArray = [input_0, input_1, input_2, input_3, input_4];
    
    // Bounds checking
    if (select < 0 || select >= inputArray.length) {
      throw new Error(`Select index ${select} is out of bounds (0-${inputArray.length - 1}). Defaulting to input_0.`);
    }

    const selected = inputArray[select];
    
    return { output: selected };
  }
}

module.exports = Switch;

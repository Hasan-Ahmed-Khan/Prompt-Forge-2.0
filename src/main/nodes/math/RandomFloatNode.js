/**
 * Random Float Node
 * Generates random floats with seed
 * Fully functional - no dependencies
 */

class RandomFloat {
  static INPUT_TYPES() {
    return {
      required: {
        min: ["FLOAT", { default: 0.0, step: 0.01 }],
        max: ["FLOAT", { default: 1.0, step: 0.01 }],
        seed: ["INT", { default: 0, min: 0, max: 0xffffffffffffffff }]
      }
    };
  }

  static RETURN_TYPES = ["FLOAT"];
  static FUNCTION = "generate";
  static CATEGORY = "math/random";

  generate(min, max, seed) {
    // Seeded random number generator (simple LCG)
    const a = 1664525;
    const c = 1013904223;
    const m = Math.pow(2, 32);
    
    // Generate random number from seed
    const random = ((a * seed + c) % m) / m;
    
    // Scale to range [min, max]
    const result = random * (max - min) + min;
    
    return [result];
  }
}

module.exports = RandomFloat;

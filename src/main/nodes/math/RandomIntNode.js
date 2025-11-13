/**
 * Random Int Node
 * Generates random integers with seed
 * Fully functional - no dependencies
 */

class RandomInt {
  static INPUT_TYPES() {
    return {
      required: {
        min: ["INT", { default: 0, min: -0xffffffffffffffff, max: 0xffffffffffffffff }],
        max: ["INT", { default: 100, min: -0xffffffffffffffff, max: 0xffffffffffffffff }],
        seed: ["INT", { default: 0, min: 0, max: 0xffffffffffffffff }]
      }
    };
  }

  static RETURN_TYPES = ["INT"];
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
    const result = Math.floor(random * (max - min + 1)) + min;
    
    return [result];
  }
}

module.exports = RandomInt;

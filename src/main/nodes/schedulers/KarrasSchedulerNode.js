/**
 * Karras Scheduler Node
 * Implements Karras noise scheduling for high-quality sampling
 * Based on ComfyUI's k_diffusion sampling
 */

class KarrasScheduler {
  static INPUT_TYPES() {
    return {
      required: {
        steps: ["INT", { default: 20, min: 1, max: 10000 }],
        sigma_max: ["FLOAT", { default: 14.614642, min: 0.0, max: 5000.0, step: 0.01, round: false }],
        sigma_min: ["FLOAT", { default: 0.0291675, min: 0.0, max: 5000.0, step: 0.01, round: false }],
        rho: ["FLOAT", { default: 7.0, min: 0.0, max: 100.0, step: 0.01, round: false }]
      }
    };
  }

  static RETURN_TYPES = ["SIGMAS"];
  static RETURN_NAMES = ["sigmas"];
  static CATEGORY = "sampling/custom_sampling/schedulers";
  static FUNCTION = "get_sigmas";

  get_sigmas(steps, sigma_max, sigma_min, rho) {
    // Karras scheduling: power law distribution
    // Based on k_diffusion's get_sigmas_karras
    const sigmas = [];
    const min_inv_rho = Math.pow(sigma_min, 1.0 / rho);
    const max_inv_rho = Math.pow(sigma_max, 1.0 / rho);
    
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sigma = Math.pow(max_inv_rho + t * (min_inv_rho - max_inv_rho), rho);
      sigmas.push(sigma);
    }
    
    sigmas.push(0.0); // Always end with 0
    
    return [sigmas]; // Return as array to match ComfyUI format
  }
}

module.exports = KarrasScheduler;

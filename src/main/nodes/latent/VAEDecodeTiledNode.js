/**
 * VAE Decode Tiled Node
 * Decodes latent images using tiled processing for large images
 * Based on ComfyUI's VAEDecodeTiled
 */

const BaseNode = require('../base/BaseNode');

class VAEDecodeTiled extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ["LATENT", { tooltip: "Latent samples to decode" }],
        vae: ["VAE", { tooltip: "VAE model for decoding" }],
        tile_size: ["INT", { default: 512, min: 64, max: 4096, step: 32, tooltip: "Size of each tile in pixels" }],
        overlap: ["INT", { default: 64, min: 0, max: 4096, step: 8, tooltip: "Overlap between tiles to avoid seams" }],
        temporal_overlap: ["INT", { default: 8, min: 4, max: 4096, step: 4, tooltip: "Temporal overlap for video" }]
      }
    };
  }

  static RETURN_TYPES = ["IMAGE"];
  static RETURN_NAMES = ["image"];
  static FUNCTION = "decode";
  static CATEGORY = "latent";

  static DESCRIPTION() {
    return "Decodes latent images using tiled processing to reduce VRAM usage for large images.";
  }

  async decode(inputs) {
    const { samples, vae, tile_size, overlap, temporal_overlap } = inputs;

    // Validate inputs
    if (!samples || !samples.samples) {
      throw new Error('Valid latent samples are required for decoding');
    }
    if (!vae) {
      throw new Error('VAE model is required for decoding');
    }
    if (tile_size < 64) {
      throw new Error('Tile size must be at least 64 pixels');
    }

    try {
      // Use Python bridge for tiled VAE decoding
      const result = await this.pythonBridge.execute('vae_decode_tiled', {
        samples: samples.samples,
        vae,
        tile_size,
        overlap,
        temporal_overlap
      });

      return { image: result.image };
    } catch (error) {
      throw new Error(`Tiled VAE decoding failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEDecodeTiled;

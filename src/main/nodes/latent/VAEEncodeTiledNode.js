/**
 * VAE Encode Tiled Node
 * Encodes images to latent using tiled processing for large images
 * Based on ComfyUI's VAEEncodeTiled
 */

const BaseNode = require('../base/BaseNode');

class VAEEncodeTiled extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pixels: ["IMAGE", { tooltip: "Image pixels to encode" }],
        vae: ["VAE", { tooltip: "VAE model for encoding" }],
        tile_size: ["INT", { default: 512, min: 64, max: 4096, step: 64, tooltip: "Size of each tile in pixels" }],
        overlap: ["INT", { default: 64, min: 0, max: 4096, step: 8, tooltip: "Overlap between tiles to avoid seams" }],
        temporal_overlap: ["INT", { default: 8, min: 4, max: 4096, step: 4, tooltip: "Temporal overlap for video" }]
      }
    };
  }

  static RETURN_TYPES = ["LATENT"];
  static RETURN_NAMES = ["latent"];
  static FUNCTION = "encode";
  static CATEGORY = "latent";

  static DESCRIPTION() {
    return "Encodes images to latent space using tiled processing to reduce VRAM usage for large images.";
  }

  async encode(inputs) {
    const { pixels, vae, tile_size, overlap, temporal_overlap } = inputs;

    // Validate inputs
    if (!pixels) {
      throw new Error('Image pixels are required for encoding');
    }
    if (!vae) {
      throw new Error('VAE model is required for encoding');
    }
    if (tile_size < 64) {
      throw new Error('Tile size must be at least 64 pixels');
    }

    try {
      // Use Python bridge for tiled VAE encoding
      const result = await this.pythonBridge.execute('vae_encode_tiled', {
        pixels,
        vae,
        tile_size,
        overlap,
        temporal_overlap
      });

      return { latent: { samples: result.samples } };
    } catch (error) {
      throw new Error(`Tiled VAE encoding failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEEncodeTiled;

/**
 * CLIP Text Encode SDXL Node
 * Encodes text using SDXL's dual CLIP encoders
 * Based on ComfyUI's CLIPTextEncodeSDXL
 */

const BaseNode = require('../base/BaseNode');

class CLIPTextEncodeSDXL extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ["INT", { default: 1024, min: 0, max: 8192, tooltip: "Target width for SDXL conditioning" }],
        height: ["INT", { default: 1024, min: 0, max: 8192, tooltip: "Target height for SDXL conditioning" }],
        crop_w: ["INT", { default: 0, min: 0, max: 8192, tooltip: "Crop width offset" }],
        crop_h: ["INT", { default: 0, min: 0, max: 8192, tooltip: "Crop height offset" }],
        target_width: ["INT", { default: 1024, min: 0, max: 8192, tooltip: "Target width for generation" }],
        target_height: ["INT", { default: 1024, min: 0, max: 8192, tooltip: "Target height for generation" }],
        text_g: ["STRING", { multiline: true, dynamicPrompts: true, tooltip: "Global text prompt (CLIP-G)" }],
        clip: ["CLIP", { tooltip: "CLIP model for text encoding" }],
        text_l: ["STRING", { multiline: true, dynamicPrompts: true, tooltip: "Local text prompt (CLIP-L)" }]
      }
    };
  }

  static RETURN_TYPES = ["CONDITIONING"];
  static RETURN_NAMES = ["conditioning"];
  static FUNCTION = "encode";
  static CATEGORY = "advanced/conditioning";

  static DESCRIPTION() {
    return "Encodes text prompts for SDXL using dual CLIP encoders (CLIP-G and CLIP-L) with resolution conditioning.";
  }

  async encode(inputs) {
    const { width, height, crop_w, crop_h, target_width, target_height, text_g, clip, text_l } = inputs;

    // Validate inputs
    if (!clip) {
      throw new Error('CLIP model is required for text encoding');
    }
    if (!text_g && !text_l) {
      throw new Error('At least one text prompt (text_g or text_l) is required');
    }

    try {
      // Use Python bridge for SDXL text encoding
      const result = await this.pythonBridge.execute('clip_text_encode_sdxl', {
        clip,
        text_g: text_g || '',
        text_l: text_l || '',
        width,
        height,
        crop_w,
        crop_h,
        target_width,
        target_height
      });

      return { conditioning: result.conditioning };
    } catch (error) {
      throw new Error(`SDXL text encoding failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CLIPTextEncodeSDXL;

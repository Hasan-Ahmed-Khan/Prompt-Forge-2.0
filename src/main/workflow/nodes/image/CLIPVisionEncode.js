/**
 * CLIPVisionEncode Node - Encode images using CLIP vision model
 * Provides image embeddings for analysis and conditioning
 */

const BaseNode = require('../BaseNode');

class CLIPVisionEncode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        clip_vision: ['CLIP_VISION'],
      },
    };
  }

  static RETURN_TYPES() {
    return ['CLIP_VISION_OUTPUT'];
  }

  static get FUNCTION() {
    return 'encode';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Encode image using CLIP vision model for analysis and conditioning';
  }

  async encode(image, clip_vision) {
    try {
      // Send to Python for CLIP vision encoding
      const result = await this.context.pythonBridge.sendCommand('clip_vision_encode', {
        image,
        clip_vision,
      });

      return [result.embedding];
    } catch (error) {
      throw new Error(`Failed to encode image with CLIP vision: ${error.message}`);
    }
  }
}

module.exports = CLIPVisionEncode;

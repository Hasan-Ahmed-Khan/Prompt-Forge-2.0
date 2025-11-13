/**
 * CLIPVisionLoader Node - Load CLIP vision models
 * Supports various CLIP vision model architectures
 */

const BaseNode = require('../BaseNode');

class CLIPVisionLoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        clip_name: [['ViT-L-14', 'ViT-H-14', 'ViT-g-14', 'ViT-B-32', 'ViT-B-16'], { default: 'ViT-L-14' }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['CLIP_VISION'];
  }

  static get FUNCTION() {
    return 'load_clip_vision';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DESCRIPTION() {
    return 'Load CLIP vision model for image encoding and analysis';
  }

  async load_clip_vision(clip_name) {
    try {
      // Send to Python to load CLIP vision model
      const result = await this.context.pythonBridge.sendCommand('load_clip_vision', {
        clip_name,
      });

      return [result.clip_vision];
    } catch (error) {
      throw new Error(`Failed to load CLIP vision model: ${error.message}`);
    }
  }
}

module.exports = CLIPVisionLoader;

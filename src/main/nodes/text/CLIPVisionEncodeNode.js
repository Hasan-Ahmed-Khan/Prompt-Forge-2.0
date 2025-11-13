/**
 * CLIP Vision Encode Node
 * Encodes images into CLIP embeddings
 */

const BaseNode = require('../base/BaseNode');

class CLIPVisionEncodeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        clip_vision: ['CLIP_VISION', { tooltip: 'The CLIP vision model.' }],
        image: ['IMAGE', { tooltip: 'The image to encode.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CLIP_VISION_OUTPUT'];
  }

  static CATEGORY() {
    return 'conditioning/text';
  }

  static DESCRIPTION() {
    return 'Encodes an image into a CLIP vision embedding for image-to-image conditioning.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('clip_vision_encode', inputs);
    return { clip_vision_output: result.clip_vision_output };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CLIPVisionEncodeNode;

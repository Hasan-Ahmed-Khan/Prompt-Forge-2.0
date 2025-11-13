/**
 * CLIP Text Encode Node
 * Encodes text prompts using CLIP
 */

const BaseNode = require('../base/BaseNode');

class CLIPTextEncodeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { multiline: true, dynamicPrompts: true, tooltip: 'The text to be encoded.' }],
        clip: ['CLIP', { tooltip: 'The CLIP model used for encoding the text.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static RETURN_NAMES() {
    return ['conditioning'];
  }

  static FUNCTION() {
    return 'encode';
  }

  static CATEGORY() {
    return 'conditioning';
  }

  static DESCRIPTION() {
    return 'Encodes a text prompt using a CLIP model into an embedding that can be used to guide the diffusion model towards generating specific images.';
  }

  async execute(inputs) {
    const { text, clip } = inputs;
    
    if (!clip) {
      throw new Error('ERROR: clip input is invalid: None\n\nIf the clip is from a checkpoint loader node your checkpoint does not contain a valid clip or text encoder model.');
    }

    // Call Python bridge to tokenize and encode
    const result = await this.pythonBridge.execute('clip_text_encode', {
      clip,
      text
    });

    return { conditioning: result.conditioning };
  }

  // Set Python bridge reference (injected by executor)
  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CLIPTextEncodeNode;

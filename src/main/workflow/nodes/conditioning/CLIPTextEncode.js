/**
 * CLIPTextEncode - Encode text prompt using CLIP
 */

const BaseNode = require('../BaseNode');

class CLIPTextEncode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { multiline: true, default: '' }],
        clip: ['CLIP'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static get RETURN_NAMES() {
    return ['conditioning'];
  }

  static get FUNCTION() {
    return 'encode';
  }

  static get CATEGORY() {
    return 'conditioning';
  }

  static get DISPLAY_NAME() {
    return 'CLIP Text Encode (Prompt)';
  }

  static get DESCRIPTION() {
    return 'Encode text prompt using CLIP model';
  }

  async encode(text, clip) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Encode text through Python bridge
    const conditioning = await pythonBridge.encodeText({
      text,
      clip,
    });

    return [conditioning];
  }
}

module.exports = CLIPTextEncode;

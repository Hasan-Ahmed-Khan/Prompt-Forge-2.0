/**
 * CLIPTextEncodeSDXL - Encode text prompt for SDXL with dual text encoders
 */

const BaseNode = require('../BaseNode');

class CLIPTextEncodeSDXL extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ['INT', { default: 1024, min: 0, max: 8192 }],
        height: ['INT', { default: 1024, min: 0, max: 8192 }],
        crop_w: ['INT', { default: 0, min: 0, max: 8192 }],
        crop_h: ['INT', { default: 0, min: 0, max: 8192 }],
        target_width: ['INT', { default: 1024, min: 0, max: 8192 }],
        target_height: ['INT', { default: 1024, min: 0, max: 8192 }],
        text_g: ['STRING', { multiline: true, default: '' }],
        text_l: ['STRING', { multiline: true, default: '' }],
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
    return 'CLIP Text Encode (SDXL)';
  }

  static get DESCRIPTION() {
    return 'Encode text prompt for SDXL with dual text encoders and resolution conditioning';
  }

  async encode(width, height, crop_w, crop_h, target_width, target_height, text_g, text_l, clip) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Encode text through Python bridge
    const conditioning = await pythonBridge.encodeTextSDXL({
      width,
      height,
      crop_w,
      crop_h,
      target_width,
      target_height,
      text_g,
      text_l,
      clip,
    });

    return [conditioning];
  }
}

module.exports = CLIPTextEncodeSDXL;

/**
 * OutpaintPreprocessor Node - Prepare image for outpainting
 * Extends canvas and creates appropriate mask for outpainting
 */

const BaseNode = require('../BaseNode');

class OutpaintPreprocessor extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        left: ['INT', { default: 0, min: 0, max: 2048, step: 64 }],
        right: ['INT', { default: 0, min: 0, max: 2048, step: 64 }],
        top: ['INT', { default: 0, min: 0, max: 2048, step: 64 }],
        bottom: ['INT', { default: 0, min: 0, max: 2048, step: 64 }],
        feather: ['INT', { default: 40, min: 0, max: 256, step: 1 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static RETURN_NAMES() {
    return ['extended_image', 'outpaint_mask'];
  }

  static get FUNCTION() {
    return 'preprocess';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Extend image canvas and create mask for outpainting';
  }

  async preprocess(image, left, right, top, bottom, feather) {
    try {
      // Send to Python for outpaint preprocessing
      const result = await this.context.pythonBridge.sendCommand('preprocess_outpaint', {
        image,
        left,
        right,
        top,
        bottom,
        feather,
      });

      return [result.image, result.mask];
    } catch (error) {
      throw new Error(`Failed to preprocess outpaint: ${error.message}`);
    }
  }
}

module.exports = OutpaintPreprocessor;

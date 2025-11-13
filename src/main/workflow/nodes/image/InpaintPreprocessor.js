/**
 * InpaintPreprocessor Node - Prepare image and mask for inpainting
 * Handles mask creation, dilation, and feathering
 */

const BaseNode = require('../BaseNode');

class InpaintPreprocessor extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        mask: ['MASK'],
        grow_mask: ['INT', { default: 6, min: 0, max: 64, step: 1 }],
        blur_mask: ['INT', { default: 6, min: 0, max: 64, step: 1 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static RETURN_NAMES() {
    return ['image', 'processed_mask'];
  }

  static get FUNCTION() {
    return 'preprocess';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Preprocess image and mask for inpainting with dilation and feathering';
  }

  async preprocess(image, mask, grow_mask, blur_mask) {
    try {
      // Send to Python for mask preprocessing
      const result = await this.context.pythonBridge.sendCommand('preprocess_inpaint', {
        image,
        mask,
        grow_mask,
        blur_mask,
      });

      return [result.image, result.mask];
    } catch (error) {
      throw new Error(`Failed to preprocess inpaint: ${error.message}`);
    }
  }
}

module.exports = InpaintPreprocessor;

/**
 * MaskFromImage Node - Create mask from image using various methods
 * Supports color-based, alpha channel, and threshold-based masking
 */

const BaseNode = require('../BaseNode');

class MaskFromImage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        method: [['alpha', 'threshold', 'color', 'luminance'], { default: 'alpha' }],
      },
      optional: {
        threshold: ['FLOAT', { default: 0.5, min: 0.0, max: 1.0, step: 0.01 }],
        color: ['STRING', { default: '#000000' }],
        tolerance: ['FLOAT', { default: 0.1, min: 0.0, max: 1.0, step: 0.01 }],
        invert: ['BOOLEAN', { default: false }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static get FUNCTION() {
    return 'create_mask';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Create mask from image using alpha channel, threshold, color, or luminance';
  }

  async create_mask(image, method, threshold = 0.5, color = '#000000', tolerance = 0.1, invert = false) {
    try {
      // Send to Python for mask creation
      const result = await this.context.pythonBridge.sendCommand('create_mask_from_image', {
        image,
        method,
        threshold,
        color,
        tolerance,
        invert,
      });

      return [result.mask];
    } catch (error) {
      throw new Error(`Failed to create mask from image: ${error.message}`);
    }
  }
}

module.exports = MaskFromImage;

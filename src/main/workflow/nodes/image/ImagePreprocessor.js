/**
 * ImagePreprocessor Node - Preprocess images for generation
 * Handles resizing, normalization, and format conversion
 */

const BaseNode = require('../BaseNode');

class ImagePreprocessor extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        target_width: ['INT', { default: 512, min: 64, max: 4096, step: 64 }],
        target_height: ['INT', { default: 512, min: 64, max: 4096, step: 64 }],
        resize_mode: [['stretch', 'crop', 'pad', 'fit'], { default: 'fit' }],
        normalize: ['BOOLEAN', { default: true }],
      },
      optional: {
        pad_color: ['STRING', { default: '#000000' }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get FUNCTION() {
    return 'preprocess';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Preprocess images with resizing, normalization, and format conversion';
  }

  async preprocess(image, target_width, target_height, resize_mode, normalize, pad_color = '#000000') {
    try {
      // Send to Python for image preprocessing
      const result = await this.context.pythonBridge.sendCommand('preprocess_image', {
        image,
        target_width,
        target_height,
        resize_mode,
        normalize,
        pad_color,
      });

      return [result.image];
    } catch (error) {
      throw new Error(`Failed to preprocess image: ${error.message}`);
    }
  }
}

module.exports = ImagePreprocessor;

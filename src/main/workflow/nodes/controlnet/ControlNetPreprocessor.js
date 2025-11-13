/**
 * ControlNetPreprocessor - Preprocess images for ControlNet
 * Supports various preprocessing methods (Canny, Depth, Pose, etc.)
 */

const BaseNode = require('../BaseNode');

class ControlNetPreprocessor extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        preprocessor: [
          [
            'canny',
            'depth',
            'normal',
            'openpose',
            'mlsd',
            'hed',
            'scribble',
            'seg',
            'lineart',
            'shuffle',
          ],
          { default: 'canny' },
        ],
      },
      optional: {
        resolution: ['INT', { default: 512, min: 64, max: 2048, step: 64 }],
        threshold_a: ['INT', { default: 100, min: 0, max: 255 }],
        threshold_b: ['INT', { default: 200, min: 0, max: 255 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['preprocessed_image'];
  }

  static get FUNCTION() {
    return 'preprocess';
  }

  static get CATEGORY() {
    return 'controlnet';
  }

  static get DESCRIPTION() {
    return 'Preprocess images for ControlNet with various detection methods';
  }

  async preprocess(image, preprocessor, resolution = 512, threshold_a = 100, threshold_b = 200) {
    try {
      // Send to Python for ControlNet preprocessing
      const result = await this.context.pythonBridge.sendCommand('controlnet_preprocess', {
        image,
        preprocessor,
        resolution,
        threshold_a,
        threshold_b,
      });

      return [result.image];
    } catch (error) {
      throw new Error(`Failed to preprocess for ControlNet: ${error.message}`);
    }
  }
}

module.exports = ControlNetPreprocessor;

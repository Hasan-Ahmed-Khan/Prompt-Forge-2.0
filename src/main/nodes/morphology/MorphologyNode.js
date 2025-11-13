/**
 * @fileoverview Morphology node for image morphological operations
 */

const BaseNode = require('../base/BaseNode');

/**
 * ImageMorphology node - performs morphological operations on images
 */
class MorphologyNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE', { tooltip: 'Input image for morphological operation' }],
        operation: [['erode', 'dilate', 'open', 'close', 'gradient', 'bottom_hat', 'top_hat'], { 
          default: 'erode',
          tooltip: 'Morphological operation to perform'
        }],
        kernel_size: ['INT', { default: 3, min: 3, max: 999, step: 1, tooltip: 'Size of the morphological kernel' }]
      }
    };
  }

  static RETURN_TYPES = ['IMAGE'];
  static RETURN_NAMES = ['image'];
  static FUNCTION = 'apply_morphology';
  static CATEGORY = 'image/postprocessing';

  static DESCRIPTION() {
    return 'Performs morphological operations (erode, dilate, open, close, gradient, bottom_hat, top_hat) on images.';
  }

  async execute(inputs) {
    const { image, operation, kernel_size } = inputs;

    if (!image) {
      throw new Error('Image is required');
    }
    if (kernel_size < 3 || kernel_size % 2 === 0) {
      throw new Error('Kernel size must be an odd number >= 3');
    }

    try {
      const result = await this.pythonBridge.execute('morphology', {
        image,
        operation,
        kernel_size
      });

      return { image: result.image };
    } catch (error) {
      throw new Error(`Morphology operation failed: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = { MorphologyNode };

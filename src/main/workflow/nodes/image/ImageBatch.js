/**
 * ImageBatch - Combine multiple images into a batch
 */

const BaseNode = require('../BaseNode');

class ImageBatch extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image1: ['IMAGE'],
        image2: ['IMAGE'],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get RETURN_NAMES() {
    return ['image'];
  }

  static get FUNCTION() {
    return 'batch';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DISPLAY_NAME() {
    return 'Image Batch';
  }

  static get DESCRIPTION() {
    return 'Combine multiple images into a batch';
  }

  async batch(image1, image2) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Batch images through Python bridge
    const result = await pythonBridge.batchImages({
      image1,
      image2,
    });

    return [result.image];
  }
}

module.exports = ImageBatch;

/**
 * Image Batch Node
 * Combines multiple images into a batch
 */

const BaseNode = require('../base/BaseNode');

class ImageBatchNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image1: ['IMAGE', { tooltip: 'The first image to batch.' }],
        image2: ['IMAGE', { tooltip: 'The second image to batch.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['image'];
  }

  static FUNCTION() {
    return 'batch';
  }

  static CATEGORY() {
    return 'image/batch';
  }

  static DESCRIPTION() {
    return 'Combines multiple images into a single batch for processing together.';
  }

  async execute(inputs) {
    const { image1, image2 } = inputs;

    if (!image1 || !image2) {
      throw new Error('Both images are required');
    }

    // Call Python bridge to batch images
    const result = await this.pythonBridge.execute('image_batch', {
      image1,
      image2
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageBatchNode;

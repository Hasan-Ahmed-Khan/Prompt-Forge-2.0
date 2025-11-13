/**
 * Image To Mask Node
 * Converts an image channel to a mask
 */

const BaseNode = require('../base/BaseNode');

class ImageToMaskNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE', { tooltip: 'The image to convert.' }],
        channel: [['red', 'green', 'blue', 'alpha'], { tooltip: 'Which channel to extract as mask.' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['MASK'];
  }

  static RETURN_NAMES() {
    return ['mask'];
  }

  static FUNCTION() {
    return 'image_to_mask';
  }

  static CATEGORY() {
    return 'mask';
  }

  static DESCRIPTION() {
    return 'Extracts a specific color channel from an image and converts it to a mask.';
  }

  async execute(inputs) {
    const { image, channel } = inputs;

    if (!image) {
      throw new Error('Image is required');
    }

    const result = await this.pythonBridge.execute('image_to_mask', { image, channel });
    return { mask: result.mask };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageToMaskNode;

/**
 * Mask To Image Node
 * Converts a mask to an image
 */

const BaseNode = require('../base/BaseNode');

class MaskToImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        mask: ['MASK', { tooltip: 'The mask to convert to an image.' }]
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
    return 'mask_to_image';
  }

  static CATEGORY() {
    return 'mask';
  }

  static DESCRIPTION() {
    return 'Converts a mask to a 3-channel image for visualization or further processing.';
  }

  async execute(inputs) {
    const { mask } = inputs;

    if (!mask) {
      throw new Error('Mask is required');
    }

    const result = await this.pythonBridge.execute('mask_to_image', { mask });
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = MaskToImageNode;

/**
 * Load Image Node
 * Loads an image from file
 */

const BaseNode = require('../base/BaseNode');

class LoadImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE_FILE', { 
          image_upload: true,
          tooltip: 'The image file to load.' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static RETURN_NAMES() {
    return ['image', 'mask'];
  }

  static FUNCTION() {
    return 'load_image';
  }

  static CATEGORY() {
    return 'image';
  }

  static DESCRIPTION() {
    return 'Loads an image from the input directory and extracts its alpha channel as a mask if present.';
  }

  async execute(inputs) {
    const { image } = inputs;
    
    if (!image) {
      throw new Error('No image path provided');
    }

    // Call Python bridge to load image
    const result = await this.pythonBridge.execute('load_image', {
      image
    });

    return {
      image: result.image,
      mask: result.mask
    };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoadImageNode;

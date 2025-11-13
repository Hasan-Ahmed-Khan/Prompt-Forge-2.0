/**
 * LoadImage Node - Load image from file or upload
 * Supports common image formats and provides preprocessing
 */

const BaseNode = require('../BaseNode');
const fs = require('fs').promises;
const path = require('path');

class LoadImage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['STRING', { default: '', multiline: false }],
      },
      optional: {
        upload: ['IMAGE_UPLOAD', {}],
      },
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static RETURN_NAMES() {
    return ['image', 'mask'];
  }

  static get FUNCTION() {
    return 'load_image';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Load an image from file path or upload';
  }

  async load_image(image, upload = null) {
    try {
      let imagePath = image;
      
      // If upload is provided, use that instead
      if (upload && upload.path) {
        imagePath = upload.path;
      }

      // Validate image path
      if (!imagePath) {
        throw new Error('No image path or upload provided');
      }

      // Check if file exists
      try {
        await fs.access(imagePath);
      } catch (error) {
        throw new Error(`Image file not found: ${imagePath}`);
      }

      // Read image data
      const imageBuffer = await fs.readFile(imagePath);
      
      // Send to Python for processing
      const result = await this.context.pythonBridge.sendCommand('load_image', {
        imagePath,
        imageBuffer: imageBuffer.toString('base64'),
      });

      // Return image tensor and optional mask
      return [result.image, result.mask || null];
    } catch (error) {
      throw new Error(`Failed to load image: ${error.message}`);
    }
  }
}

module.exports = LoadImage;

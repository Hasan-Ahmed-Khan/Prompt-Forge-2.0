/**
 * SaveImage - Save image to disk
 */

const BaseNode = require('../BaseNode');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class SaveImage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE'],
      },
      optional: {
        filename_prefix: ['STRING', { default: 'ComfyUI' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get FUNCTION() {
    return 'save_images';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get OUTPUT_NODE() {
    return true;
  }

  static get DISPLAY_NAME() {
    return 'Save Image';
  }

  static get DESCRIPTION() {
    return 'Save generated images to disk';
  }

  async save_images(images, filename_prefix = 'ComfyUI') {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Get output directory
    const userDataPath = app.getPath('userData');
    const outputDir = path.join(userDataPath, 'output');
    
    // Create output directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Create date-based subdirectory
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const dateDir = path.join(outputDir, dateStr);
    
    if (!fs.existsSync(dateDir)) {
      fs.mkdirSync(dateDir, { recursive: true });
    }

    // Save images through Python bridge
    const savedFiles = await pythonBridge.saveImages({
      images,
      output_dir: dateDir,
      filename_prefix,
    });

    return [];
  }
}

module.exports = SaveImage;

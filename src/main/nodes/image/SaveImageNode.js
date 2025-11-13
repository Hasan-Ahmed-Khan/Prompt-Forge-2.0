/**
 * Save Image Node
 * Saves an image to file
 */

const BaseNode = require('../base/BaseNode');

class SaveImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE', { tooltip: 'The images to save.' }],
        filename_prefix: ['STRING', { 
          default: 'ComfyUI',
          tooltip: 'The prefix for the file to save. This may include formatting information such as %date:yyyy-MM-dd% or %Empty Latent Image.width% to include values from nodes.' 
        }]
      },
      hidden: {
        prompt: 'PROMPT',
        extra_pnginfo: 'EXTRA_PNGINFO'
      }
    };
  }

  static RETURN_TYPES() {
    return [];
  }

  static RETURN_NAMES() {
    return [];
  }

  static FUNCTION() {
    return 'save_images';
  }

  static OUTPUT_NODE() {
    return true;
  }

  static CATEGORY() {
    return 'image';
  }

  static DESCRIPTION() {
    return 'Saves the input images to your ComfyUI output directory.';
  }

  async execute(inputs) {
    const { images, filename_prefix = 'ComfyUI', prompt, extra_pnginfo } = inputs;
    
    if (!images) {
      throw new Error('No images provided');
    }

    // Call Python bridge to save images
    const result = await this.pythonBridge.execute('save_image', {
      images,
      filename_prefix,
      prompt,
      extra_pnginfo
    });

    return { ui: { images: result.images } };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = SaveImageNode;

/**
 * Preview Image Node
 * Displays images in the UI without saving to disk
 */

const BaseNode = require('../base/BaseNode');

class PreviewImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE', { tooltip: 'The images to preview.' }]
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
    return 'preview';
  }

  static OUTPUT_NODE() {
    return true;
  }

  static CATEGORY() {
    return 'image';
  }

  static DESCRIPTION() {
    return 'Displays images in the UI for preview without saving them to disk.';
  }

  async execute(inputs) {
    const { images, prompt, extra_pnginfo } = inputs;
    
    if (!images) {
      throw new Error('No images provided');
    }

    // Call Python bridge to create preview
    const result = await this.pythonBridge.execute('preview_image', {
      images,
      prompt,
      extra_pnginfo
    });

    return { ui: { images: result.images } };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = PreviewImageNode;

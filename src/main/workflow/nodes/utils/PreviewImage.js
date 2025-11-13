/**
 * PreviewImage - Preview image during workflow execution
 */

const BaseNode = require('../BaseNode');

class PreviewImage extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE'],
      },
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get FUNCTION() {
    return 'preview';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get OUTPUT_NODE() {
    return true;
  }

  static get DISPLAY_NAME() {
    return 'Preview Image';
  }

  static get DESCRIPTION() {
    return 'Preview images during workflow execution';
  }

  async preview(images) {
    const context = this.getContext();
    
    // Send preview through progress callback
    context.reportProgress(null, 'preview', { images });

    return [];
  }
}

module.exports = PreviewImage;

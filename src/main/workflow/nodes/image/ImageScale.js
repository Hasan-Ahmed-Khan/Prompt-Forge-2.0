/**
 * ImageScale - Scale/resize images
 */

const BaseNode = require('../BaseNode');

class ImageScale extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos'], { default: 'nearest-exact' }],
        width: ['INT', { default: 512, min: 1, max: 8192, step: 1 }],
        height: ['INT', { default: 512, min: 1, max: 8192, step: 1 }],
        crop: [['disabled', 'center'], { default: 'disabled' }],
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
    return 'upscale';
  }

  static get CATEGORY() {
    return 'image/transform';
  }

  static get DISPLAY_NAME() {
    return 'Scale Image';
  }

  static get DESCRIPTION() {
    return 'Scale/resize images to specific dimensions';
  }

  async upscale(image, upscale_method, width, height, crop) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    const result = await pythonBridge.scaleImage({
      image,
      upscale_method,
      width,
      height,
      crop,
    });

    return [result];
  }
}

module.exports = ImageScale;

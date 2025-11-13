/**
 * Image Scale Node
 * Scales images to a target resolution
 */

const BaseNode = require('../base/BaseNode');

const MAX_RESOLUTION = 16384;

class ImageScaleNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE', { tooltip: 'The image to scale.' }],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos'], { 
          tooltip: 'The upscaling algorithm to use.' 
        }],
        width: ['INT', { 
          default: 512, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 1,
          tooltip: 'Target width in pixels.' 
        }],
        height: ['INT', { 
          default: 512, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 1,
          tooltip: 'Target height in pixels.' 
        }],
        crop: [['disabled', 'center'], { tooltip: 'Crop method if aspect ratio changes.' }]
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
    return 'upscale';
  }

  static CATEGORY() {
    return 'image/upscaling';
  }

  static DESCRIPTION() {
    return 'Scales images to the specified resolution using the selected upscaling method.';
  }

  async execute(inputs) {
    const { image, upscale_method, width, height, crop } = inputs;

    if (!image) {
      throw new Error('Image is required');
    }

    // Call Python bridge to scale image
    const result = await this.pythonBridge.execute('image_scale', {
      image,
      upscale_method,
      width,
      height,
      crop
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ImageScaleNode;

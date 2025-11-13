/**
 * ImageToVideoNode - Convert image to video using image-to-video models
 */

const BaseNode = require('../BaseNode');

class ImageToVideoNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        model: [['animatediff', 'svd', 'runway'], { default: 'svd' }],
      },
      optional: {
        duration: ['FLOAT', { default: 3.0, min: 0.5, max: 30.0, step: 0.5 }],
        fps: ['INT', { default: 24, min: 1, max: 60 }],
        motion_bucket_id: ['INT', { default: 127, min: 1, max: 255 }],
        noise_aug_strength: ['FLOAT', { default: 0.02, min: 0.0, max: 1.0, step: 0.01 }],
        seed: ['INT', { default: -1 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['VIDEO'];
  }

  static get RETURN_NAMES() {
    return ['video'];
  }

  static get FUNCTION() {
    return 'convert';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Image to Video';
  }

  static get DESCRIPTION() {
    return 'Convert image to video using image-to-video models like SVD or AnimateDiff';
  }

  async convert(image, model, duration = 3.0, fps = 24, motion_bucket_id = 127, noise_aug_strength = 0.02, seed = -1) {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Generate seed if not provided
    const actualSeed = seed === -1 ? Math.floor(Math.random() * 2147483647) : seed;

    // Calculate number of frames
    const num_frames = Math.floor(duration * fps);

    // Call Python bridge for image-to-video generation
    const result = await pythonBridge.execute('image_to_video', {
      image,
      model,
      num_frames,
      fps,
      motion_bucket_id,
      noise_aug_strength,
      seed: actualSeed,
    });

    return [result.video];
  }
}

module.exports = ImageToVideoNode;

/**
 * SVDGenerate - Generate video using Stable Video Diffusion (image-to-video)
 */

const BaseNode = require('../BaseNode');

class SVDGenerate extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pipeline: ['SVD_PIPELINE'],
        image: ['IMAGE'],
      },
      optional: {
        num_frames: ['INT', { default: 25, min: 14, max: 50, step: 1 }],
        num_inference_steps: ['INT', { default: 25, min: 1, max: 100, step: 1 }],
        fps: ['INT', { default: 7, min: 1, max: 30, step: 1 }],
        motion_bucket_id: ['INT', { default: 127, min: 1, max: 255, step: 1 }],
        noise_aug_strength: ['FLOAT', { default: 0.02, min: 0.0, max: 1.0, step: 0.01 }],
        decode_chunk_size: ['INT', { default: 8, min: 1, max: 16, step: 1 }],
        seed: ['INT', { default: -1, min: -1, max: 2147483647 }],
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
    return 'generate';
  }

  static get CATEGORY() {
    return 'video/generation';
  }

  static get DISPLAY_NAME() {
    return 'SVD Generate';
  }

  static get DESCRIPTION() {
    return 'Generate video from image using Stable Video Diffusion';
  }

  async generate(
    pipeline,
    image,
    num_frames = 25,
    num_inference_steps = 25,
    fps = 7,
    motion_bucket_id = 127,
    noise_aug_strength = 0.02,
    decode_chunk_size = 8,
    seed = -1
  ) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Generate random seed if not provided
    const actualSeed = seed === -1 ? Math.floor(Math.random() * 2147483647) : seed;

    // Generate video
    const result = await pythonBridge.sendCommand('generate_video_svd', {
      pipeline_id: pipeline,
      image,
      num_frames,
      num_inference_steps,
      fps,
      motion_bucket_id,
      noise_aug_strength,
      decode_chunk_size,
      seed: actualSeed,
    });

    if (result.status === 'error') {
      throw new Error(`Failed to generate video: ${result.error}`);
    }

    return [{
      video_path: result.video_path,
      num_frames: result.num_frames,
      fps: result.fps,
      width: result.width,
      height: result.height,
      seed: actualSeed,
    }];
  }
}

module.exports = SVDGenerate;

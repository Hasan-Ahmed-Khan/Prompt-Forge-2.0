/**
 * AnimateDiffGenerate - Generate video using AnimateDiff (text-to-video)
 */

const BaseNode = require('../BaseNode');

class AnimateDiffGenerate extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pipeline: ['ANIMATEDIFF_PIPELINE'],
        prompt: ['STRING', { multiline: true, default: '' }],
      },
      optional: {
        negative_prompt: ['STRING', { multiline: true, default: '' }],
        num_frames: ['INT', { default: 16, min: 8, max: 64, step: 1 }],
        num_inference_steps: ['INT', { default: 25, min: 1, max: 100, step: 1 }],
        guidance_scale: ['FLOAT', { default: 7.5, min: 1.0, max: 20.0, step: 0.5 }],
        width: ['INT', { default: 512, min: 256, max: 1024, step: 64 }],
        height: ['INT', { default: 512, min: 256, max: 1024, step: 64 }],
        fps: ['INT', { default: 8, min: 1, max: 30, step: 1 }],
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
    return 'AnimateDiff Generate';
  }

  static get DESCRIPTION() {
    return 'Generate video from text prompt using AnimateDiff';
  }

  async generate(
    pipeline,
    prompt,
    negative_prompt = '',
    num_frames = 16,
    num_inference_steps = 25,
    guidance_scale = 7.5,
    width = 512,
    height = 512,
    fps = 8,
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
    const result = await pythonBridge.sendCommand('generate_video_animatediff', {
      pipeline_id: pipeline,
      prompt,
      negative_prompt,
      num_frames,
      num_inference_steps,
      guidance_scale,
      width,
      height,
      fps,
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

module.exports = AnimateDiffGenerate;

/**
 * VideoToFramesNode - Extract frames from video
 */

const BaseNode = require('../BaseNode');

class VideoToFramesNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        video: ['VIDEO'],
      },
      optional: {
        frame_rate: ['INT', { default: 1, min: 1, max: 60 }],
        start_time: ['FLOAT', { default: 0.0, min: 0.0, step: 0.1 }],
        end_time: ['FLOAT', { default: -1.0, min: -1.0, step: 0.1 }],
        max_frames: ['INT', { default: -1, min: -1 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE', 'INT'];
  }

  static get RETURN_NAMES() {
    return ['frames', 'frame_count'];
  }

  static get FUNCTION() {
    return 'extract';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Video to Frames';
  }

  static get DESCRIPTION() {
    return 'Extract individual frames from video';
  }

  async extract(video, frame_rate = 1, start_time = 0.0, end_time = -1.0, max_frames = -1) {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Call Python bridge for frame extraction
    const result = await pythonBridge.execute('video_to_frames', {
      video,
      frame_rate,
      start_time,
      end_time: end_time === -1.0 ? null : end_time,
      max_frames: max_frames === -1 ? null : max_frames,
    });

    return [result.frames, result.frame_count];
  }
}

module.exports = VideoToFramesNode;

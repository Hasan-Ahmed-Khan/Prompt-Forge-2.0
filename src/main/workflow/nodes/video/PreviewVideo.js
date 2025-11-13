/**
 * PreviewVideo - Preview video in the UI
 */

const BaseNode = require('../BaseNode');

class PreviewVideo extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        video: ['VIDEO'],
      },
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get FUNCTION() {
    return 'preview_video';
  }

  static get CATEGORY() {
    return 'video';
  }

  static get OUTPUT_NODE() {
    return true;
  }

  static get DISPLAY_NAME() {
    return 'Preview Video';
  }

  static get DESCRIPTION() {
    return 'Preview generated video in the UI';
  }

  async preview_video(video) {
    const context = this.getContext();
    const websocket = context.getWebSocket();

    if (websocket) {
      // Send video preview event to UI
      websocket.sendProgress({
        type: 'video_preview',
        video_path: video.video_path,
        num_frames: video.num_frames,
        fps: video.fps,
        width: video.width,
        height: video.height,
      });
    }

    return [];
  }
}

module.exports = PreviewVideo;

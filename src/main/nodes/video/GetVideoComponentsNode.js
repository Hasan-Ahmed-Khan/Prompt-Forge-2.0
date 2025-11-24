const BaseNode = require('../base/BaseNode');

class GetVideoComponentsNode extends BaseNode {
  static type = 'GetVideoComponents';
  static category = 'image/video';
  static description = 'Extract all components from a video: frames, audio, and framerate';

  static INPUT_TYPES() {
    return {
      required: {
        video: ['VIDEO']
      }
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE', 'AUDIO', 'FLOAT'];
  }

  static get RETURN_NAMES() {
    return ['images', 'audio', 'fps'];
  }

  static get CATEGORY() {
    return 'image/video';
  }

  static inputs = {
    video: { 
      type: 'VIDEO', 
      required: true,
      tooltip: 'The video to extract components from'
    }
  };

  static outputs = {
    0: { name: 'images', type: 'IMAGE' },
    1: { name: 'audio', type: 'AUDIO' },
    2: { name: 'fps', type: 'FLOAT' }
  };

  async execute(inputs) {
    const { video } = inputs;
    
    // Extract components from video
    return {
      images: video.images || null,
      audio: video.audio || null,
      fps: video.fps || 30.0
    };
  }
}

module.exports = GetVideoComponentsNode;

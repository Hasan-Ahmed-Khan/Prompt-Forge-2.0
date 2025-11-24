const BaseNode = require('../base/BaseNode');

class CreateVideoNode extends BaseNode {
  static type = 'CreateVideo';
  static category = 'image/video';
  static description = 'Create a video from images';

  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE'],
        fps: ['FLOAT', { default: 30.0, min: 1.0, max: 120.0, step: 1.0 }]
      },
      optional: {
        audio: ['AUDIO']
      }
    };
  }

  static get RETURN_TYPES() {
    return ['VIDEO'];
  }

  static get CATEGORY() {
    return 'image/video';
  }

  static inputs = {
    images: { 
      type: 'IMAGE', 
      required: true,
      tooltip: 'The images to create a video from'
    },
    fps: {
      type: 'FLOAT',
      default: 30.0,
      min: 1.0,
      max: 120.0,
      step: 1.0
    },
    audio: {
      type: 'AUDIO',
      optional: true,
      tooltip: 'The audio to add to the video'
    }
  };

  static outputs = {
    0: { name: 'VIDEO', type: 'VIDEO' }
  };

  async execute(inputs) {
    const { images, fps, audio } = inputs;
    
    return {
      video: {
        images: images,
        fps: fps,
        audio: audio || null,
        type: 'video'
      }
    };
  }
}

module.exports = CreateVideoNode;

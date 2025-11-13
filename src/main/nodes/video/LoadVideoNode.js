const BaseNode = require('../base/BaseNode');

class LoadVideoNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        video: ['STRING', { 
          default: '',
          multiline: false,
          tooltip: 'Video file to load'
        }]
      }
    };
  }

  static RETURN_TYPES = ['VIDEO'];
  static RETURN_NAMES = ['video'];
  static FUNCTION = 'load_video';
  static CATEGORY = 'image/video';

  static DESCRIPTION() {
    return 'Loads a video file from the input directory.';
  }

  async execute(inputs) {
    const { video } = inputs;
    
    if (!video) {
      throw new Error('Video file path is required');
    }

    try {
      const result = await this.pythonBridge.execute('load_video', {
        video
      });

      return { 
        video: result.video || {
          file: video,
          type: 'video'
        }
      };
    } catch (error) {
      throw new Error(`Failed to load video: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoadVideoNode;

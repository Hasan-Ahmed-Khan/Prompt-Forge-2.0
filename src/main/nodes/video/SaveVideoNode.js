const BaseNode = require('../base/BaseNode');

class SaveVideoNode extends BaseNode {
  static type = 'SaveVideo';
  static category = 'image/video';
  static description = 'Save video to the output directory';
  static isOutputNode = true;

  static inputs = {
    video: { type: 'VIDEO', required: true },
    filename_prefix: { 
      type: 'STRING', 
      default: 'video/ComfyUI',
      tooltip: 'The prefix for the file to save'
    },
    format: {
      type: 'COMBO',
      options: ['auto', 'mp4', 'webm', 'avi', 'mov', 'mkv'],
      default: 'auto',
      tooltip: 'The format to save the video as'
    },
    codec: {
      type: 'COMBO',
      options: ['auto', 'h264', 'h265', 'vp9', 'av1'],
      default: 'auto',
      tooltip: 'The codec to use for the video'
    }
  };

  static outputs = {};

  async execute(inputs) {
    const { video, filename_prefix, format, codec } = inputs;
    
    // Return UI result for preview
    return {
      ui: {
        video: [{
          filename: `${filename_prefix}.${format}`,
          subfolder: '',
          type: 'output'
        }]
      }
    };
  }
}

module.exports = SaveVideoNode;

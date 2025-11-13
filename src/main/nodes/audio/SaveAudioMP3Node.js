const BaseNode = require('../base/BaseNode');

class SaveAudioMP3Node extends BaseNode {
  static type = 'SaveAudioMP3';
  static category = 'audio';
  static description = 'Save audio as MP3 file';
  static isOutputNode = true;

  static inputs = {
    audio: { type: 'AUDIO', required: true },
    filename_prefix: { 
      type: 'STRING', 
      default: 'audio/ComfyUI'
    },
    quality: {
      type: 'COMBO',
      options: ['V0', '128k', '320k'],
      default: 'V0'
    }
  };

  static outputs = {};

  async execute(inputs) {
    const { audio, filename_prefix, quality } = inputs;
    
    return {
      ui: {
        audio: [{
          filename: `${filename_prefix}.mp3`,
          subfolder: '',
          type: 'output'
        }]
      }
    };
  }
}

module.exports = SaveAudioMP3Node;

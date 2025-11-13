const BaseNode = require('../base/BaseNode');

class SaveAudioOpusNode extends BaseNode {
  static type = 'SaveAudioOpus';
  static category = 'audio';
  static description = 'Save audio as Opus file';
  static isOutputNode = true;

  static inputs = {
    audio: { type: 'AUDIO', required: true },
    filename_prefix: { 
      type: 'STRING', 
      default: 'audio/ComfyUI'
    },
    quality: {
      type: 'COMBO',
      options: ['64k', '96k', '128k', '192k', '320k'],
      default: '128k'
    }
  };

  static outputs = {};

  async execute(inputs) {
    const { audio, filename_prefix, quality } = inputs;
    
    return {
      ui: {
        audio: [{
          filename: `${filename_prefix}.opus`,
          subfolder: '',
          type: 'output'
        }]
      }
    };
  }
}

module.exports = SaveAudioOpusNode;

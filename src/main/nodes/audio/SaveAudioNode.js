const BaseNode = require('../base/BaseNode');

class SaveAudioNode extends BaseNode {
  static type = 'SaveAudio';
  static category = 'audio';
  static description = 'Save audio as FLAC file';
  static isOutputNode = true;

  static inputs = {
    audio: { type: 'AUDIO', required: true },
    filename_prefix: { 
      type: 'STRING', 
      default: 'audio/ComfyUI'
    }
  };

  static outputs = {};

  async execute(inputs) {
    const { audio, filename_prefix } = inputs;
    
    return {
      ui: {
        audio: [{
          filename: `${filename_prefix}.flac`,
          subfolder: '',
          type: 'output'
        }]
      }
    };
  }
}

module.exports = SaveAudioNode;

const BaseNode = require('../base/BaseNode');

class PreviewAudioNode extends BaseNode {
  static type = 'PreviewAudio';
  static category = 'audio';
  static description = 'Preview audio in the UI';
  static isOutputNode = true;

  static inputs = {
    audio: { type: 'AUDIO', required: true }
  };

  static outputs = {};

  async execute(inputs) {
    const { audio } = inputs;
    
    return {
      ui: {
        audio: [{
          filename: `preview_${Date.now()}.flac`,
          subfolder: '',
          type: 'temp'
        }]
      }
    };
  }
}

module.exports = PreviewAudioNode;

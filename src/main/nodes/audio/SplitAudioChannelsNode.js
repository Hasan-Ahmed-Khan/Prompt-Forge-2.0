const BaseNode = require('../base/BaseNode');

class SplitAudioChannelsNode extends BaseNode {
  static type = 'SplitAudioChannels';
  static category = 'audio';
  static description = 'Separate audio into left and right channels';

  static inputs = {
    audio: { type: 'AUDIO', required: true }
  };

  static outputs = {
    0: { name: 'left', type: 'AUDIO' },
    1: { name: 'right', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { audio } = inputs;
    
    return {
      left: { ...audio, channel: 'left' },
      right: { ...audio, channel: 'right' }
    };
  }
}

module.exports = SplitAudioChannelsNode;

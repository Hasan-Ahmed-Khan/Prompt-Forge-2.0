const BaseNode = require('../base/BaseNode');

class AudioConcatNode extends BaseNode {
  static type = 'AudioConcat';
  static category = 'audio';
  static description = 'Concatenate two audio clips';

  static inputs = {
    audio1: { type: 'AUDIO', required: true },
    audio2: { type: 'AUDIO', required: true },
    direction: {
      type: 'COMBO',
      options: ['after', 'before'],
      default: 'after',
      tooltip: 'Whether to append audio2 after or before audio1'
    }
  };

  static outputs = {
    0: { name: 'AUDIO', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { audio1, audio2, direction } = inputs;
    
    return {
      audio: {
        audio1: audio1,
        audio2: audio2,
        direction: direction,
        operation: 'concat',
        type: 'audio'
      }
    };
  }
}

module.exports = AudioConcatNode;

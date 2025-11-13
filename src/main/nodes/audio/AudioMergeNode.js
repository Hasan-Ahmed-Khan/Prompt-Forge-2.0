const BaseNode = require('../base/BaseNode');

class AudioMergeNode extends BaseNode {
  static type = 'AudioMerge';
  static category = 'audio';
  static description = 'Combine two audio tracks by overlaying their waveforms';

  static inputs = {
    audio1: { type: 'AUDIO', required: true },
    audio2: { type: 'AUDIO', required: true },
    merge_method: {
      type: 'COMBO',
      options: ['add', 'mean', 'subtract', 'multiply'],
      default: 'add',
      tooltip: 'The method used to combine the audio waveforms'
    }
  };

  static outputs = {
    0: { name: 'AUDIO', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { audio1, audio2, merge_method } = inputs;
    
    return {
      audio: {
        audio1: audio1,
        audio2: audio2,
        merge_method: merge_method,
        operation: 'merge',
        type: 'audio'
      }
    };
  }
}

module.exports = AudioMergeNode;

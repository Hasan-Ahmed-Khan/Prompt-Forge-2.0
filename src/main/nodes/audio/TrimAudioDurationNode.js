const BaseNode = require('../base/BaseNode');

class TrimAudioDurationNode extends BaseNode {
  static type = 'TrimAudioDuration';
  static category = 'audio';
  static description = 'Trim audio to a specific time range';

  static inputs = {
    audio: { type: 'AUDIO', required: true },
    start_index: {
      type: 'FLOAT',
      default: 0.0,
      min: -Infinity,
      max: Infinity,
      step: 0.01,
      tooltip: 'Start time in seconds, can be negative to count from the end'
    },
    duration: {
      type: 'FLOAT',
      default: 60.0,
      min: 0.0,
      step: 0.01,
      tooltip: 'Duration in seconds'
    }
  };

  static outputs = {
    0: { name: 'AUDIO', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { audio, start_index, duration } = inputs;
    
    return {
      audio: {
        ...audio,
        start_index: start_index,
        duration: duration
      }
    };
  }
}

module.exports = TrimAudioDurationNode;

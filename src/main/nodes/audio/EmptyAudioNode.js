const BaseNode = require('../base/BaseNode');

class EmptyAudioNode extends BaseNode {
  static type = 'EmptyAudio';
  static category = 'audio';
  static description = 'Create an empty audio clip';

  static inputs = {
    duration: {
      type: 'FLOAT',
      default: 60.0,
      min: 0.0,
      max: Infinity,
      step: 0.01,
      tooltip: 'Duration of the empty audio clip in seconds'
    },
    sample_rate: {
      type: 'INT',
      default: 44100,
      tooltip: 'Sample rate of the empty audio clip'
    },
    channels: {
      type: 'INT',
      default: 2,
      min: 1,
      max: 2,
      tooltip: 'Number of audio channels (1 for mono, 2 for stereo)'
    }
  };

  static outputs = {
    0: { name: 'AUDIO', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { duration, sample_rate, channels } = inputs;
    
    const num_samples = Math.round(duration * sample_rate);
    
    return {
      audio: {
        waveform: null, // Will be created as zeros by Python backend
        sample_rate: sample_rate,
        channels: channels,
        num_samples: num_samples,
        type: 'audio'
      }
    };
  }
}

module.exports = EmptyAudioNode;

const BaseNode = require('../base/BaseNode');

class AudioAdjustVolumeNode extends BaseNode {
  static type = 'AudioAdjustVolume';
  static category = 'audio';
  static description = 'Adjust audio volume in decibels';

  static inputs = {
    audio: { type: 'AUDIO', required: true },
    volume: {
      type: 'INT',
      default: 0,
      min: -100,
      max: 100,
      tooltip: 'Volume adjustment in decibels (dB). 0 = no change, +6 = double, -6 = half'
    }
  };

  static outputs = {
    0: { name: 'AUDIO', type: 'AUDIO' }
  };

  async execute(inputs) {
    const { audio, volume } = inputs;
    
    if (volume === 0) {
      return { audio };
    }
    
    return {
      audio: {
        ...audio,
        volume_adjustment: volume
      }
    };
  }
}

module.exports = AudioAdjustVolumeNode;

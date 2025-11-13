const BaseNode = require('../base/BaseNode');

class EmptyLatentAudioNode extends BaseNode {
  static type = 'EmptyLatentAudio';
  static category = 'latent/audio';
  static description = 'Create empty latent audio for generation';

  static inputs = {
    seconds: {
      type: 'FLOAT',
      default: 47.6,
      min: 1.0,
      max: 1000.0,
      step: 0.1
    },
    batch_size: {
      type: 'INT',
      default: 1,
      min: 1,
      max: 4096,
      tooltip: 'The number of latent images in the batch'
    }
  };

  static outputs = {
    0: { name: 'LATENT', type: 'LATENT' }
  };

  async execute(inputs) {
    const { seconds, batch_size } = inputs;
    
    // Calculate latent length: (seconds * 44100 / 2048) / 2 * 2
    const length = Math.round((seconds * 44100 / 2048) / 2) * 2;
    
    return {
      latent: {
        samples: null, // Will be created by Python backend
        batch_size: batch_size,
        length: length,
        type: 'audio'
      }
    };
  }
}

module.exports = EmptyLatentAudioNode;

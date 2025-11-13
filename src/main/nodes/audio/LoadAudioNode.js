const BaseNode = require('../base/BaseNode');

class LoadAudioNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        audio: ['STRING', { 
          default: '',
          multiline: false,
          tooltip: 'Audio file to load'
        }]
      }
    };
  }

  static RETURN_TYPES = ['AUDIO'];
  static RETURN_NAMES = ['audio'];
  static FUNCTION = 'load_audio';
  static CATEGORY = 'audio';

  static DESCRIPTION() {
    return 'Loads an audio file from the input directory.';
  }

  async execute(inputs) {
    const { audio } = inputs;
    
    if (!audio) {
      throw new Error('Audio file path is required');
    }

    try {
      const result = await this.pythonBridge.execute('load_audio', {
        audio
      });

      return { 
        audio: result.audio || {
          file: audio,
          waveform: null,
          sample_rate: 44100,
          type: 'audio'
        }
      };
    } catch (error) {
      throw new Error(`Failed to load audio: ${error.message}`);
    }
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LoadAudioNode;

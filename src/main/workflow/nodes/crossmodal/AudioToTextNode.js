/**
 * AudioToTextNode - Convert audio to text (transcription)
 */

const BaseNode = require('../BaseNode');

class AudioToTextNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        audio: ['AUDIO'],
      },
      optional: {
        model: [['whisper', 'whisper-large', 'google-stt', 'azure-stt'], { default: 'whisper' }],
        language: ['STRING', { default: 'auto' }],
        task: [['transcribe', 'translate'], { default: 'transcribe' }],
        timestamp: ['BOOLEAN', { default: false }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['STRING'];
  }

  static get RETURN_NAMES() {
    return ['text'];
  }

  static get FUNCTION() {
    return 'transcribe';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Audio to Text';
  }

  static get DESCRIPTION() {
    return 'Transcribe audio to text using speech recognition models';
  }

  async transcribe(audio, model = 'whisper', language = 'auto', task = 'transcribe', timestamp = false) {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Call Python bridge for audio transcription
    const result = await pythonBridge.execute('audio_to_text', {
      audio,
      model,
      language,
      task,
      timestamp,
    });

    return [result.text];
  }
}

module.exports = AudioToTextNode;

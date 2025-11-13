/**
 * TextToSpeechNode - Convert text to speech audio
 */

const BaseNode = require('../BaseNode');

class TextToSpeechNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { multiline: true }],
        voice: ['STRING', { default: 'default' }],
      },
      optional: {
        model: [['bark', 'elevenlabs', 'openai-tts', 'google-tts'], { default: 'bark' }],
        language: ['STRING', { default: 'en' }],
        speed: ['FLOAT', { default: 1.0, min: 0.25, max: 4.0, step: 0.05 }],
        emotion: [['neutral', 'happy', 'sad', 'angry', 'excited'], { default: 'neutral' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['AUDIO'];
  }

  static get RETURN_NAMES() {
    return ['audio'];
  }

  static get FUNCTION() {
    return 'convert';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Text to Speech';
  }

  static get DESCRIPTION() {
    return 'Convert text to speech audio using TTS models';
  }

  async convert(text, voice, model = 'bark', language = 'en', speed = 1.0, emotion = 'neutral') {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Call Python bridge for text-to-speech
    const result = await pythonBridge.execute('text_to_speech', {
      text,
      voice,
      model,
      language,
      speed,
      emotion,
    });

    return [result.audio];
  }
}

module.exports = TextToSpeechNode;

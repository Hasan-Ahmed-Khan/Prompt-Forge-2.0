/**
 * ImageCaption Node - Generate captions for images
 * Supports local models (BLIP, GIT) and cloud APIs (GPT-4V, Gemini Vision)
 */

const BaseNode = require('../BaseNode');

class ImageCaption extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        model: [['blip', 'blip2', 'git-large', 'gpt4v', 'gemini-vision'], { default: 'blip2' }],
      },
      optional: {
        prompt: ['STRING', { default: '', multiline: true }],
        max_length: ['INT', { default: 50, min: 10, max: 200 }],
        temperature: ['FLOAT', { default: 1.0, min: 0.1, max: 2.0, step: 0.1 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['STRING'];
  }

  static RETURN_NAMES() {
    return ['caption'];
  }

  static get FUNCTION() {
    return 'generate_caption';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Generate descriptive captions for images using various models';
  }

  async generate_caption(image, model, prompt = '', max_length = 50, temperature = 1.0) {
    try {
      // Send to Python for image captioning
      const result = await this.context.pythonBridge.sendCommand('generate_caption', {
        image,
        model,
        prompt,
        max_length,
        temperature,
      });

      return [result.caption];
    } catch (error) {
      throw new Error(`Failed to generate caption: ${error.message}`);
    }
  }
}

module.exports = ImageCaption;

/**
 * ImageToTextNode - Convert image to text description (captioning)
 */

const BaseNode = require('../BaseNode');

class ImageToTextNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
      },
      optional: {
        model: [['blip', 'git', 'llava', 'gpt4v', 'gemini-vision'], { default: 'blip' }],
        max_length: ['INT', { default: 100, min: 10, max: 500 }],
        detail_level: [['low', 'medium', 'high'], { default: 'medium' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['STRING'];
  }

  static get RETURN_NAMES() {
    return ['caption'];
  }

  static get FUNCTION() {
    return 'convert';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Image to Text';
  }

  static get DESCRIPTION() {
    return 'Generate text description from image using vision models';
  }

  async convert(image, model = 'blip', max_length = 100, detail_level = 'medium') {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Call Python bridge for image captioning
    const result = await pythonBridge.execute('image_to_text', {
      image,
      model,
      max_length,
      detail_level,
    });

    return [result.caption];
  }
}

module.exports = ImageToTextNode;

/**
 * CLIPInterrogate Node - Generate text prompts from images using CLIP
 * Analyzes image content and suggests descriptive prompts
 */

const BaseNode = require('../BaseNode');

class CLIPInterrogate extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        mode: [['fast', 'best', 'classic', 'negative'], { default: 'best' }],
      },
      optional: {
        max_flavors: ['INT', { default: 32, min: 1, max: 128 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['STRING'];
  }

  static RETURN_NAMES() {
    return ['prompt'];
  }

  static get FUNCTION() {
    return 'interrogate';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Generate descriptive prompts from images using CLIP interrogation';
  }

  async interrogate(image, mode, max_flavors = 32) {
    try {
      // Send to Python for CLIP interrogation
      const result = await this.context.pythonBridge.sendCommand('clip_interrogate', {
        image,
        mode,
        max_flavors,
      });

      return [result.prompt];
    } catch (error) {
      throw new Error(`Failed to interrogate image: ${error.message}`);
    }
  }
}

module.exports = CLIPInterrogate;

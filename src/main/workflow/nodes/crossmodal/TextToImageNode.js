/**
 * TextToImageNode - Convert text to image using text-to-image models
 */

const BaseNode = require('../BaseNode');

class TextToImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { multiline: true }],
        model: ['STRING', { default: 'stable-diffusion' }],
      },
      optional: {
        negative_prompt: ['STRING', { multiline: true, default: '' }],
        width: ['INT', { default: 512, min: 64, max: 2048, step: 64 }],
        height: ['INT', { default: 512, min: 64, max: 2048, step: 64 }],
        steps: ['INT', { default: 20, min: 1, max: 150 }],
        cfg_scale: ['FLOAT', { default: 7.0, min: 1.0, max: 30.0, step: 0.5 }],
        seed: ['INT', { default: -1 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get RETURN_NAMES() {
    return ['image'];
  }

  static get FUNCTION() {
    return 'convert';
  }

  static get CATEGORY() {
    return 'crossmodal/conversion';
  }

  static get DISPLAY_NAME() {
    return 'Text to Image';
  }

  static get DESCRIPTION() {
    return 'Convert text prompt to image using text-to-image models';
  }

  async convert(text, model, negative_prompt = '', width = 512, height = 512, steps = 20, cfg_scale = 7.0, seed = -1) {
    const context = this.getContext();
    const pythonBridge = context.pythonBridge;

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Generate seed if not provided
    const actualSeed = seed === -1 ? Math.floor(Math.random() * 2147483647) : seed;

    // Call Python bridge for text-to-image generation
    const result = await pythonBridge.execute('text_to_image', {
      prompt: text,
      negative_prompt,
      model,
      width,
      height,
      steps,
      cfg_scale,
      seed: actualSeed,
    });

    return [result.image];
  }
}

module.exports = TextToImageNode;

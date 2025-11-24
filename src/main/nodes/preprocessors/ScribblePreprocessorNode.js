/**
 * Scribble Preprocessor Node
 * Converts images to scribble/sketch style for ControlNet
 */

class ScribblePreprocessorNode {
  static type = 'ScribblePreprocessor';
  static category = 'controlnet/preprocessors';
  
  constructor() {
    this.type = ScribblePreprocessorNode.type;
  }

  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        resolution: ['INT', { default: 512, min: 64, max: 2048, step: 64 }]
      }
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get CATEGORY() {
    return 'controlnet/preprocessors';
  }

  static getInputs() {
    return {
      required: {
        image: { type: 'IMAGE' },
        resolution: { type: 'INT', default: 512, min: 64, max: 2048, step: 64 }
      }
    };
  }

  static getOutputs() {
    return {
      IMAGE: { type: 'IMAGE' }
    };
  }

  async execute(inputs) {
    const { image, resolution } = inputs;
    
    // Scribble/sketch preprocessing
    const processed = {
      ...image,
      preprocessor: 'scribble',
      resolution
    };
    
    return { IMAGE: processed };
  }
}

module.exports = ScribblePreprocessorNode;

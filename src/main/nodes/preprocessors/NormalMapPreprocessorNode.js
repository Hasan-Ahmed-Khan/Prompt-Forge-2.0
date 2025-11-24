/**
 * Normal Map Preprocessor Node
 * Generates normal maps from images for ControlNet
 */

class NormalMapPreprocessorNode {
  static type = 'NormalMapPreprocessor';
  static category = 'controlnet/preprocessors';
  
  constructor() {
    this.type = NormalMapPreprocessorNode.type;
  }

  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        bg_threshold: ['FLOAT', { default: 0.4, min: 0.0, max: 1.0, step: 0.01 }]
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
        bg_threshold: { type: 'FLOAT', default: 0.4, min: 0.0, max: 1.0, step: 0.01 }
      }
    };
  }

  static getOutputs() {
    return {
      IMAGE: { type: 'IMAGE' }
    };
  }

  async execute(inputs) {
    const { image, bg_threshold } = inputs;
    
    // Normal map generation preprocessing
    const processed = {
      ...image,
      preprocessor: 'normal_map',
      bg_threshold
    };
    
    return { IMAGE: processed };
  }
}

module.exports = NormalMapPreprocessorNode;

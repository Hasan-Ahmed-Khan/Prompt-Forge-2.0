/**
 * HED Preprocessor Node
 * Holistically-Nested Edge Detection for ControlNet
 */

class HEDPreprocessorNode {
  static type = 'HEDPreprocessor';
  static category = 'controlnet/preprocessors';
  
  constructor() {
    this.type = HEDPreprocessorNode.type;
  }

  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        safe: [['enable', 'disable'], { default: 'enable' }]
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
        safe: { type: 'COMBO', options: ['enable', 'disable'], default: 'enable' }
      }
    };
  }

  static getOutputs() {
    return {
      IMAGE: { type: 'IMAGE' }
    };
  }

  async execute(inputs) {
    const { image, safe } = inputs;
    
    // HED edge detection preprocessing
    const processed = {
      ...image,
      preprocessor: 'hed',
      safe_mode: safe === 'enable'
    };
    
    return { IMAGE: processed };
  }
}

module.exports = HEDPreprocessorNode;

/**
 * Color Correct Node
 * Adjusts color balance, brightness, contrast, saturation
 */

class ColorCorrectNode {
  static type = 'ColorCorrect';
  static category = 'image/postprocessing';
  
  constructor() {
    this.type = ColorCorrectNode.type;
  }

  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
        brightness: ['FLOAT', { default: 0.0, min: -1.0, max: 1.0, step: 0.01 }],
        contrast: ['FLOAT', { default: 1.0, min: 0.0, max: 2.0, step: 0.01 }],
        saturation: ['FLOAT', { default: 1.0, min: 0.0, max: 2.0, step: 0.01 }],
        hue: ['FLOAT', { default: 0.0, min: -180.0, max: 180.0, step: 1.0 }]
      }
    };
  }

  static get RETURN_TYPES() {
    return ['IMAGE'];
  }

  static get CATEGORY() {
    return 'image/postprocessing';
  }

  static getInputs() {
    return {
      required: {
        image: { type: 'IMAGE' },
        brightness: { type: 'FLOAT', default: 0.0, min: -1.0, max: 1.0, step: 0.01 },
        contrast: { type: 'FLOAT', default: 1.0, min: 0.0, max: 2.0, step: 0.01 },
        saturation: { type: 'FLOAT', default: 1.0, min: 0.0, max: 2.0, step: 0.01 },
        hue: { type: 'FLOAT', default: 0.0, min: -180.0, max: 180.0, step: 1.0 }
      }
    };
  }

  static getOutputs() {
    return {
      IMAGE: { type: 'IMAGE' }
    };
  }

  async execute(inputs) {
    const { image, brightness, contrast, saturation, hue } = inputs;
    
    // Apply color corrections
    // In production, this would use image processing libraries
    const corrected = {
      ...image,
      adjustments: { brightness, contrast, saturation, hue }
    };
    
    return { IMAGE: corrected };
  }
}

module.exports = ColorCorrectNode;

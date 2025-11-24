const BaseNode = require('../base/BaseNode');

class SaveWEBMNode extends BaseNode {
  static type = 'SaveWEBM';
  static category = 'image/video';
  static description = 'Save images as WEBM video';
  static isOutputNode = true;
  static experimental = true;

  static INPUT_TYPES() {
    return {
      required: {
        images: ['IMAGE'],
        filename_prefix: ['STRING', { default: 'ComfyUI' }],
        codec: [['vp9', 'av1'], { default: 'vp9' }],
        fps: ['FLOAT', { default: 24.0, min: 0.01, max: 1000.0, step: 0.01 }],
        crf: ['FLOAT', { default: 32.0, min: 0, max: 63.0, step: 1 }]
      }
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get OUTPUT_NODE() {
    return true;
  }

  static get CATEGORY() {
    return 'image/video';
  }

  static inputs = {
    images: { type: 'IMAGE', required: true },
    filename_prefix: { 
      type: 'STRING', 
      default: 'ComfyUI'
    },
    codec: {
      type: 'COMBO',
      options: ['vp9', 'av1'],
      default: 'vp9'
    },
    fps: {
      type: 'FLOAT',
      default: 24.0,
      min: 0.01,
      max: 1000.0,
      step: 0.01
    },
    crf: {
      type: 'FLOAT',
      default: 32.0,
      min: 0,
      max: 63.0,
      step: 1,
      tooltip: 'Higher crf means lower quality with smaller file size'
    }
  };

  static outputs = {};

  async execute(inputs) {
    const { images, filename_prefix, codec, fps, crf } = inputs;
    
    return {
      ui: {
        video: [{
          filename: `${filename_prefix}.webm`,
          subfolder: '',
          type: 'output'
        }]
      }
    };
  }
}

module.exports = SaveWEBMNode;

/**
 * @fileoverview DualCLIPLoader node for loading dual CLIP models
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * DualCLIPLoader node - loads two CLIP models for dual text encoding
 */
class DualCLIPLoaderNode extends ComfyNode {
  static type = 'DualCLIPLoader';
  static category = 'advanced/loaders';

  static getInputSpec() {
    return {
      required: {
        clip_name1: { type: 'STRING', default: '' },
        clip_name2: { type: 'STRING', default: '' },
        type: {
          type: 'COMBO',
          options: ['sdxl', 'sd3', 'flux']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['CLIP'];
  }

  async execute(inputs) {
    const { clip_name1, clip_name2, type } = inputs;

    return this.callPythonNode('DualCLIPLoader', {
      clip_name1,
      clip_name2,
      type
    });
  }
}

module.exports = { DualCLIPLoaderNode };

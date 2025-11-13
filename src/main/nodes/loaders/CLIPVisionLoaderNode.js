/**
 * @fileoverview CLIPVisionLoader node for loading CLIP vision models
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * CLIPVisionLoader node - loads a CLIP vision encoder model
 */
class CLIPVisionLoaderNode extends ComfyNode {
  static type = 'CLIPVisionLoader';
  static category = 'loaders';

  static getInputSpec() {
    return {
      required: {
        clip_name: { type: 'STRING', default: '' }
      }
    };
  }

  static getOutputSpec() {
    return ['CLIP_VISION'];
  }

  async execute(inputs) {
    const { clip_name } = inputs;

    return this.callPythonNode('CLIPVisionLoader', {
      clip_name
    });
  }
}

module.exports = { CLIPVisionLoaderNode };

/**
 * @fileoverview CLIPLoader node for loading CLIP models
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * CLIPLoader node - loads a CLIP text encoder model
 */
class CLIPLoaderNode extends ComfyNode {
  static type = 'CLIPLoader';
  static category = 'advanced/loaders';

  static getInputSpec() {
    return {
      required: {
        clip_name: { type: 'STRING', default: '' },
        type: {
          type: 'COMBO',
          options: ['stable_diffusion', 'stable_cascade', 'sd3', 'stable_audio']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['CLIP'];
  }

  async execute(inputs) {
    const { clip_name, type } = inputs;

    return this.callPythonNode('CLIPLoader', {
      clip_name,
      type
    });
  }
}

module.exports = { CLIPLoaderNode };

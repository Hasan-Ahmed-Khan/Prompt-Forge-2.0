/**
 * @fileoverview LatentBlend node for blending latents
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * LatentBlend node - blends two latent images
 */
class LatentBlendNode extends ComfyNode {
  static type = 'LatentBlend';
  static category = 'latent';

  static getInputSpec() {
    return {
      required: {
        samples1: { type: 'LATENT' },
        samples2: { type: 'LATENT' },
        blend_factor: { type: 'FLOAT', default: 0.5, min: 0, max: 1.0, step: 0.01 }
      }
    };
  }

  static getOutputSpec() {
    return ['LATENT'];
  }

  async execute(inputs) {
    const { samples1, samples2, blend_factor } = inputs;

    return this.callPythonNode('LatentBlend', {
      samples1,
      samples2,
      blend_factor
    });
  }
}

module.exports = { LatentBlendNode };

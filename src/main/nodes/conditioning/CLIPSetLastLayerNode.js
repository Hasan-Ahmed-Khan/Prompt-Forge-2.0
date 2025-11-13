/**
 * @fileoverview CLIPSetLastLayer node for setting CLIP layer cutoff
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * CLIPSetLastLayer node - sets which CLIP layer to stop at
 */
class CLIPSetLastLayerNode extends ComfyNode {
  static type = 'CLIPSetLastLayer';
  static category = 'conditioning';

  static getInputSpec() {
    return {
      required: {
        clip: { type: 'CLIP' },
        stop_at_clip_layer: { type: 'INT', default: -1, min: -24, max: -1 }
      }
    };
  }

  static getOutputSpec() {
    return ['CLIP'];
  }

  async execute(inputs) {
    const { clip, stop_at_clip_layer } = inputs;

    return this.callPythonNode('CLIPSetLastLayer', {
      clip,
      stop_at_clip_layer
    });
  }
}

module.exports = { CLIPSetLastLayerNode };

/**
 * @fileoverview UNETLoader node for loading UNET models
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * UNETLoader node - loads a UNET diffusion model
 */
class UNETLoaderNode extends ComfyNode {
  static type = 'UNETLoader';
  static category = 'advanced/loaders';

  static getInputSpec() {
    return {
      required: {
        unet_name: { type: 'STRING', default: '' },
        weight_dtype: {
          type: 'COMBO',
          options: ['default', 'fp8_e4m3fn', 'fp8_e4m3fn_fast', 'fp8_e5m2']
        }
      }
    };
  }

  static getOutputSpec() {
    return ['MODEL'];
  }

  async execute(inputs) {
    const { unet_name, weight_dtype } = inputs;

    return this.callPythonNode('UNETLoader', {
      unet_name,
      weight_dtype
    });
  }
}

module.exports = { UNETLoaderNode };

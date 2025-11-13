/**
 * @fileoverview StyleModelLoader node for loading style models
 */

const { ComfyNode } = require('../base/ComfyNode');

/**
 * StyleModelLoader node - loads a style transfer model
 */
class StyleModelLoaderNode extends ComfyNode {
  static type = 'StyleModelLoader';
  static category = 'loaders';

  static getInputSpec() {
    return {
      required: {
        style_model_name: { type: 'STRING', default: '' }
      }
    };
  }

  static getOutputSpec() {
    return ['STYLE_MODEL'];
  }

  async execute(inputs) {
    const { style_model_name } = inputs;

    return this.callPythonNode('StyleModelLoader', {
      style_model_name
    });
  }
}

module.exports = { StyleModelLoaderNode };

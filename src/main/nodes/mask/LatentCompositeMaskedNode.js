const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class LatentCompositeMaskedNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        destination: ['LATENT'],
        source: ['LATENT'],
        x: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        y: ['INT', { default: 0, min: 0, max: MAX_RESOLUTION, step: 8 }],
        resize_source: ['BOOLEAN', { default: false }]
      },
      optional: {
        mask: ['MASK']
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static FUNCTION() {
    return 'composite';
  }

  static CATEGORY() {
    return 'latent';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('latent_composite_masked', inputs);
    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LatentCompositeMaskedNode;

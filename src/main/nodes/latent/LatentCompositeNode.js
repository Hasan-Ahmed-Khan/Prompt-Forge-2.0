/**
 * Latent Composite Node
 * Composites one latent image onto another at a specified position
 */

const BaseNode = require('../base/BaseNode');

const MAX_RESOLUTION = 16384;

class LatentCompositeNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples_to: ['LATENT', { tooltip: 'The base latent image to composite onto.' }],
        samples_from: ['LATENT', { tooltip: 'The latent image to composite from.' }],
        x: ['INT', { 
          default: 0, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'X position to place the composite.' 
        }],
        y: ['INT', { 
          default: 0, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Y position to place the composite.' 
        }],
        feather: ['INT', { 
          default: 0, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Feathering amount for smooth blending at edges.' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static RETURN_NAMES() {
    return ['latent'];
  }

  static FUNCTION() {
    return 'composite';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Composites one latent image onto another at a specified position with optional feathering.';
  }

  async execute(inputs) {
    const { samples_to, samples_from, x, y, feather } = inputs;

    if (!samples_to || !samples_from) {
      throw new Error('Both samples_to and samples_from are required');
    }

    // Call Python bridge to composite latents
    const result = await this.pythonBridge.execute('latent_composite', {
      samples_to,
      samples_from,
      x,
      y,
      feather
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = LatentCompositeNode;

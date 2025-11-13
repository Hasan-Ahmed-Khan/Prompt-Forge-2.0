/**
 * Empty Latent Image Node
 * Creates a new batch of empty latent images
 */

const BaseNode = require('../base/BaseNode');

const MAX_RESOLUTION = 16384;

class EmptyLatentImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ['INT', { 
          default: 512, 
          min: 16, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'The width of the latent images in pixels.' 
        }],
        height: ['INT', { 
          default: 512, 
          min: 16, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'The height of the latent images in pixels.' 
        }],
        batch_size: ['INT', { 
          default: 1, 
          min: 1, 
          max: 4096,
          tooltip: 'The number of latent images in the batch.' 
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
    return 'generate';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Create a new batch of empty latent images to be denoised via sampling.';
  }

  async execute(inputs) {
    const { width, height, batch_size } = inputs;

    // Call Python bridge to create empty latent
    const result = await this.pythonBridge.execute('empty_latent_image', {
      width,
      height,
      batch_size
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = EmptyLatentImageNode;

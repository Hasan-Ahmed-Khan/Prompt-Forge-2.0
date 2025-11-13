/**
 * Conditioning Set Area Node
 * Sets a specific area for conditioning to apply
 */

const BaseNode = require('../base/BaseNode');

const MAX_RESOLUTION = 16384;

class ConditioningSetAreaNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: ['CONDITIONING', { tooltip: 'The conditioning to modify.' }],
        width: ['INT', { 
          default: 64, 
          min: 64, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Width of the area in pixels.'
        }],
        height: ['INT', { 
          default: 64, 
          min: 64, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Height of the area in pixels.'
        }],
        x: ['INT', { 
          default: 0, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'X coordinate of the area.'
        }],
        y: ['INT', { 
          default: 0, 
          min: 0, 
          max: MAX_RESOLUTION, 
          step: 8,
          tooltip: 'Y coordinate of the area.'
        }],
        strength: ['FLOAT', { 
          default: 1.0, 
          min: 0.0, 
          max: 10.0, 
          step: 0.01,
          tooltip: 'Strength of the conditioning in this area.'
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static RETURN_NAMES() {
    return ['conditioning'];
  }

  static FUNCTION() {
    return 'append';
  }

  static CATEGORY() {
    return 'conditioning';
  }

  static DESCRIPTION() {
    return 'Sets a specific rectangular area where the conditioning should apply with a given strength.';
  }

  async execute(inputs) {
    const { conditioning, width, height, x, y, strength } = inputs;
    
    if (!conditioning) {
      throw new Error('Conditioning input is required');
    }

    // Call Python bridge to set conditioning area
    const result = await this.pythonBridge.execute('conditioning_set_area', {
      conditioning,
      width,
      height,
      x,
      y,
      strength
    });

    return { conditioning: result.conditioning };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = ConditioningSetAreaNode;

/**
 * MultiControlNet - Apply multiple ControlNets simultaneously
 * Allows combining different control types (e.g., pose + depth)
 */

const BaseNode = require('../BaseNode');

class MultiControlNet extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: ['CONDITIONING'],
      },
      optional: {
        control_net_1: ['CONTROL_NET'],
        image_1: ['IMAGE'],
        strength_1: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }],
        control_net_2: ['CONTROL_NET'],
        image_2: ['IMAGE'],
        strength_2: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }],
        control_net_3: ['CONTROL_NET'],
        image_3: ['IMAGE'],
        strength_3: ['FLOAT', { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static get FUNCTION() {
    return 'apply_multi_controlnet';
  }

  static get CATEGORY() {
    return 'controlnet';
  }

  static get DESCRIPTION() {
    return 'Apply multiple ControlNets simultaneously for combined control';
  }

  async apply_multi_controlnet(
    conditioning,
    control_net_1 = null,
    image_1 = null,
    strength_1 = 1.0,
    control_net_2 = null,
    image_2 = null,
    strength_2 = 1.0,
    control_net_3 = null,
    image_3 = null,
    strength_3 = 1.0
  ) {
    try {
      // Collect ControlNets to apply
      const controlnets = [];
      
      if (control_net_1 && image_1) {
        controlnets.push({ control_net: control_net_1, image: image_1, strength: strength_1 });
      }
      if (control_net_2 && image_2) {
        controlnets.push({ control_net: control_net_2, image: image_2, strength: strength_2 });
      }
      if (control_net_3 && image_3) {
        controlnets.push({ control_net: control_net_3, image: image_3, strength: strength_3 });
      }

      if (controlnets.length === 0) {
        // No ControlNets to apply, return original conditioning
        return [conditioning];
      }

      // Send to Python for multi-ControlNet application
      const result = await this.context.pythonBridge.sendCommand('apply_multi_controlnet', {
        conditioning,
        controlnets,
      });

      return [result.conditioning];
    } catch (error) {
      throw new Error(`Failed to apply multi-ControlNet: ${error.message}`);
    }
  }
}

module.exports = MultiControlNet;

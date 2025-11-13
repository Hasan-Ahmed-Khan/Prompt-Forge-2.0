/**
 * ControlNetLoader - Load ControlNet model
 */

const BaseNode = require('../BaseNode');

class ControlNetLoader extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        control_net_name: ['STRING', { default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['CONTROL_NET'];
  }

  static get RETURN_NAMES() {
    return ['control_net'];
  }

  static get FUNCTION() {
    return 'load_controlnet';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DISPLAY_NAME() {
    return 'Load ControlNet';
  }

  static get DESCRIPTION() {
    return 'Load a ControlNet model';
  }

  async load_controlnet(control_net_name) {
    const context = this.getContext();
    const controlnet = await context.loadModel(control_net_name, 'controlnet');
    return [controlnet];
  }
}

module.exports = ControlNetLoader;

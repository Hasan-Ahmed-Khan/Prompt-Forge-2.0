const BaseNode = require('../base/BaseNode');
const MAX_RESOLUTION = 16384;

class EmptyImageNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }],
        height: ['INT', { default: 512, min: 1, max: MAX_RESOLUTION, step: 1 }],
        batch_size: ['INT', { default: 1, min: 1, max: 4096 }],
        color: ['INT', { default: 0, min: 0, max: 0xFFFFFF, step: 1, display: 'color' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static FUNCTION() {
    return 'generate';
  }

  static CATEGORY() {
    return 'image';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('empty_image', inputs);
    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = EmptyImageNode;

/**
 * Painter Node
 * Interactive painting/masking node for image editing
 * Source: ComfyUI custom nodes
 */

const BaseNode = require('../base/BaseNode');

class PainterNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE', { tooltip: 'Input image to paint on' }]
      },
      optional: {
        mask: ['MASK', { tooltip: 'Optional mask input' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE', 'MASK'];
  }

  static RETURN_NAMES() {
    return ['image', 'mask'];
  }

  static FUNCTION() {
    return 'paint';
  }

  static CATEGORY() {
    return 'image/editing';
  }

  static DESCRIPTION() {
    return 'Interactive painting and masking tool for image editing workflows.';
  }

  async execute(inputs) {
    const result = await this.pythonBridge.execute('painter', inputs);
    return { 
      image: result.image,
      mask: result.mask 
    };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = PainterNode;

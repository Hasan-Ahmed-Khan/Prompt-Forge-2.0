/**
 * CLIPSetLastLayer - Set which layer of CLIP to use
 */

const BaseNode = require('../BaseNode');

class CLIPSetLastLayer extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        clip: ['CLIP'],
        stop_at_clip_layer: ['INT', { default: -1, min: -24, max: -1 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['CLIP'];
  }

  static get RETURN_NAMES() {
    return ['clip'];
  }

  static get FUNCTION() {
    return 'set_last_layer';
  }

  static get CATEGORY() {
    return 'conditioning';
  }

  static get DISPLAY_NAME() {
    return 'CLIP Set Last Layer';
  }

  static get DESCRIPTION() {
    return 'Set which layer of CLIP to use for text encoding';
  }

  async set_last_layer(clip, stop_at_clip_layer) {
    const context = this.getContext();
    const pythonBridge = context.getPythonBridge();

    if (!pythonBridge) {
      throw new Error('Python bridge not available');
    }

    // Set CLIP layer through Python bridge
    const result = await pythonBridge.setClipLayer({
      clip,
      stop_at_clip_layer,
    });

    return [result.clip];
  }
}

module.exports = CLIPSetLastLayer;

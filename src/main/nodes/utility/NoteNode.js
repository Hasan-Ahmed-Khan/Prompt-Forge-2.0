/**
 * Note Node
 * Adds text notes to workflows for documentation
 */

const BaseNode = require('../base/BaseNode');

class NoteNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { 
          multiline: true,
          default: '',
          tooltip: 'Note text for documentation.' 
        }]
      }
    };
  }

  static RETURN_TYPES() {
    return [];
  }

  static RETURN_NAMES() {
    return [];
  }

  static FUNCTION() {
    return 'note';
  }

  static CATEGORY() {
    return 'utils';
  }

  static DESCRIPTION() {
    return 'Adds text notes to workflows for documentation purposes. Does not affect execution.';
  }

  async execute(inputs) {
    // Note node doesn't produce output, just stores text
    return {};
  }
}

module.exports = NoteNode;

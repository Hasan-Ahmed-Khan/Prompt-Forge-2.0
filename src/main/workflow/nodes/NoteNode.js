/**
 * NoteNode - Documentation node (no execution)
 */

const BaseNode = require('./BaseNode');

class NoteNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        text: ['STRING', { multiline: true, default: '' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get FUNCTION() {
    return 'execute';
  }

  static get CATEGORY() {
    return 'utils';
  }

  static get DISPLAY_NAME() {
    return 'Note';
  }

  static get DESCRIPTION() {
    return 'Add notes and documentation to workflows';
  }

  async execute(text) {
    // Note nodes don't produce output, just documentation
    return [];
  }
}

module.exports = NoteNode;

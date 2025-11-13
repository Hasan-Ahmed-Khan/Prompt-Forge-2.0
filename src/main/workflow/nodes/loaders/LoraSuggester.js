/**
 * LoraSuggester - Suggest LoRAs based on prompt
 * Analyzes prompt and recommends appropriate LoRAs
 */

const BaseNode = require('../BaseNode');

class LoraSuggester extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        prompt: ['STRING', { default: '', multiline: true }],
        max_suggestions: ['INT', { default: 3, min: 1, max: 10 }],
      },
      optional: {
        category_filter: [['all', 'style', 'character', 'concept', 'clothing'], { default: 'all' }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['STRING', 'STRING'];
  }

  static RETURN_NAMES() {
    return ['suggestions', 'reasoning'];
  }

  static get FUNCTION() {
    return 'suggest_loras';
  }

  static get CATEGORY() {
    return 'loaders';
  }

  static get DESCRIPTION() {
    return 'Analyze prompt and suggest appropriate LoRAs';
  }

  async suggest_loras(prompt, max_suggestions, category_filter = 'all') {
    try {
      // Send to Python for LoRA suggestion
      const result = await this.context.pythonBridge.sendCommand('suggest_loras', {
        prompt,
        max_suggestions,
        category_filter,
      });

      return [result.suggestions, result.reasoning];
    } catch (error) {
      throw new Error(`Failed to suggest LoRAs: ${error.message}`);
    }
  }
}

module.exports = LoraSuggester;

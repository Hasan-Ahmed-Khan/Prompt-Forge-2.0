/**
 * ImageAnalyzer Node - Comprehensive image analysis
 * Provides detailed information about image content, style, and composition
 */

const BaseNode = require('../BaseNode');

class ImageAnalyzer extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE'],
      },
      optional: {
        analyze_objects: ['BOOLEAN', { default: true }],
        analyze_style: ['BOOLEAN', { default: true }],
        analyze_colors: ['BOOLEAN', { default: true }],
        analyze_composition: ['BOOLEAN', { default: false }],
      },
    };
  }

  static RETURN_TYPES() {
    return ['STRING', 'STRING', 'STRING'];
  }

  static RETURN_NAMES() {
    return ['analysis', 'tags', 'metadata'];
  }

  static get FUNCTION() {
    return 'analyze';
  }

  static get CATEGORY() {
    return 'image';
  }

  static get DESCRIPTION() {
    return 'Analyze image content, style, colors, and composition';
  }

  async analyze(
    image,
    analyze_objects = true,
    analyze_style = true,
    analyze_colors = true,
    analyze_composition = false
  ) {
    try {
      // Send to Python for image analysis
      const result = await this.context.pythonBridge.sendCommand('analyze_image', {
        image,
        analyze_objects,
        analyze_style,
        analyze_colors,
        analyze_composition,
      });

      return [result.analysis, result.tags, result.metadata];
    } catch (error) {
      throw new Error(`Failed to analyze image: ${error.message}`);
    }
  }
}

module.exports = ImageAnalyzer;

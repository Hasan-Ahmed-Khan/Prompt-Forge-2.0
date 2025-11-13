/**
 * NodeTypes - Type definitions and validation for ComfyUI-style nodes
 */

/**
 * Node connection types with their associated colors
 */
const NODE_TYPES = {
  // Core types
  MODEL: {
    name: 'MODEL',
    color: '#B39DDB',
    description: 'Stable Diffusion model',
  },
  CLIP: {
    name: 'CLIP',
    color: '#FFD54F',
    description: 'CLIP text encoder',
  },
  VAE: {
    name: 'VAE',
    color: '#FF6E40',
    description: 'VAE encoder/decoder',
  },
  CONDITIONING: {
    name: 'CONDITIONING',
    color: '#F48FB1',
    description: 'Text conditioning',
  },
  LATENT: {
    name: 'LATENT',
    color: '#4FC3F7',
    description: 'Latent image',
  },
  IMAGE: {
    name: 'IMAGE',
    color: '#64B5F6',
    description: 'Image data',
  },
  MASK: {
    name: 'MASK',
    color: '#81C784',
    description: 'Image mask',
  },
  
  // Advanced types
  CONTROL_NET: {
    name: 'CONTROL_NET',
    color: '#FFB74D',
    description: 'ControlNet model',
  },
  UPSCALE_MODEL: {
    name: 'UPSCALE_MODEL',
    color: '#9575CD',
    description: 'Upscale model',
  },
  SAMPLER: {
    name: 'SAMPLER',
    color: '#4DB6AC',
    description: 'Sampler configuration',
  },
  SIGMAS: {
    name: 'SIGMAS',
    color: '#7986CB',
    description: 'Noise schedule sigmas',
  },
  CLIP_VISION: {
    name: 'CLIP_VISION',
    color: '#FFA726',
    description: 'CLIP vision model',
  },
  CLIP_VISION_OUTPUT: {
    name: 'CLIP_VISION_OUTPUT',
    color: '#FF7043',
    description: 'CLIP vision embedding',
  },
  
  // Video types
  VIDEO: {
    name: 'VIDEO',
    color: '#E91E63',
    description: 'Video data',
  },
  ANIMATEDIFF_PIPELINE: {
    name: 'ANIMATEDIFF_PIPELINE',
    color: '#9C27B0',
    description: 'AnimateDiff pipeline',
  },
  SVD_PIPELINE: {
    name: 'SVD_PIPELINE',
    color: '#673AB7',
    description: 'Stable Video Diffusion pipeline',
  },
  
  // Audio types
  AUDIO: {
    name: 'AUDIO',
    color: '#00BCD4',
    description: 'Audio data',
  },
  
  // Primitive types
  STRING: {
    name: 'STRING',
    color: '#90A4AE',
    description: 'Text string',
  },
  INT: {
    name: 'INT',
    color: '#A1887F',
    description: 'Integer number',
  },
  FLOAT: {
    name: 'FLOAT',
    color: '#AED581',
    description: 'Floating point number',
  },
  BOOLEAN: {
    name: 'BOOLEAN',
    color: '#FFB74D',
    description: 'Boolean value',
  },
  
  // Wildcard
  '*': {
    name: '*',
    color: '#BDBDBD',
    description: 'Any type',
  },
};

/**
 * Node categories with their display information
 */
const NODE_CATEGORIES = {
  loaders: {
    name: 'loaders',
    displayName: 'Loaders',
    description: 'Load models, checkpoints, and resources',
    color: '#B39DDB',
    icon: '📦',
  },
  conditioning: {
    name: 'conditioning',
    displayName: 'Conditioning',
    description: 'Text encoding and conditioning',
    color: '#F48FB1',
    icon: '📝',
  },
  sampling: {
    name: 'sampling',
    displayName: 'Sampling',
    description: 'Image generation samplers',
    color: '#4FC3F7',
    icon: '🎨',
  },
  latent: {
    name: 'latent',
    displayName: 'Latent',
    description: 'Latent space operations',
    color: '#4FC3F7',
    icon: '🔲',
  },
  image: {
    name: 'image',
    displayName: 'Image',
    description: 'Image processing and output',
    color: '#64B5F6',
    icon: '🖼️',
  },
  controlnet: {
    name: 'controlnet',
    displayName: 'ControlNet',
    description: 'ControlNet guidance',
    color: '#FFB74D',
    icon: '🎮',
  },
  model_patches: {
    name: 'model_patches',
    displayName: 'Model Patches',
    description: 'Model merging and patching',
    color: '#9575CD',
    icon: '🔧',
  },
  utils: {
    name: 'utils',
    displayName: 'Utils',
    description: 'Utility nodes',
    color: '#90A4AE',
    icon: '🔨',
  },
  advanced: {
    name: 'advanced',
    displayName: 'Advanced',
    description: 'Advanced features',
    color: '#7986CB',
    icon: '⚙️',
  },
  'video/loaders': {
    name: 'video/loaders',
    displayName: 'Video / Loaders',
    description: 'Load video generation models',
    color: '#9C27B0',
    icon: '🎬',
  },
  'video/generation': {
    name: 'video/generation',
    displayName: 'Video / Generation',
    description: 'Video generation nodes',
    color: '#E91E63',
    icon: '🎥',
  },
  video: {
    name: 'video',
    displayName: 'Video',
    description: 'Video processing and output',
    color: '#E91E63',
    icon: '📹',
  },
  'crossmodal/conversion': {
    name: 'crossmodal/conversion',
    displayName: 'Cross-Modal / Conversion',
    description: 'Convert between different content types',
    color: '#00BCD4',
    icon: '🔄',
  },
  audio: {
    name: 'audio',
    displayName: 'Audio',
    description: 'Audio processing and output',
    color: '#00BCD4',
    icon: '🎵',
  },
};

/**
 * Widget types for node parameters
 */
const WIDGET_TYPES = {
  STRING: 'string',
  INT: 'int',
  FLOAT: 'float',
  BOOLEAN: 'boolean',
  SELECT: 'select',
  MULTILINE: 'multiline',
  SEED: 'seed',
  SLIDER: 'slider',
  COLOR: 'color',
  IMAGE_UPLOAD: 'image_upload',
};

/**
 * Validate if two types are compatible for connection
 * @param {string} sourceType - Source output type
 * @param {string} targetType - Target input type
 * @returns {boolean} True if compatible
 */
function areTypesCompatible(sourceType, targetType) {
  // Wildcard matches everything
  if (sourceType === '*' || targetType === '*') {
    return true;
  }
  
  // Exact match
  if (sourceType === targetType) {
    return true;
  }
  
  // Special compatibility rules
  const compatibilityRules = {
    IMAGE: ['MASK'], // Images can be used as masks
    LATENT: [], // Latent is strict
    MODEL: [], // Model is strict
    CLIP: [], // CLIP is strict
    VAE: [], // VAE is strict
  };
  
  if (compatibilityRules[sourceType]?.includes(targetType)) {
    return true;
  }
  
  return false;
}

/**
 * Get type color
 * @param {string} type - Type name
 * @returns {string} Color hex code
 */
function getTypeColor(type) {
  return NODE_TYPES[type]?.color || '#BDBDBD';
}

/**
 * Get category info
 * @param {string} category - Category name
 * @returns {Object} Category info
 */
function getCategoryInfo(category) {
  return NODE_CATEGORIES[category] || {
    name: category,
    displayName: category,
    description: '',
    color: '#BDBDBD',
    icon: '📄',
  };
}

/**
 * Parse input type specification
 * @param {*} typeSpec - Type specification
 * @returns {Object} Parsed type info
 */
function parseInputType(typeSpec) {
  if (typeof typeSpec === 'string') {
    return {
      type: typeSpec,
      widget: null,
      options: {},
    };
  }
  
  if (Array.isArray(typeSpec)) {
    const [type, options = {}] = typeSpec;
    
    // Check if type is an array of choices
    if (Array.isArray(type)) {
      return {
        type: 'SELECT',
        widget: WIDGET_TYPES.SELECT,
        choices: type,
        options,
      };
    }
    
    return {
      type,
      widget: inferWidgetType(type, options),
      options,
    };
  }
  
  return {
    type: '*',
    widget: null,
    options: {},
  };
}

/**
 * Infer widget type from type and options
 * @param {string} type - Type name
 * @param {Object} options - Type options
 * @returns {string} Widget type
 */
function inferWidgetType(type, options = {}) {
  if (options.multiline) {
    return WIDGET_TYPES.MULTILINE;
  }
  
  switch (type) {
    case 'STRING':
      return WIDGET_TYPES.STRING;
    case 'INT':
      return options.min !== undefined && options.max !== undefined
        ? WIDGET_TYPES.SLIDER
        : WIDGET_TYPES.INT;
    case 'FLOAT':
      return options.min !== undefined && options.max !== undefined
        ? WIDGET_TYPES.SLIDER
        : WIDGET_TYPES.FLOAT;
    case 'BOOLEAN':
      return WIDGET_TYPES.BOOLEAN;
    default:
      return null;
  }
}

/**
 * Validate node input value
 * @param {*} value - Input value
 * @param {*} typeSpec - Type specification
 * @returns {Object} Validation result
 */
function validateInputValue(value, typeSpec) {
  const parsed = parseInputType(typeSpec);
  const errors = [];
  
  // Check type
  switch (parsed.type) {
    case 'INT':
      if (!Number.isInteger(value)) {
        errors.push('Value must be an integer');
      }
      if (parsed.options.min !== undefined && value < parsed.options.min) {
        errors.push(`Value must be >= ${parsed.options.min}`);
      }
      if (parsed.options.max !== undefined && value > parsed.options.max) {
        errors.push(`Value must be <= ${parsed.options.max}`);
      }
      break;
      
    case 'FLOAT':
      if (typeof value !== 'number') {
        errors.push('Value must be a number');
      }
      if (parsed.options.min !== undefined && value < parsed.options.min) {
        errors.push(`Value must be >= ${parsed.options.min}`);
      }
      if (parsed.options.max !== undefined && value > parsed.options.max) {
        errors.push(`Value must be <= ${parsed.options.max}`);
      }
      break;
      
    case 'STRING':
      if (typeof value !== 'string') {
        errors.push('Value must be a string');
      }
      break;
      
    case 'BOOLEAN':
      if (typeof value !== 'boolean') {
        errors.push('Value must be a boolean');
      }
      break;
      
    case 'SELECT':
      if (!parsed.choices.includes(value)) {
        errors.push(`Value must be one of: ${parsed.choices.join(', ')}`);
      }
      break;
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

module.exports = {
  NODE_TYPES,
  NODE_CATEGORIES,
  WIDGET_TYPES,
  areTypesCompatible,
  getTypeColor,
  getCategoryInfo,
  parseInputType,
  inferWidgetType,
  validateInputValue,
};

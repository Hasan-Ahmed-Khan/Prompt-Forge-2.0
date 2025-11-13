/**
 * DataFormatConverter - Automatic format conversion between node types
 * Handles data validation, type checking, and format optimization
 */

const { NODE_TYPES, areTypesCompatible } = require('./NodeTypes');

class DataFormatConverter {
  constructor() {
    this.converters = new Map();
    this.validators = new Map();
    this.optimizers = new Map();
    
    // Register default converters
    this.registerDefaultConverters();
    this.registerDefaultValidators();
    this.registerDefaultOptimizers();
  }

  /**
   * Register default format converters
   */
  registerDefaultConverters() {
    // IMAGE to MASK conversion
    this.registerConverter('IMAGE', 'MASK', (image) => {
      if (!image || !image.data) {
        throw new Error('Invalid image data');
      }
      
      // Convert to grayscale mask
      return {
        type: 'MASK',
        data: this.imageToMask(image.data),
        width: image.width,
        height: image.height,
      };
    });

    // STRING to INT conversion
    this.registerConverter('STRING', 'INT', (str) => {
      const num = parseInt(str, 10);
      if (isNaN(num)) {
        throw new Error(`Cannot convert "${str}" to INT`);
      }
      return num;
    });

    // STRING to FLOAT conversion
    this.registerConverter('STRING', 'FLOAT', (str) => {
      const num = parseFloat(str);
      if (isNaN(num)) {
        throw new Error(`Cannot convert "${str}" to FLOAT`);
      }
      return num;
    });

    // INT to FLOAT conversion
    this.registerConverter('INT', 'FLOAT', (int) => {
      return parseFloat(int);
    });

    // FLOAT to INT conversion
    this.registerConverter('FLOAT', 'INT', (float) => {
      return Math.round(float);
    });

    // INT to STRING conversion
    this.registerConverter('INT', 'STRING', (int) => {
      return int.toString();
    });

    // FLOAT to STRING conversion
    this.registerConverter('FLOAT', 'STRING', (float) => {
      return float.toString();
    });

    // BOOLEAN to STRING conversion
    this.registerConverter('BOOLEAN', 'STRING', (bool) => {
      return bool.toString();
    });

    // STRING to BOOLEAN conversion
    this.registerConverter('STRING', 'BOOLEAN', (str) => {
      const lower = str.toLowerCase();
      if (lower === 'true' || lower === '1' || lower === 'yes') {
        return true;
      }
      if (lower === 'false' || lower === '0' || lower === 'no') {
        return false;
      }
      throw new Error(`Cannot convert "${str}" to BOOLEAN`);
    });

    // VIDEO to IMAGE conversion (extract first frame)
    this.registerConverter('VIDEO', 'IMAGE', (video) => {
      if (!video || !video.frames || video.frames.length === 0) {
        throw new Error('Invalid video data or no frames');
      }
      
      return video.frames[0];
    });

    // IMAGE array to VIDEO conversion
    this.registerConverter('IMAGE', 'VIDEO', (images) => {
      if (!Array.isArray(images) || images.length === 0) {
        throw new Error('IMAGE to VIDEO conversion requires array of images');
      }
      
      return {
        type: 'VIDEO',
        frames: images,
        fps: 24,
        duration: images.length / 24,
      };
    });
  }

  /**
   * Register default validators
   */
  registerDefaultValidators() {
    // IMAGE validator
    this.registerValidator('IMAGE', (data) => {
      if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Image data must be an object'] };
      }
      
      if (!data.data && !data.path) {
        return { valid: false, errors: ['Image must have data or path'] };
      }
      
      if (data.width && (typeof data.width !== 'number' || data.width <= 0)) {
        return { valid: false, errors: ['Image width must be a positive number'] };
      }
      
      if (data.height && (typeof data.height !== 'number' || data.height <= 0)) {
        return { valid: false, errors: ['Image height must be a positive number'] };
      }
      
      return { valid: true, errors: [] };
    });

    // VIDEO validator
    this.registerValidator('VIDEO', (data) => {
      if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Video data must be an object'] };
      }
      
      if (!data.frames && !data.path) {
        return { valid: false, errors: ['Video must have frames or path'] };
      }
      
      if (data.fps && (typeof data.fps !== 'number' || data.fps <= 0)) {
        return { valid: false, errors: ['Video fps must be a positive number'] };
      }
      
      return { valid: true, errors: [] };
    });

    // AUDIO validator
    this.registerValidator('AUDIO', (data) => {
      if (!data || typeof data !== 'object') {
        return { valid: false, errors: ['Audio data must be an object'] };
      }
      
      if (!data.data && !data.path) {
        return { valid: false, errors: ['Audio must have data or path'] };
      }
      
      if (data.sample_rate && (typeof data.sample_rate !== 'number' || data.sample_rate <= 0)) {
        return { valid: false, errors: ['Audio sample_rate must be a positive number'] };
      }
      
      return { valid: true, errors: [] };
    });

    // STRING validator
    this.registerValidator('STRING', (data) => {
      if (typeof data !== 'string') {
        return { valid: false, errors: ['Data must be a string'] };
      }
      return { valid: true, errors: [] };
    });

    // INT validator
    this.registerValidator('INT', (data) => {
      if (!Number.isInteger(data)) {
        return { valid: false, errors: ['Data must be an integer'] };
      }
      return { valid: true, errors: [] };
    });

    // FLOAT validator
    this.registerValidator('FLOAT', (data) => {
      if (typeof data !== 'number' || isNaN(data)) {
        return { valid: false, errors: ['Data must be a number'] };
      }
      return { valid: true, errors: [] };
    });

    // BOOLEAN validator
    this.registerValidator('BOOLEAN', (data) => {
      if (typeof data !== 'boolean') {
        return { valid: false, errors: ['Data must be a boolean'] };
      }
      return { valid: true, errors: [] };
    });
  }

  /**
   * Register default optimizers
   */
  registerDefaultOptimizers() {
    // IMAGE optimizer - compress large images
    this.registerOptimizer('IMAGE', (data, options = {}) => {
      const maxWidth = options.maxWidth || 2048;
      const maxHeight = options.maxHeight || 2048;
      
      if (!data.width || !data.height) {
        return data;
      }
      
      // Check if resizing is needed
      if (data.width <= maxWidth && data.height <= maxHeight) {
        return data;
      }
      
      // Calculate new dimensions maintaining aspect ratio
      const aspectRatio = data.width / data.height;
      let newWidth, newHeight;
      
      if (data.width > data.height) {
        newWidth = maxWidth;
        newHeight = Math.round(maxWidth / aspectRatio);
      } else {
        newHeight = maxHeight;
        newWidth = Math.round(maxHeight * aspectRatio);
      }
      
      return {
        ...data,
        width: newWidth,
        height: newHeight,
        optimized: true,
        originalWidth: data.width,
        originalHeight: data.height,
      };
    });

    // VIDEO optimizer - reduce frame rate if needed
    this.registerOptimizer('VIDEO', (data, options = {}) => {
      const maxFps = options.maxFps || 30;
      
      if (!data.fps || data.fps <= maxFps) {
        return data;
      }
      
      return {
        ...data,
        fps: maxFps,
        optimized: true,
        originalFps: data.fps,
      };
    });

    // AUDIO optimizer - reduce sample rate if needed
    this.registerOptimizer('AUDIO', (data, options = {}) => {
      const maxSampleRate = options.maxSampleRate || 44100;
      
      if (!data.sample_rate || data.sample_rate <= maxSampleRate) {
        return data;
      }
      
      return {
        ...data,
        sample_rate: maxSampleRate,
        optimized: true,
        originalSampleRate: data.sample_rate,
      };
    });
  }

  /**
   * Register a custom converter
   * @param {string} fromType - Source type
   * @param {string} toType - Target type
   * @param {Function} converter - Converter function
   */
  registerConverter(fromType, toType, converter) {
    const key = `${fromType}->${toType}`;
    this.converters.set(key, converter);
  }

  /**
   * Register a custom validator
   * @param {string} type - Data type
   * @param {Function} validator - Validator function
   */
  registerValidator(type, validator) {
    this.validators.set(type, validator);
  }

  /**
   * Register a custom optimizer
   * @param {string} type - Data type
   * @param {Function} optimizer - Optimizer function
   */
  registerOptimizer(type, optimizer) {
    this.optimizers.set(type, optimizer);
  }

  /**
   * Convert data from one type to another
   * @param {*} data - Data to convert
   * @param {string} fromType - Source type
   * @param {string} toType - Target type
   * @returns {*} Converted data
   */
  convert(data, fromType, toType) {
    // Check if types are already compatible
    if (areTypesCompatible(fromType, toType)) {
      return data;
    }

    // Look for direct converter
    const key = `${fromType}->${toType}`;
    const converter = this.converters.get(key);
    
    if (converter) {
      try {
        return converter(data);
      } catch (error) {
        throw new Error(`Conversion failed from ${fromType} to ${toType}: ${error.message}`);
      }
    }

    // Look for multi-step conversion path
    const path = this.findConversionPath(fromType, toType);
    if (path.length > 0) {
      let result = data;
      for (let i = 0; i < path.length - 1; i++) {
        const stepKey = `${path[i]}->${path[i + 1]}`;
        const stepConverter = this.converters.get(stepKey);
        if (stepConverter) {
          result = stepConverter(result);
        }
      }
      return result;
    }

    throw new Error(`No conversion path found from ${fromType} to ${toType}`);
  }

  /**
   * Validate data against type specification
   * @param {*} data - Data to validate
   * @param {string} type - Expected type
   * @returns {Object} Validation result
   */
  validate(data, type) {
    const validator = this.validators.get(type);
    
    if (!validator) {
      // No validator registered, assume valid
      return { valid: true, errors: [] };
    }

    try {
      return validator(data);
    } catch (error) {
      return {
        valid: false,
        errors: [`Validation error: ${error.message}`],
      };
    }
  }

  /**
   * Optimize data for transfer or processing
   * @param {*} data - Data to optimize
   * @param {string} type - Data type
   * @param {Object} options - Optimization options
   * @returns {*} Optimized data
   */
  optimize(data, type, options = {}) {
    const optimizer = this.optimizers.get(type);
    
    if (!optimizer) {
      // No optimizer registered, return as-is
      return data;
    }

    try {
      return optimizer(data, options);
    } catch (error) {
      console.warn(`Optimization failed for ${type}: ${error.message}`);
      return data;
    }
  }

  /**
   * Find conversion path between two types using BFS
   * @param {string} fromType - Source type
   * @param {string} toType - Target type
   * @returns {Array} Path of types
   */
  findConversionPath(fromType, toType) {
    const queue = [[fromType]];
    const visited = new Set([fromType]);

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];

      if (current === toType) {
        return path;
      }

      // Find all possible next steps
      for (const [key] of this.converters.entries()) {
        const [from, to] = key.split('->');
        if (from === current && !visited.has(to)) {
          visited.add(to);
          queue.push([...path, to]);
        }
      }
    }

    return [];
  }

  /**
   * Check if conversion is possible
   * @param {string} fromType - Source type
   * @param {string} toType - Target type
   * @returns {boolean} True if conversion is possible
   */
  canConvert(fromType, toType) {
    if (areTypesCompatible(fromType, toType)) {
      return true;
    }

    const key = `${fromType}->${toType}`;
    if (this.converters.has(key)) {
      return true;
    }

    return this.findConversionPath(fromType, toType).length > 0;
  }

  /**
   * Get all registered converters
   * @returns {Array} Array of converter info
   */
  getConverters() {
    const converters = [];
    for (const [key] of this.converters.entries()) {
      const [from, to] = key.split('->');
      converters.push({ from, to });
    }
    return converters;
  }

  /**
   * Helper: Convert image to mask
   * @param {*} imageData - Image data
   * @returns {*} Mask data
   */
  imageToMask(imageData) {
    // This is a placeholder - actual implementation would depend on image format
    // In a real implementation, this would convert RGB to grayscale
    return imageData;
  }

  /**
   * Get statistics
   * @returns {Object} Statistics
   */
  getStatistics() {
    return {
      converters: this.converters.size,
      validators: this.validators.size,
      optimizers: this.optimizers.size,
    };
  }
}

module.exports = DataFormatConverter;

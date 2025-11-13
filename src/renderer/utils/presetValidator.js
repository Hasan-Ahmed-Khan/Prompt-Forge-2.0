/**
 * Preset Validator Utility
 * Validates preset configurations and checks dependencies
 */

class PresetValidator {
  /**
   * Validate a preset configuration
   * @param {Object} preset - Preset to validate
   * @returns {Array} Array of error messages (empty if valid)
   */
  static validate(preset) {
    const errors = [];

    // Required fields
    if (!preset.name || preset.name.trim() === '') {
      errors.push('Preset name is required');
    }

    if (!preset.model || !preset.model.checkpoint) {
      errors.push('Model checkpoint is required');
    }

    if (!preset.sampler) {
      errors.push('Sampler is required');
    }

    if (preset.cfg === undefined || preset.cfg === null) {
      errors.push('CFG scale is required');
    } else if (preset.cfg < 1 || preset.cfg > 30) {
      errors.push('CFG scale must be between 1 and 30');
    }

    if (!preset.steps) {
      errors.push('Steps is required');
    } else if (preset.steps < 1 || preset.steps > 150) {
      errors.push('Steps must be between 1 and 150');
    }

    if (!preset.resolution || !preset.resolution.width || !preset.resolution.height) {
      errors.push('Resolution (width and height) is required');
    } else {
      if (preset.resolution.width < 64 || preset.resolution.width > 2048) {
        errors.push('Width must be between 64 and 2048');
      }
      if (preset.resolution.height < 64 || preset.resolution.height > 2048) {
        errors.push('Height must be between 64 and 2048');
      }
      if (preset.resolution.width % 64 !== 0 || preset.resolution.height % 64 !== 0) {
        errors.push('Width and height must be multiples of 64');
      }
    }

    // Validate LoRAs
    if (preset.loras && Array.isArray(preset.loras)) {
      preset.loras.forEach((lora, index) => {
        if (!lora.name) {
          errors.push(`LoRA ${index + 1}: name is required`);
        }
        if (lora.weight === undefined || lora.weight < 0 || lora.weight > 2) {
          errors.push(`LoRA ${index + 1}: weight must be between 0 and 2`);
        }
      });
    }

    // Validate HiresFix options
    if (preset.hiresfix && preset.hiresfixOptions) {
      const hires = preset.hiresfixOptions;
      
      if (hires.upscaleBy && (hires.upscaleBy < 1 || hires.upscaleBy > 4)) {
        errors.push('HiresFix upscale factor must be between 1 and 4');
      }
      
      if (hires.denoisingStrength !== undefined && 
          (hires.denoisingStrength < 0 || hires.denoisingStrength > 1)) {
        errors.push('HiresFix denoising strength must be between 0 and 1');
      }
      
      if (hires.steps && (hires.steps < 1 || hires.steps > 150)) {
        errors.push('HiresFix steps must be between 1 and 150');
      }
    }

    // Validate priority
    if (preset.priority !== undefined && (preset.priority < 1 || preset.priority > 10)) {
      errors.push('Priority must be between 1 and 10');
    }

    return errors;
  }

  /**
   * Check if required models and dependencies are available
   * @param {Object} preset - Preset to check
   * @param {Array} availableModels - List of available models
   * @returns {Object} Dependency check results
   */
  static checkDependencies(preset, availableModels = []) {
    const results = {
      missing: [],
      available: [],
      alternatives: []
    };

    // Check checkpoint
    if (preset.model && preset.model.checkpoint) {
      const checkpointAvailable = availableModels.some(
        m => m.name === preset.model.checkpoint || m.path.includes(preset.model.checkpoint)
      );
      
      if (checkpointAvailable) {
        results.available.push({
          type: 'checkpoint',
          name: preset.model.checkpoint
        });
      } else {
        results.missing.push({
          type: 'checkpoint',
          name: preset.model.checkpoint,
          required: true
        });

        // Check alternatives
        if (preset.model.alternatives && preset.model.alternatives.length > 0) {
          preset.model.alternatives.forEach(alt => {
            const altAvailable = availableModels.some(
              m => m.name === alt || m.path.includes(alt)
            );
            
            if (altAvailable) {
              results.alternatives.push({
                type: 'checkpoint',
                name: alt,
                replaces: preset.model.checkpoint
              });
            }
          });
        }
      }
    }

    // Check VAE
    if (preset.model && preset.model.vae) {
      const vaeAvailable = availableModels.some(
        m => m.name === preset.model.vae || m.path.includes(preset.model.vae)
      );
      
      if (vaeAvailable) {
        results.available.push({
          type: 'vae',
          name: preset.model.vae
        });
      } else {
        results.missing.push({
          type: 'vae',
          name: preset.model.vae,
          required: false
        });
      }
    }

    // Check LoRAs
    if (preset.loras && Array.isArray(preset.loras)) {
      preset.loras.forEach(lora => {
        const loraAvailable = availableModels.some(
          m => m.name === lora.name || m.path.includes(lora.name)
        );
        
        if (loraAvailable) {
          results.available.push({
            type: 'lora',
            name: lora.name,
            weight: lora.weight
          });
        } else {
          results.missing.push({
            type: 'lora',
            name: lora.name,
            required: false
          });
        }
      });
    }

    return results;
  }

  /**
   * Suggest fixes for validation errors
   * @param {Array} errors - Validation errors
   * @returns {Array} Suggested fixes
   */
  static suggestFixes(errors) {
    const suggestions = [];

    errors.forEach(error => {
      if (error.includes('name is required')) {
        suggestions.push('Add a unique name for your preset');
      }
      if (error.includes('checkpoint is required')) {
        suggestions.push('Select a checkpoint model from your models directory');
      }
      if (error.includes('CFG scale')) {
        suggestions.push('Set CFG scale between 1 and 30 (recommended: 7-8)');
      }
      if (error.includes('Steps')) {
        suggestions.push('Set steps between 1 and 150 (recommended: 20-40)');
      }
      if (error.includes('Resolution')) {
        suggestions.push('Set resolution to multiples of 64 (e.g., 512, 768, 1024)');
      }
      if (error.includes('LoRA')) {
        suggestions.push('Check LoRA configurations - ensure names and weights are valid');
      }
    });

    return suggestions;
  }

  /**
   * Validate preset name format
   * @param {string} name - Preset name
   * @returns {boolean} True if valid
   */
  static isValidName(name) {
    if (!name || typeof name !== 'string') return false;
    
    // Must not be empty
    if (name.trim() === '') return false;
    
    // Must not contain invalid characters for filenames
    const invalidChars = /[<>:"/\\|?*]/;
    if (invalidChars.test(name)) return false;
    
    // Must not be too long
    if (name.length > 100) return false;
    
    return true;
  }

  /**
   * Sanitize preset name for filename
   * @param {string} name - Preset name
   * @returns {string} Sanitized name
   */
  static sanitizeName(name) {
    return name
      .trim()
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/\s+/g, '-')
      .toLowerCase();
  }
}

export default PresetValidator;

// CommonJS export for tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PresetValidator;
}

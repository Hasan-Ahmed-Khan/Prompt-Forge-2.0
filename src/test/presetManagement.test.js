/**
 * Preset Management System Tests
 */

import { describe, it, expect } from 'vitest';
import PresetValidator from '../renderer/utils/presetValidator';

describe('PresetValidator', () => {
  describe('validate', () => {
    it('should validate a complete preset', () => {
      const preset = {
        name: 'Test Preset',
        model: {
          checkpoint: 'model.safetensors'
        },
        sampler: 'dpm++_2m',
        cfg: 7.0,
        steps: 30,
        resolution: {
          width: 1024,
          height: 1024
        }
      };

      const errors = PresetValidator.validate(preset);
      expect(errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const preset = {
        name: 'Test Preset'
      };

      const errors = PresetValidator.validate(preset);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.includes('checkpoint'))).toBe(true);
    });

    it('should validate CFG scale range', () => {
      const preset = {
        name: 'Test Preset',
        model: { checkpoint: 'model.safetensors' },
        sampler: 'dpm++_2m',
        cfg: 50, // Invalid
        steps: 30,
        resolution: { width: 1024, height: 1024 }
      };

      const errors = PresetValidator.validate(preset);
      expect(errors.some(e => e.includes('CFG'))).toBe(true);
    });

    it('should validate resolution multiples of 64', () => {
      const preset = {
        name: 'Test Preset',
        model: { checkpoint: 'model.safetensors' },
        sampler: 'dpm++_2m',
        cfg: 7.0,
        steps: 30,
        resolution: { width: 1000, height: 1000 } // Not multiple of 64
      };

      const errors = PresetValidator.validate(preset);
      expect(errors.some(e => e.includes('multiples of 64'))).toBe(true);
    });

    it('should validate LoRA weights', () => {
      const preset = {
        name: 'Test Preset',
        model: { checkpoint: 'model.safetensors' },
        sampler: 'dpm++_2m',
        cfg: 7.0,
        steps: 30,
        resolution: { width: 1024, height: 1024 },
        loras: [
          { name: 'lora1', weight: 3.0 } // Invalid weight
        ]
      };

      const errors = PresetValidator.validate(preset);
      expect(errors.some(e => e.includes('LoRA'))).toBe(true);
    });
  });

  describe('checkDependencies', () => {
    it('should identify available models', () => {
      const preset = {
        model: {
          checkpoint: 'model.safetensors'
        }
      };

      const availableModels = [
        { name: 'model.safetensors', path: '/models/model.safetensors' }
      ];

      const result = PresetValidator.checkDependencies(preset, availableModels);
      expect(result.available.length).toBe(1);
      expect(result.missing.length).toBe(0);
    });

    it('should identify missing models', () => {
      const preset = {
        model: {
          checkpoint: 'missing-model.safetensors'
        }
      };

      const availableModels = [];

      const result = PresetValidator.checkDependencies(preset, availableModels);
      expect(result.missing.length).toBe(1);
      expect(result.missing[0].name).toBe('missing-model.safetensors');
    });

    it('should find alternative models', () => {
      const preset = {
        model: {
          checkpoint: 'missing-model.safetensors',
          alternatives: ['alternative.safetensors']
        }
      };

      const availableModels = [
        { name: 'alternative.safetensors', path: '/models/alternative.safetensors' }
      ];

      const result = PresetValidator.checkDependencies(preset, availableModels);
      expect(result.alternatives.length).toBe(1);
      expect(result.alternatives[0].name).toBe('alternative.safetensors');
    });
  });

  describe('isValidName', () => {
    it('should accept valid names', () => {
      expect(PresetValidator.isValidName('My Preset')).toBe(true);
      expect(PresetValidator.isValidName('anime-style')).toBe(true);
      expect(PresetValidator.isValidName('Preset_123')).toBe(true);
    });

    it('should reject invalid names', () => {
      expect(PresetValidator.isValidName('')).toBe(false);
      expect(PresetValidator.isValidName('   ')).toBe(false);
      expect(PresetValidator.isValidName('preset/with/slashes')).toBe(false);
      expect(PresetValidator.isValidName('preset<with>brackets')).toBe(false);
    });

    it('should reject names that are too long', () => {
      const longName = 'a'.repeat(101);
      expect(PresetValidator.isValidName(longName)).toBe(false);
    });
  });

  describe('sanitizeName', () => {
    it('should sanitize preset names', () => {
      expect(PresetValidator.sanitizeName('My Preset')).toBe('my-preset');
      expect(PresetValidator.sanitizeName('Preset/With/Slashes')).toBe('preset-with-slashes');
      expect(PresetValidator.sanitizeName('  Spaced  Out  ')).toBe('spaced-out');
    });
  });

  describe('suggestFixes', () => {
    it('should suggest fixes for validation errors', () => {
      const errors = [
        'Preset name is required',
        'CFG scale must be between 1 and 30',
        'Resolution (width and height) is required'
      ];

      const suggestions = PresetValidator.suggestFixes(errors);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('name'))).toBe(true);
      expect(suggestions.some(s => s.includes('CFG'))).toBe(true);
      expect(suggestions.some(s => s.includes('resolution'))).toBe(true);
    });
  });
});

describe('Preset Manager Integration', () => {
  it('should handle preset lifecycle', async () => {
    // This would test the full lifecycle:
    // 1. Create preset
    // 2. Save preset
    // 3. Load preset
    // 4. Update preset
    // 5. Delete preset
    
    // Note: This requires mocking electronAPI
    // Implementation depends on test framework setup
  });
});

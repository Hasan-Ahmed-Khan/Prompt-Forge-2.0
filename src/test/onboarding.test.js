import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Mock the setup manager
const setupManager = (await import('../main/setupManager.js')).default;

describe('Onboarding System', () => {
  const testSetupPath = path.join(os.tmpdir(), 'promptforge-test-setup.json');

  beforeEach(async () => {
    // Override setup file path for testing
    setupManager.setupFilePath = testSetupPath;
    setupManager.setupData = null;
    
    // Clean up any existing test file
    try {
      await fs.unlink(testSetupPath);
    } catch (error) {
      // File doesn't exist, that's fine
    }
  });

  afterEach(async () => {
    // Clean up test file
    try {
      await fs.unlink(testSetupPath);
    } catch (error) {
      // Ignore errors
    }
  });

  describe('SetupManager', () => {
    it('should initialize without errors', async () => {
      await expect(setupManager.initialize()).resolves.not.toThrow();
    });

    it('should return null for first-run status', async () => {
      const status = await setupManager.getSetupStatus();
      expect(status).toBeNull();
    });

    it('should save setup status', async () => {
      const setupData = {
        completed: true,
        timestamp: new Date().toISOString(),
        modeSelected: 'simple',
        preferences: {
          autoSave: true,
          showTutorials: true,
          enableTelemetry: false,
          theme: 'dark'
        }
      };

      const saved = await setupManager.saveSetupStatus(setupData);
      expect(saved).toBeDefined();
      expect(saved.completed).toBe(true);
      expect(saved.modeSelected).toBe('simple');
    });

    it('should load saved setup status', async () => {
      const setupData = {
        completed: true,
        modeSelected: 'advanced'
      };

      await setupManager.saveSetupStatus(setupData);
      const loaded = await setupManager.getSetupStatus();
      
      expect(loaded).toBeDefined();
      expect(loaded.completed).toBe(true);
      expect(loaded.modeSelected).toBe('advanced');
    });

    it('should update setup status', async () => {
      await setupManager.saveSetupStatus({
        completed: true,
        modeSelected: 'simple'
      });

      await setupManager.updateSetupStatus({
        modeSelected: 'advanced'
      });

      const updated = await setupManager.getSetupStatus();
      expect(updated.modeSelected).toBe('advanced');
      expect(updated.completed).toBe(true);
    });

    it('should check if setup is complete', async () => {
      let isComplete = await setupManager.isSetupComplete();
      expect(isComplete).toBeFalsy(); // Can be false or null

      await setupManager.saveSetupStatus({ completed: true });
      isComplete = await setupManager.isSetupComplete();
      expect(isComplete).toBe(true);
    });

    it('should mark tutorials as completed', async () => {
      await setupManager.saveSetupStatus({ completed: true });
      
      await setupManager.markTutorialComplete('simple-intro');
      await setupManager.markTutorialComplete('advanced-intro');

      const completed = await setupManager.getCompletedTutorials();
      expect(completed).toContain('simple-intro');
      expect(completed).toContain('advanced-intro');
      expect(completed).toHaveLength(2);
    });

    it('should not duplicate completed tutorials', async () => {
      await setupManager.saveSetupStatus({ completed: true });
      
      await setupManager.markTutorialComplete('simple-intro');
      await setupManager.markTutorialComplete('simple-intro');

      const completed = await setupManager.getCompletedTutorials();
      expect(completed).toHaveLength(1);
    });

    it('should manage preferences', async () => {
      await setupManager.saveSetupStatus({ 
        completed: true,
        preferences: {
          autoSave: true,
          showTutorials: true,
          enableTelemetry: false,
          theme: 'dark'
        }
      });

      const defaultPrefs = await setupManager.getPreferences();
      expect(defaultPrefs).toBeDefined();
      expect(defaultPrefs.autoSave).toBe(true);

      await setupManager.updatePreferences({
        autoSave: false,
        theme: 'light'
      });

      const updated = await setupManager.getPreferences();
      expect(updated.autoSave).toBe(false);
      expect(updated.theme).toBe('light');
      expect(updated.showTutorials).toBe(true); // Should preserve other settings
    });

    it('should reset setup', async () => {
      await setupManager.saveSetupStatus({ completed: true });
      
      const resetResult = await setupManager.resetSetup();
      expect(resetResult).toBe(true);

      const status = await setupManager.getSetupStatus();
      expect(status).toBeNull();
    });
  });

  describe('Tutorial Data', () => {
    it('should have valid tutorial definitions', async () => {
      const { simpleTutorials, advancedTutorials } = await import('../renderer/data/tutorials.js');

      expect(simpleTutorials).toBeDefined();
      expect(Array.isArray(simpleTutorials)).toBe(true);
      expect(simpleTutorials.length).toBeGreaterThan(0);

      expect(advancedTutorials).toBeDefined();
      expect(Array.isArray(advancedTutorials)).toBe(true);
      expect(advancedTutorials.length).toBeGreaterThan(0);

      // Check tutorial structure
      simpleTutorials.forEach(tutorial => {
        expect(tutorial.id).toBeDefined();
        expect(tutorial.title).toBeDefined();
        expect(tutorial.steps).toBeDefined();
        expect(Array.isArray(tutorial.steps)).toBe(true);
        expect(tutorial.steps.length).toBeGreaterThan(0);

        tutorial.steps.forEach(step => {
          expect(step.title).toBeDefined();
          expect(step.content).toBeDefined();
        });
      });
    });

    it('should have unique tutorial IDs', async () => {
      const { allTutorials } = await import('../renderer/data/tutorials.js');
      const ids = allTutorials.map(t => t.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('Example Workflows', () => {
    it('should have valid workflow definitions', async () => {
      const { exampleWorkflows } = await import('../renderer/data/exampleWorkflows.js');

      expect(exampleWorkflows).toBeDefined();
      expect(Array.isArray(exampleWorkflows)).toBe(true);
      expect(exampleWorkflows.length).toBeGreaterThan(0);

      // Check workflow structure
      exampleWorkflows.forEach(workflow => {
        expect(workflow.id).toBeDefined();
        expect(workflow.title).toBeDefined();
        expect(workflow.description).toBeDefined();
        expect(workflow.category).toBeDefined();
        expect(workflow.difficulty).toBeDefined();
        expect(workflow.workflow).toBeDefined();
        expect(workflow.workflow.nodes).toBeDefined();
      });
    });

    it('should have unique workflow IDs', async () => {
      const { exampleWorkflows } = await import('../renderer/data/exampleWorkflows.js');
      const ids = exampleWorkflows.map(w => w.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have valid difficulty levels', async () => {
      const { exampleWorkflows } = await import('../renderer/data/exampleWorkflows.js');
      const validDifficulties = ['beginner', 'intermediate', 'advanced'];

      exampleWorkflows.forEach(workflow => {
        expect(validDifficulties).toContain(workflow.difficulty);
      });
    });
  });

  describe('Style Presets', () => {
    it('should have valid preset definitions', async () => {
      const { stylePresets } = await import('../renderer/data/stylePresets.js');

      expect(stylePresets).toBeDefined();
      expect(Array.isArray(stylePresets)).toBe(true);
      expect(stylePresets.length).toBeGreaterThan(0);

      // Check preset structure
      stylePresets.forEach(preset => {
        expect(preset.id).toBeDefined();
        expect(preset.name).toBeDefined();
        expect(preset.description).toBeDefined();
        expect(preset.category).toBeDefined();
        expect(preset.settings).toBeDefined();
        expect(preset.settings.model).toBeDefined();
        expect(preset.settings.sampler).toBeDefined();
        expect(preset.settings.steps).toBeGreaterThan(0);
        expect(preset.settings.cfg).toBeGreaterThan(0);
      });
    });

    it('should have unique preset IDs', async () => {
      const { stylePresets } = await import('../renderer/data/stylePresets.js');
      const ids = stylePresets.map(p => p.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have valid categories', async () => {
      const { stylePresets, getPresetCategories } = await import('../renderer/data/stylePresets.js');
      const categories = getPresetCategories();

      expect(categories.length).toBeGreaterThan(0);

      stylePresets.forEach(preset => {
        expect(categories).toContain(preset.category);
      });
    });
  });
});

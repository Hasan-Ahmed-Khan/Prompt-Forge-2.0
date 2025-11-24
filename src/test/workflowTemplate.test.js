/**
 * Tests for WorkflowTemplateManager
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll, vi } from 'vitest';
import WorkflowTemplateManager from '../main/workflow/WorkflowTemplateManager';
import WorkflowValidator from '../main/workflow/WorkflowValidator';
import NodeRegistry from '../main/workflow/NodeRegistry';
import fs from 'fs';
import path from 'path';

// Mock Electron app
vi.mock('electron', () => ({
  app: {
    getPath: () => path.join(__dirname, 'test-data'),
  },
}));

describe('WorkflowTemplateManager', () => {
  let templateManager;
  let validator;
  let nodeRegistry;
  let testWorkflow;

  beforeAll(() => {
    // Create test data directory
    const testDataDir = path.join(__dirname, 'test-data', 'workflow-data');
    if (!fs.existsSync(testDataDir)) {
      fs.mkdirSync(testDataDir, { recursive: true });
    }
  });

  beforeEach(() => {
    nodeRegistry = new NodeRegistry();
    
    // Load nodes into registry so validation works
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    nodeRegistry.loadNodesFromDirectory(nodesPath);
    
    validator = new WorkflowValidator(nodeRegistry);
    templateManager = new WorkflowTemplateManager(validator, null);
    
    // Manually set paths to avoid electron app dependency
    const testDataDir = path.join(__dirname, 'test-data', 'workflow-data');
    templateManager.templatesDir = path.join(testDataDir, 'templates');
    templateManager.dbPath = path.join(testDataDir, 'workflow-templates.db');
    
    // Create directories
    if (!fs.existsSync(templateManager.templatesDir)) {
      fs.mkdirSync(templateManager.templatesDir, { recursive: true });
    }
    
    // Initialize database
    const Database = require('better-sqlite3');
    templateManager.db = new Database(templateManager.dbPath);
    templateManager.createTables();

    // Sample workflow
    testWorkflow = {
      '1': {
        class_type: 'CheckpointLoaderSimple',
        inputs: {
          ckpt_name: 'sd_xl_base_1.0.safetensors',
        },
      },
      '2': {
        class_type: 'CLIPTextEncode',
        inputs: {
          text: 'beautiful landscape',
          clip: ['1', 1],
        },
      },
      '3': {
        class_type: 'CLIPTextEncode',
        inputs: {
          text: 'blurry, low quality',
          clip: ['1', 1],
        },
      },
      '4': {
        class_type: 'EmptyLatentImage',
        inputs: {
          width: 1024,
          height: 1024,
          batch_size: 1,
        },
      },
      '5': {
        class_type: 'KSampler',
        inputs: {
          seed: 42,
          steps: 20,
          cfg: 7.0,
          sampler_name: 'euler',
          scheduler: 'normal',
          denoise: 1.0,
          model: ['1', 0],
          positive: ['2', 0],
          negative: ['3', 0],
          latent_image: ['4', 0],
        },
      },
      '6': {
        class_type: 'VAEDecode',
        inputs: {
          samples: ['5', 0],
          vae: ['1', 2],
        },
      },
      '7': {
        class_type: 'SaveImage',
        inputs: {
          filename_prefix: 'test',
          images: ['6', 0],
        },
      },
    };
  });

  afterEach(() => {
    if (templateManager) {
      templateManager.close();
    }
  });

  afterAll(() => {
    // Clean up test data
    const testDataDir = path.join(__dirname, 'test-data');
    if (fs.existsSync(testDataDir)) {
      fs.rmSync(testDataDir, { recursive: true, force: true });
    }
  });

  describe('Template Save and Load', () => {
    it('should save a template', () => {
      const result = templateManager.saveTemplate(testWorkflow, {
        name: 'Test Template',
        description: 'A test workflow template',
        author: 'Test User',
        category: 'txt2img',
        tags: ['test', 'basic'],
        version: '1.0.0',
      });

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', 'Test Template');
      expect(result).toHaveProperty('version', '1.0.0');
      expect(result).toHaveProperty('path');
    });

    it('should load a saved template', () => {
      const saved = templateManager.saveTemplate(testWorkflow, {
        name: 'Load Test',
        category: 'txt2img',
      });

      const loaded = templateManager.loadTemplate(saved.id);

      expect(loaded).toHaveProperty('id', saved.id);
      expect(loaded).toHaveProperty('name', 'Load Test');
      expect(loaded).toHaveProperty('workflow');
      expect(loaded.workflow).toEqual(testWorkflow);
    });

    it('should reject invalid workflow', () => {
      const invalidWorkflow = {
        '1': {
          class_type: 'NonExistentNode',
          inputs: {},
        },
      };

      expect(() => {
        templateManager.saveTemplate(invalidWorkflow, {
          name: 'Invalid Template',
        });
      }).toThrow();
    });

    it('should extract model requirements', () => {
      const saved = templateManager.saveTemplate(testWorkflow, {
        name: 'Model Test',
      });

      const template = templateManager.getTemplate(saved.id);
      expect(template.model_requirements).toHaveLength(1);
      expect(template.model_requirements[0]).toMatchObject({
        type: 'CheckpointLoaderSimple',
        name: 'sd_xl_base_1.0.safetensors',
      });
    });
  });

  describe('Template Versioning', () => {
    it('should save multiple versions', () => {
      const templateId = templateManager.saveTemplate(testWorkflow, {
        name: 'Version Test',
        version: '1.0.0',
      }).id;

      // Update workflow
      const updatedWorkflow = { ...testWorkflow };
      updatedWorkflow['5'].inputs.steps = 30;

      templateManager.saveTemplate(updatedWorkflow, {
        id: templateId,
        name: 'Version Test',
        version: '1.1.0',
        changelog: 'Increased steps to 30',
      });

      const versions = templateManager.getVersions(templateId);
      expect(versions).toHaveLength(2);
      expect(versions[0].version).toBe('1.1.0');
      expect(versions[1].version).toBe('1.0.0');
    });

    it('should load specific version', () => {
      const templateId = templateManager.saveTemplate(testWorkflow, {
        name: 'Version Load Test',
        version: '1.0.0',
      }).id;

      const updatedWorkflow = { ...testWorkflow };
      updatedWorkflow['5'].inputs.steps = 30;

      templateManager.saveTemplate(updatedWorkflow, {
        id: templateId,
        name: 'Version Load Test',
        version: '2.0.0',
      });

      const v1 = templateManager.loadTemplate(templateId, '1.0.0');
      const v2 = templateManager.loadTemplate(templateId, '2.0.0');

      expect(v1.workflow['5'].inputs.steps).toBe(20);
      expect(v2.workflow['5'].inputs.steps).toBe(30);
    });

    it('should compare versions', () => {
      const templateId = templateManager.saveTemplate(testWorkflow, {
        name: 'Compare Test',
        version: '1.0.0',
      }).id;

      const updatedWorkflow = { ...testWorkflow };
      updatedWorkflow['5'].inputs.steps = 30;
      updatedWorkflow['5'].inputs.cfg = 8.0;

      templateManager.saveTemplate(updatedWorkflow, {
        id: templateId,
        name: 'Compare Test',
        version: '2.0.0',
      });

      const diff = templateManager.compareVersions(templateId, '1.0.0', '2.0.0');

      expect(diff.modified).toHaveLength(1);
      expect(diff.modified[0].nodeId).toBe('5');
      expect(diff.modified[0].changes).toHaveLength(2);
    });
  });

  describe('Template Management', () => {
    it('should get all templates', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'Template 1', category: 'txt2img' });
      templateManager.saveTemplate(testWorkflow, { name: 'Template 2', category: 'img2img' });
      templateManager.saveTemplate(testWorkflow, { name: 'Template 3', category: 'txt2img' });

      const all = templateManager.getTemplates();
      expect(all.length).toBeGreaterThanOrEqual(3);
    });

    it('should filter templates by category', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'TXT1', category: 'txt2img' });
      templateManager.saveTemplate(testWorkflow, { name: 'IMG1', category: 'img2img' });

      const txt2imgTemplates = templateManager.getTemplates({ category: 'txt2img' });
      expect(txt2imgTemplates.every(t => t.category === 'txt2img')).toBe(true);
    });

    it('should filter templates by tags', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'T1', tags: ['anime', 'portrait'] });
      templateManager.saveTemplate(testWorkflow, { name: 'T2', tags: ['realistic', 'landscape'] });

      const animeTemplates = templateManager.getTemplates({ tags: ['anime'] });
      expect(animeTemplates.some(t => t.tags.includes('anime'))).toBe(true);
    });

    it('should search templates', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'Anime Portrait', description: 'Anime style' });
      templateManager.saveTemplate(testWorkflow, { name: 'Realistic Landscape', description: 'Photo realistic' });

      const results = templateManager.getTemplates({ search: 'anime' });
      expect(results.some(t => t.name.toLowerCase().includes('anime'))).toBe(true);
    });

    it('should delete template', () => {
      const saved = templateManager.saveTemplate(testWorkflow, { name: 'Delete Test' });
      const deleted = templateManager.deleteTemplate(saved.id);

      expect(deleted).toBe(true);
      expect(templateManager.getTemplate(saved.id)).toBeNull();
    });

    it('should toggle favorite', () => {
      const saved = templateManager.saveTemplate(testWorkflow, { name: 'Favorite Test' });
      
      const isFavorite1 = templateManager.toggleFavorite(saved.id);
      expect(isFavorite1).toBe(true);

      const isFavorite2 = templateManager.toggleFavorite(saved.id);
      expect(isFavorite2).toBe(false);
    });

    it('should update metadata', () => {
      const saved = templateManager.saveTemplate(testWorkflow, { name: 'Update Test' });

      templateManager.updateMetadata(saved.id, {
        name: 'Updated Name',
        description: 'Updated description',
        tags: ['updated', 'test'],
      });

      const updated = templateManager.getTemplate(saved.id);
      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('Updated description');
      expect(updated.tags).toEqual(['updated', 'test']);
    });
  });

  describe('Template Export and Import', () => {
    it('should export template', () => {
      const saved = templateManager.saveTemplate(testWorkflow, {
        name: 'Export Test',
        description: 'Test export',
        author: 'Test User',
        category: 'txt2img',
        tags: ['test'],
      });

      const exported = templateManager.exportTemplate(saved.id);

      expect(exported).toHaveProperty('id');
      expect(exported).toHaveProperty('name', 'Export Test');
      expect(exported).toHaveProperty('workflow');
      expect(exported).toHaveProperty('metadata');
      expect(exported.workflow).toEqual(testWorkflow);
    });

    it('should import template', () => {
      const saved = templateManager.saveTemplate(testWorkflow, {
        name: 'Import Source',
      });

      const exported = templateManager.exportTemplate(saved.id);
      
      // Modify name to avoid conflict
      exported.name = 'Imported Template';
      
      const imported = templateManager.importTemplate(exported);

      expect(imported).toHaveProperty('id');
      expect(imported).toHaveProperty('name', 'Imported Template');

      const loaded = templateManager.loadTemplate(imported.id);
      expect(loaded.workflow).toEqual(testWorkflow);
    });
  });

  describe('Template Analytics', () => {
    it('should track template usage', () => {
      const saved = templateManager.saveTemplate(testWorkflow, { name: 'Analytics Test' });

      // Load template multiple times
      templateManager.loadTemplate(saved.id);
      templateManager.loadTemplate(saved.id);
      templateManager.loadTemplate(saved.id);

      const template = templateManager.getTemplate(saved.id);
      expect(template.usage_count).toBe(3);
    });

    it('should track events', () => {
      const saved = templateManager.saveTemplate(testWorkflow, { name: 'Event Test' });

      templateManager.trackEvent(saved.id, 'custom_event', { data: 'test' });

      const analytics = templateManager.getAnalytics(saved.id);
      expect(analytics.some(e => e.event_type === 'custom_event')).toBe(true);
    });
  });

  describe('Template Backup and Restore', () => {
    it('should backup templates', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'Backup Test 1' });
      templateManager.saveTemplate(testWorkflow, { name: 'Backup Test 2' });

      const backupPath = path.join(__dirname, 'test-data', 'backup.json');
      const result = templateManager.backupTemplates(backupPath);

      expect(result.count).toBeGreaterThanOrEqual(2);
      expect(fs.existsSync(backupPath)).toBe(true);

      // Clean up
      fs.unlinkSync(backupPath);
    });

    it('should restore templates', () => {
      const saved1 = templateManager.saveTemplate(testWorkflow, { name: 'Restore Test 1' });
      const saved2 = templateManager.saveTemplate(testWorkflow, { name: 'Restore Test 2' });

      const backupPath = path.join(__dirname, 'test-data', 'restore-backup.json');
      templateManager.backupTemplates(backupPath);

      // Delete templates
      templateManager.deleteTemplate(saved1.id);
      templateManager.deleteTemplate(saved2.id);

      // Restore
      const result = templateManager.restoreTemplates(backupPath);

      expect(result.imported).toBeGreaterThanOrEqual(2);
      expect(result.failed).toBe(0);

      // Clean up
      fs.unlinkSync(backupPath);
    });
  });

  describe('Template Categories', () => {
    it('should get categories with counts', () => {
      templateManager.saveTemplate(testWorkflow, { name: 'T1', category: 'txt2img' });
      templateManager.saveTemplate(testWorkflow, { name: 'T2', category: 'txt2img' });
      templateManager.saveTemplate(testWorkflow, { name: 'T3', category: 'img2img' });

      const categories = templateManager.getCategories();

      expect(categories.length).toBeGreaterThan(0);
      const txt2img = categories.find(c => c.category === 'txt2img');
      expect(txt2img).toBeDefined();
      expect(txt2img.count).toBeGreaterThanOrEqual(2);
    });
  });
});

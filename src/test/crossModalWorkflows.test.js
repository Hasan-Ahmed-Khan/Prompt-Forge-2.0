/**
 * Tests for Cross-Modal Workflows
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import DataFormatConverter from '../main/workflow/DataFormatConverter.js';
import CrossModalResourceManager from '../main/workflow/CrossModalResourceManager.js';
import MultiModalExportService from '../main/services/MultiModalExportService.js';
import MultiModalProjectService from '../main/services/MultiModalProjectService.js';

describe('DataFormatConverter', () => {
  let converter;

  beforeEach(() => {
    converter = new DataFormatConverter();
  });

  it('should convert STRING to INT', () => {
    const result = converter.convert('42', 'STRING', 'INT');
    expect(result).toBe(42);
  });

  it('should convert STRING to FLOAT', () => {
    const result = converter.convert('3.14', 'STRING', 'FLOAT');
    expect(result).toBe(3.14);
  });

  it('should convert INT to STRING', () => {
    const result = converter.convert(42, 'INT', 'STRING');
    expect(result).toBe('42');
  });

  it('should convert FLOAT to INT', () => {
    const result = converter.convert(3.7, 'FLOAT', 'INT');
    expect(result).toBe(4);
  });

  it('should convert BOOLEAN to STRING', () => {
    expect(converter.convert(true, 'BOOLEAN', 'STRING')).toBe('true');
    expect(converter.convert(false, 'BOOLEAN', 'STRING')).toBe('false');
  });

  it('should convert STRING to BOOLEAN', () => {
    expect(converter.convert('true', 'STRING', 'BOOLEAN')).toBe(true);
    expect(converter.convert('false', 'STRING', 'BOOLEAN')).toBe(false);
    expect(converter.convert('1', 'STRING', 'BOOLEAN')).toBe(true);
    expect(converter.convert('0', 'STRING', 'BOOLEAN')).toBe(false);
  });

  it('should validate IMAGE data', () => {
    const validImage = {
      data: Buffer.from('image data'),
      width: 512,
      height: 512,
    };
    const result = converter.validate(validImage, 'IMAGE');
    expect(result.valid).toBe(true);
  });

  it('should validate VIDEO data', () => {
    const validVideo = {
      frames: [],
      fps: 24,
    };
    const result = converter.validate(validVideo, 'VIDEO');
    expect(result.valid).toBe(true);
  });

  it('should validate AUDIO data', () => {
    const validAudio = {
      data: Buffer.from('audio data'),
      sample_rate: 44100,
    };
    const result = converter.validate(validAudio, 'AUDIO');
    expect(result.valid).toBe(true);
  });

  it('should optimize IMAGE data', () => {
    const largeImage = {
      data: Buffer.from('image data'),
      width: 4096,
      height: 4096,
    };
    const optimized = converter.optimize(largeImage, 'IMAGE', { maxWidth: 2048 });
    expect(optimized.width).toBeLessThanOrEqual(2048);
    expect(optimized.optimized).toBe(true);
  });

  it('should check if conversion is possible', () => {
    expect(converter.canConvert('STRING', 'INT')).toBe(true);
    expect(converter.canConvert('INT', 'STRING')).toBe(true);
    expect(converter.canConvert('IMAGE', 'MASK')).toBe(true);
  });

  it('should throw error for invalid conversion', () => {
    expect(() => converter.convert('invalid', 'STRING', 'INT')).toThrow();
  });

  it('should register custom converter', () => {
    converter.registerConverter('CUSTOM_A', 'CUSTOM_B', (data) => data.toUpperCase());
    const result = converter.convert('test', 'CUSTOM_A', 'CUSTOM_B');
    expect(result).toBe('TEST');
  });
});

describe('CrossModalResourceManager', () => {
  let resourceManager;

  beforeEach(() => {
    resourceManager = new CrossModalResourceManager({
      maxVRAM: 8192,
      maxRAM: 16384,
      maxConcurrentModels: 3,
      maxConcurrentExecutions: 2,
    });
  });

  afterEach(() => {
    resourceManager.destroy();
  });

  it('should allocate resources for a model', async () => {
    const allocated = await resourceManager.requestResources('model-1', 'image');
    expect(allocated).toBe(true);
    expect(resourceManager.loadedModels.has('model-1')).toBe(true);
  });

  it('should track resource usage', async () => {
    await resourceManager.requestResources('model-1', 'image');
    await resourceManager.requestResources('model-2', 'text');
    
    const stats = await resourceManager.getStatistics();
    expect(stats.loadedModels).toBe(2);
  });

  it('should release resources', async () => {
    await resourceManager.requestResources('model-1', 'image');
    await resourceManager.releaseResources('model-1');
    
    expect(resourceManager.loadedModels.has('model-1')).toBe(false);
  });

  it('should unload least recently used model when limit reached', async () => {
    await resourceManager.requestResources('model-1', 'image');
    await new Promise(resolve => setTimeout(resolve, 10));
    await resourceManager.requestResources('model-2', 'image');
    await new Promise(resolve => setTimeout(resolve, 10));
    await resourceManager.requestResources('model-3', 'image');
    await new Promise(resolve => setTimeout(resolve, 10));
    
    // This should trigger unloading of model-1
    await resourceManager.requestResources('model-4', 'image');
    
    expect(resourceManager.loadedModels.has('model-1')).toBe(false);
    expect(resourceManager.loadedModels.has('model-4')).toBe(true);
  });

  it('should schedule execution', async () => {
    await resourceManager.scheduleExecution('exec-1', 'image', {
      priority: 2,
      stages: ['load', 'process', 'save'],
    });
    
    expect(resourceManager.activeExecutions.has('exec-1')).toBe(true);
  });

  it('should update execution progress', async () => {
    await resourceManager.scheduleExecution('exec-1', 'image');
    resourceManager.updateProgress('exec-1', 50, { stage: 1 });
    
    const status = resourceManager.getExecutionStatus('exec-1');
    expect(status.progress).toBe(50);
  });

  it('should complete execution', async () => {
    await resourceManager.scheduleExecution('exec-1', 'image');
    await resourceManager.completeExecution('exec-1');
    
    expect(resourceManager.activeExecutions.has('exec-1')).toBe(false);
  });

  it('should respect concurrent execution limit', async () => {
    await resourceManager.scheduleExecution('exec-1', 'image');
    await resourceManager.scheduleExecution('exec-2', 'image');
    await resourceManager.scheduleExecution('exec-3', 'image');
    
    expect(resourceManager.activeExecutions.size).toBeLessThanOrEqual(2);
    expect(resourceManager.executionQueue.length).toBeGreaterThan(0);
  });

  it('should prioritize executions', async () => {
    await resourceManager.scheduleExecution('exec-1', 'text', { priority: 1 });
    await resourceManager.scheduleExecution('exec-2', 'video', { priority: 3 });
    await resourceManager.scheduleExecution('exec-3', 'image', { priority: 2 });
    
    // Higher priority should be processed first
    const queuedIds = resourceManager.executionQueue.map(e => e.id);
    const priorities = resourceManager.executionQueue.map(e => e.priority);
    
    // Check that priorities are in descending order
    for (let i = 0; i < priorities.length - 1; i++) {
      expect(priorities[i]).toBeGreaterThanOrEqual(priorities[i + 1]);
    }
  });
});

describe('MultiModalExportService', () => {
  let exportService;

  beforeEach(() => {
    exportService = new MultiModalExportService({
      outputDir: './test-exports',
    });
  });

  it('should organize items by type', () => {
    const items = [
      { id: '1', type: 'image' },
      { id: '2', type: 'video' },
      { id: '3', type: 'image' },
      { id: '4', type: 'audio' },
    ];
    
    const organized = exportService.organizeByType(items);
    
    expect(organized.image).toHaveLength(2);
    expect(organized.video).toHaveLength(1);
    expect(organized.audio).toHaveLength(1);
  });

  it('should get item counts by type', () => {
    const items = [
      { id: '1', type: 'image' },
      { id: '2', type: 'video' },
      { id: '3', type: 'image' },
    ];
    
    const counts = exportService.getItemCountsByType(items);
    
    expect(counts.image).toBe(2);
    expect(counts.video).toBe(1);
  });

  it('should sanitize filenames', () => {
    const filename = 'Test File!@#$%^&*()Name.png';
    const sanitized = exportService.sanitizeFilename(filename);
    
    expect(sanitized).toMatch(/^[a-z0-9_-]+$/i);
    expect(sanitized).not.toContain('!');
    expect(sanitized).not.toContain('@');
  });
});

describe('MultiModalProjectService', () => {
  let projectService;
  let mockDatabase;

  beforeEach(async () => {
    const projects = [];
    const projectItems = [];
    
    // Mock database with proper implementation
    mockDatabase = {
      exec: vi.fn().mockResolvedValue(undefined),
      run: vi.fn((query, params) => {
        if (query.includes('INSERT INTO projects')) {
          const project = {
            id: params[0],
            name: params[1],
            description: params[2],
            created_at: params[3],
            updated_at: params[4],
            tags: params[5],
            metadata: params[6]
          };
          projects.push(project);
        } else if (query.includes('INSERT INTO project_items')) {
          const item = {
            id: params[0],
            project_id: params[1],
            item_id: params[2],
            item_type: params[3],
            added_at: params[4],
            order_index: params[5]
          };
          projectItems.push(item);
        } else if (query.includes('DELETE FROM project_items')) {
          const index = projectItems.findIndex(
            i => i.project_id === params[0] && i.item_id === params[1]
          );
          if (index !== -1) {
            projectItems.splice(index, 1);
          }
        }
        return Promise.resolve({ lastID: 1, changes: 1 });
      }),
      get: vi.fn((query, params) => {
        if (query.includes('SELECT * FROM projects WHERE id')) {
          return Promise.resolve(projects.find(p => p.id === params[0]) || null);
        }
        if (query.includes('SELECT MAX(order_index)')) {
          const items = projectItems.filter(i => i.project_id === params[0]);
          return Promise.resolve({ max_order: items.length });
        }
        return Promise.resolve(null);
      }),
      all: vi.fn((query, params) => {
        if (query.includes('SELECT * FROM projects')) {
          return Promise.resolve(projects);
        }
        if (query.includes('SELECT * FROM project_items')) {
          return Promise.resolve(projectItems.filter(i => i.project_id === params[0]));
        }
        return Promise.resolve([]);
      }),
    };

    projectService = new MultiModalProjectService({
      projectsDir: './test-projects',
      database: mockDatabase,
    });
    await projectService.initialize();
  });

  it('should create a project', async () => {
    const project = await projectService.createProject({
      name: 'Test Project',
      description: 'A test project',
      tags: ['test', 'demo'],
    });
    
    expect(project.id).toBeDefined();
    expect(project.name).toBe('Test Project');
    expect(project.tags).toContain('test');
  });

  it('should get a project by ID', async () => {
    const created = await projectService.createProject({
      name: 'Test Project',
    });
    
    const retrieved = await projectService.getProject(created.id);
    
    expect(retrieved).toBeDefined();
    expect(retrieved.id).toBe(created.id);
    expect(retrieved.name).toBe('Test Project');
  });

  it('should update a project', async () => {
    const project = await projectService.createProject({
      name: 'Original Name',
    });
    
    const updated = await projectService.updateProject(project.id, {
      name: 'Updated Name',
      description: 'New description',
    });
    
    expect(updated.name).toBe('Updated Name');
    expect(updated.description).toBe('New description');
  });

  it('should list projects', async () => {
    await projectService.createProject({ name: 'Project 1' });
    await projectService.createProject({ name: 'Project 2' });
    
    const projects = await projectService.listProjects();
    
    expect(projects.length).toBeGreaterThanOrEqual(2);
  });

  it('should add item to project', async () => {
    const project = await projectService.createProject({ name: 'Test' });
    
    await projectService.addItemToProject(project.id, {
      id: 'item-1',
      type: 'image',
    });
    
    const items = await projectService.getProjectItems(project.id);
    expect(items).toHaveLength(1);
    expect(items[0].itemId).toBe('item-1');
  });

  it('should remove item from project', async () => {
    const project = await projectService.createProject({ name: 'Test' });
    
    await projectService.addItemToProject(project.id, {
      id: 'item-1',
      type: 'image',
    });
    
    await projectService.removeItemFromProject(project.id, 'item-1');
    
    const items = await projectService.getProjectItems(project.id);
    expect(items).toHaveLength(0);
  });

  it('should search projects', async () => {
    await projectService.createProject({
      name: 'Searchable Project',
      tags: ['searchable'],
    });
    
    const results = await projectService.searchProjects('searchable');
    
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toContain('Searchable');
  });

  it('should get project statistics', async () => {
    const project = await projectService.createProject({ name: 'Test' });
    
    await projectService.addItemToProject(project.id, {
      id: 'item-1',
      type: 'image',
    });
    await projectService.addItemToProject(project.id, {
      id: 'item-2',
      type: 'video',
    });
    
    const stats = await projectService.getProjectStatistics(project.id);
    
    expect(stats.totalItems).toBe(2);
    expect(stats.itemsByType.image).toBe(1);
    expect(stats.itemsByType.video).toBe(1);
  });
});

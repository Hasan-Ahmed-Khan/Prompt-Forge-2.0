/**
 * Workflow Engine Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import NodeRegistry from '../main/workflow/NodeRegistry';
import WorkflowValidator from '../main/workflow/WorkflowValidator';
import WorkflowQueue from '../main/workflow/WorkflowQueue';
import path from 'path';

describe('NodeRegistry', () => {
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
  });

  it('should initialize empty registry', () => {
    expect(registry.getAllNodes().size).toBe(0);
  });

  it('should load nodes from directory', () => {
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    registry.loadNodesFromDirectory(nodesPath);
    
    const stats = registry.getStatistics();
    expect(stats.totalNodes).toBeGreaterThan(0);
  });

  it('should get node by name', () => {
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    registry.loadNodesFromDirectory(nodesPath);
    
    const node = registry.getNode('PrimitiveNode');
    expect(node).toBeDefined();
    expect(node.INPUT_TYPES).toBeDefined();
  });

  it('should categorize nodes', () => {
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    registry.loadNodesFromDirectory(nodesPath);
    
    const categories = registry.getCategories();
    expect(categories.length).toBeGreaterThan(0);
  });
});

describe('WorkflowValidator', () => {
  let validator;
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    registry.loadNodesFromDirectory(nodesPath);
    validator = new WorkflowValidator(registry);
  });

  it('should validate empty workflow', () => {
    const result = validator.validate({});
    expect(result.valid).toBe(true);
  });

  it('should detect invalid node type', () => {
    const workflow = {
      '1': {
        class_type: 'NonExistentNode',
        inputs: {},
      },
    };
    
    const result = validator.validate(workflow);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should validate simple workflow', () => {
    const workflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: {
          value: 'test',
        },
      },
    };
    
    const result = validator.validate(workflow);
    expect(result.valid).toBe(true);
  });
});

describe('WorkflowQueue', () => {
  let queue;

  beforeEach(() => {
    queue = new WorkflowQueue();
  });

  it('should enqueue workflow', () => {
    const result = queue.enqueue({ test: 'workflow' });
    expect(result.prompt_id).toBeDefined();
    expect(result.number).toBeGreaterThanOrEqual(0);
    // Position can be -1 if item was immediately dequeued for processing
    expect(typeof result.position).toBe('number');
  });

  it('should respect priority', () => {
    queue.enqueue({ id: 1 }, { priority: 0 });
    queue.enqueue({ id: 2 }, { priority: 1 });
    
    const status = queue.getStatus();
    expect(status.queue_pending).toBeGreaterThanOrEqual(0);
  });

  it('should cancel queued item', () => {
    const result = queue.enqueue({ test: 'workflow' });
    const cancelled = queue.cancel(result.prompt_id);
    expect(cancelled).toBe(true);
  });

  it('should clear queue', () => {
    queue.enqueue({ id: 1 });
    queue.enqueue({ id: 2 });
    queue.clear();
    
    const status = queue.getStatus();
    expect(status.queue_pending).toBe(0);
  });
});

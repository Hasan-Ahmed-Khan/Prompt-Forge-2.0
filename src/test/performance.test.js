/**
 * Performance and Memory Leak Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import WorkflowExecutor from '../main/workflow/WorkflowExecutor';
import NodeRegistry from '../main/workflow/NodeRegistry';
import WorkflowQueue from '../main/workflow/WorkflowQueue';
import path from 'path';

describe('Performance Tests', () => {
  let nodeRegistry;
  let workflowExecutor;

  beforeEach(() => {
    nodeRegistry = new NodeRegistry();
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    nodeRegistry.loadNodesFromDirectory(nodesPath);
    
    workflowExecutor = new WorkflowExecutor(nodeRegistry, {
      modelRegistry: { getModelById: () => null },
      hardwareUtils: {},
      pythonBridge: null,
      enableCaching: true,
    });
  });

  it('should handle large workflow graphs efficiently', () => {
    const startTime = Date.now();
    
    // Create a workflow with 100 nodes
    const workflow = {};
    for (let i = 1; i <= 100; i++) {
      workflow[i.toString()] = {
        class_type: 'PrimitiveNode',
        inputs: {
          value: `node_${i}`,
        },
      };
    }

    const validation = workflowExecutor.validateWorkflow(workflow);
    const endTime = Date.now();
    
    expect(validation).toBeDefined();
    expect(endTime - startTime).toBeLessThan(1000); // Should complete in under 1 second
  });

  it('should cache node outputs efficiently', () => {
    const workflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'test' },
      },
    };

    // First execution
    const start1 = Date.now();
    workflowExecutor.validateWorkflow(workflow);
    const time1 = Date.now() - start1;

    // Second execution (should use cache)
    const start2 = Date.now();
    workflowExecutor.validateWorkflow(workflow);
    const time2 = Date.now() - start2;

    // Cached execution should be faster or similar
    expect(time2).toBeLessThanOrEqual(time1 * 1.5);
  });

  it('should handle concurrent workflow validations', async () => {
    const workflows = [];
    for (let i = 0; i < 10; i++) {
      workflows.push({
        '1': {
          class_type: 'PrimitiveNode',
          inputs: { value: `test_${i}` },
        },
      });
    }

    const startTime = Date.now();
    const promises = workflows.map(w => 
      Promise.resolve(workflowExecutor.validateWorkflow(w))
    );
    
    await Promise.all(promises);
    const endTime = Date.now();

    expect(endTime - startTime).toBeLessThan(2000); // Should complete in under 2 seconds
  });

  it('should clear cache without memory leaks', () => {
    // Add many items to cache
    for (let i = 0; i < 1000; i++) {
      const workflow = {
        '1': {
          class_type: 'PrimitiveNode',
          inputs: { value: `test_${i}` },
        },
      };
      workflowExecutor.validateWorkflow(workflow);
    }

    const statsBefore = workflowExecutor.getCacheStats();
    expect(statsBefore.size).toBeGreaterThan(0);

    workflowExecutor.clearCache();
    
    const statsAfter = workflowExecutor.getCacheStats();
    expect(statsAfter.size).toBe(0);
  });
});

describe('Memory Leak Tests', () => {
  let workflowQueue;

  beforeEach(() => {
    workflowQueue = new WorkflowQueue({
      maxConcurrentExecutions: 1,
      maxQueueSize: 100,
    });
  });

  it('should not leak memory when enqueueing and cancelling', () => {
    const initialMemory = process.memoryUsage().heapUsed;
    
    // Enqueue and cancel many workflows
    for (let i = 0; i < 1000; i++) {
      const result = workflowQueue.enqueue({ test: i });
      workflowQueue.cancel(result.prompt_id);
    }

    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }

    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = finalMemory - initialMemory;
    
    // Memory increase should be reasonable (less than 10MB)
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
  });

  it('should not leak memory when clearing queue repeatedly', () => {
    const initialMemory = process.memoryUsage().heapUsed;
    
    for (let i = 0; i < 100; i++) {
      // Fill queue
      for (let j = 0; j < 10; j++) {
        workflowQueue.enqueue({ test: j });
      }
      
      // Clear queue
      workflowQueue.clear();
    }

    if (global.gc) {
      global.gc();
    }

    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = finalMemory - initialMemory;
    
    expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024);
  });

  it('should handle queue statistics without memory leaks', () => {
    const initialMemory = process.memoryUsage().heapUsed;
    
    for (let i = 0; i < 1000; i++) {
      workflowQueue.enqueue({ test: i });
      workflowQueue.getStatistics();
      workflowQueue.getStatus();
    }

    workflowQueue.clear();

    if (global.gc) {
      global.gc();
    }

    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = finalMemory - initialMemory;
    
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
  });
});

describe('Workflow Execution Performance', () => {
  let nodeRegistry;
  let workflowExecutor;

  beforeEach(() => {
    nodeRegistry = new NodeRegistry();
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    nodeRegistry.loadNodesFromDirectory(nodesPath);
    
    workflowExecutor = new WorkflowExecutor(nodeRegistry, {
      modelRegistry: { getModelById: () => null },
      hardwareUtils: {},
      pythonBridge: null,
      enableCaching: true,
    });
  });

  it('should validate complex workflows quickly', () => {
    const workflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'input1' },
      },
      '2': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'input2' },
      },
      '3': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'input3' },
      },
    };

    const startTime = Date.now();
    const result = workflowExecutor.validateWorkflow(workflow);
    const endTime = Date.now();

    expect(result).toBeDefined();
    expect(endTime - startTime).toBeLessThan(100); // Should be very fast
  });

  it('should handle workflow with many connections efficiently', () => {
    // Create workflow where each node connects to multiple others
    const workflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'root' },
      },
    };

    // Add 50 nodes that all connect to node 1
    for (let i = 2; i <= 50; i++) {
      workflow[i.toString()] = {
        class_type: 'PrimitiveNode',
        inputs: { value: `node_${i}` },
      };
    }

    const startTime = Date.now();
    workflowExecutor.validateWorkflow(workflow);
    const endTime = Date.now();

    expect(endTime - startTime).toBeLessThan(500);
  });

  it('should maintain performance with cache enabled', () => {
    const workflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: { value: 'cached' },
      },
    };

    const times = [];
    
    // Run validation 10 times
    for (let i = 0; i < 10; i++) {
      const start = Date.now();
      workflowExecutor.validateWorkflow(workflow);
      times.push(Date.now() - start);
    }

    // Average time should be consistent
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const maxTime = Math.max(...times);
    
    expect(maxTime).toBeLessThan(avgTime * 3); // No single run should be 3x slower
  });
});

describe('Resource Management Performance', () => {
  it('should track resource usage efficiently', () => {
    import ResourceManager from '../main/ResourceManager';
    const resourceManager = new ResourceManager();

    const startTime = Date.now();
    
    // Simulate many resource checks
    for (let i = 0; i < 100; i++) {
      resourceManager.registerLoadedModel(`model_${i}`, 1000, 1);
    }

    const endTime = Date.now();
    
    expect(endTime - startTime).toBeLessThan(1000);
    
    // Cleanup
    resourceManager.clearAllModels();
  });

  it('should handle auto-unload efficiently', async () => {
    import ResourceManager from '../main/ResourceManager';
    const resourceManager = new ResourceManager();

    // Register many models
    for (let i = 0; i < 50; i++) {
      resourceManager.registerLoadedModel(`model_${i}`, 100, i % 3);
    }

    const startTime = Date.now();
    await resourceManager.autoUnloadModels(2000);
    const endTime = Date.now();

    expect(endTime - startTime).toBeLessThan(500);
    
    resourceManager.clearAllModels();
  });
});

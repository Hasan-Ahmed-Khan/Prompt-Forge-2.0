import { describe, it, expect, beforeEach } from 'vitest';
import {
  WorkflowVariablesManager,
  SubroutineManager,
  WorkflowOptimizer,
  WorkflowAnalytics,
} from '../renderer/utils/workflowFeatures';

describe('Workflow Features', () => {
  describe('WorkflowVariablesManager', () => {
    let manager;

    beforeEach(() => {
      manager = new WorkflowVariablesManager();
    });

    it('should set and get variables', () => {
      manager.setVariable('test', 'value', 'string');
      expect(manager.getVariable('test')).toBe('value');
    });

    it('should get all variables', () => {
      manager.setVariable('var1', 'value1');
      manager.setVariable('var2', 'value2');

      const vars = manager.getAllVariables();
      expect(vars).toHaveLength(2);
    });

    it('should delete variables', () => {
      manager.setVariable('test', 'value');
      manager.deleteVariable('test');

      expect(manager.getVariable('test')).toBeUndefined();
    });

    it('should clear all variables', () => {
      manager.setVariable('var1', 'value1');
      manager.setVariable('var2', 'value2');
      manager.clearVariables();

      expect(manager.getAllVariables()).toHaveLength(0);
    });

    it('should resolve variable references', () => {
      manager.setVariable('name', 'World');
      const result = manager.resolveVariables('Hello {{name}}!');

      expect(result).toBe('Hello World!');
    });

    it('should handle missing variables in resolution', () => {
      const result = manager.resolveVariables('Hello {{missing}}!');
      expect(result).toBe('Hello {{missing}}!');
    });

    it('should export variables', () => {
      manager.setVariable('test', 'value');
      const exported = manager.exportVariables();

      expect(exported.timestamp).toBeDefined();
      expect(exported.variables.test).toBeDefined();
    });

    it('should import variables', () => {
      const data = {
        variables: {
          test: { value: 'imported', type: 'string' },
        },
      };

      manager.importVariables(data);
      expect(manager.getVariable('test')).toBe('imported');
    });

    it('should notify listeners on changes', () => {
      return new Promise((resolve) => {
        manager.subscribe((vars) => {
          expect(vars).toHaveLength(1);
          resolve();
        });

        manager.setVariable('test', 'value');
      });
    });
  });

  describe('SubroutineManager', () => {
    let manager;

    beforeEach(() => {
      manager = new SubroutineManager();
    });

    it('should register a subroutine', () => {
      const workflow = { nodes: {}, edges: [] };
      manager.registerSubroutine('test', workflow, [], []);

      const subroutine = manager.getSubroutine('test');
      expect(subroutine).toBeDefined();
      expect(subroutine.name).toBe('test');
    });

    it('should list all subroutines', () => {
      manager.registerSubroutine('sub1', {}, [], []);
      manager.registerSubroutine('sub2', {}, [], []);

      const list = manager.listSubroutines();
      expect(list).toHaveLength(2);
    });

    it('should delete a subroutine', () => {
      manager.registerSubroutine('test', {}, [], []);
      manager.deleteSubroutine('test');

      expect(manager.getSubroutine('test')).toBeUndefined();
    });
  });

  describe('WorkflowOptimizer', () => {
    let optimizer;

    beforeEach(() => {
      optimizer = new WorkflowOptimizer();
    });

    it('should detect disconnected nodes', () => {
      const nodes = [
        { id: 'node1', data: { label: 'Node 1', inputs: [{ id: 'in1' }] } },
        { id: 'node2', data: { label: 'Node 2', inputs: [{ id: 'in1' }] } },
        { id: 'node3', data: { label: 'Node 3', inputs: [{ id: 'in1' }] } },
      ];
      const edges = [
        { source: 'node1', target: 'node2' },
      ];

      const analysis = optimizer.analyzeWorkflow(nodes, edges);
      // node3 should be detected as disconnected
      expect(analysis.issues.length).toBeGreaterThan(0);
      expect(analysis.issues[0].type).toBe('disconnected_node');
    });

    it('should find execution chains', () => {
      const nodes = [
        { id: 'node1', data: {} },
        { id: 'node2', data: {} },
        { id: 'node3', data: {} },
      ];
      const edges = [
        { source: 'node1', target: 'node2' },
        { source: 'node2', target: 'node3' },
      ];

      const chains = optimizer.findExecutionChains(nodes, edges);
      expect(chains.length).toBeGreaterThan(0);
      expect(chains[0]).toContain('node1');
      expect(chains[0]).toContain('node2');
      expect(chains[0]).toContain('node3');
    });

    it('should find parallel execution groups', () => {
      const nodes = [
        { id: 'node1', data: {} },
        { id: 'node2', data: {} },
        { id: 'node3', data: {} },
        { id: 'node4', data: {} },
      ];
      const edges = [
        { source: 'node1', target: 'node3' },
        { source: 'node2', target: 'node4' },
      ];

      const groups = optimizer.findParallelGroups(nodes, edges);
      expect(groups.length).toBeGreaterThan(0);
    });

    it('should auto-layout nodes', () => {
      const nodes = [
        { id: 'node1', position: { x: 0, y: 0 }, data: {} },
        { id: 'node2', position: { x: 0, y: 0 }, data: {} },
      ];
      const edges = [
        { source: 'node1', target: 'node2' },
      ];

      const layouted = optimizer.autoLayout(nodes, edges);
      expect(layouted[0].position.x).toBeDefined();
      expect(layouted[1].position.x).toBeGreaterThan(layouted[0].position.x);
    });

    it('should optimize workflow by removing disconnected nodes', () => {
      const nodes = [
        { id: 'node1', data: { outputs: [] } },
        { id: 'node2', data: { inputs: [{ id: 'in1' }] } },
        { id: 'node3', data: { inputs: [{ id: 'in1' }] } },
      ];
      const edges = [
        { source: 'node1', target: 'node2' },
      ];

      const optimized = optimizer.optimizeWorkflow(nodes, edges);
      expect(optimized.nodes.length).toBeLessThanOrEqual(nodes.length);
    });
  });

  describe('WorkflowAnalytics', () => {
    let analytics;

    beforeEach(() => {
      analytics = new WorkflowAnalytics();
    });

    it('should record workflow execution', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);

      const metrics = analytics.getWorkflowMetrics('workflow1');
      expect(metrics).toBeDefined();
      expect(metrics.totalExecutions).toBe(1);
    });

    it('should track successful and failed executions', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.recordExecution('workflow1', 1500, {}, false);

      const metrics = analytics.getWorkflowMetrics('workflow1');
      expect(metrics.successfulExecutions).toBe(1);
      expect(metrics.failedExecutions).toBe(1);
    });

    it('should calculate average duration', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.recordExecution('workflow1', 2000, {}, true);

      const metrics = analytics.getWorkflowMetrics('workflow1');
      expect(metrics.avgDuration).toBe(1500);
    });

    it('should track min and max duration', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.recordExecution('workflow1', 3000, {}, true);

      const metrics = analytics.getWorkflowMetrics('workflow1');
      expect(metrics.minDuration).toBe(1000);
      expect(metrics.maxDuration).toBe(3000);
    });

    it('should get workflow executions', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.recordExecution('workflow1', 1500, {}, true);

      const executions = analytics.getWorkflowExecutions('workflow1');
      expect(executions).toHaveLength(2);
    });

    it('should limit execution history', () => {
      for (let i = 0; i < 15; i++) {
        analytics.recordExecution('workflow1', 1000, {}, true);
      }

      const executions = analytics.getWorkflowExecutions('workflow1', 10);
      expect(executions).toHaveLength(10);
    });

    it('should get performance trends', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.recordExecution('workflow1', 2000, {}, true);

      const trends = analytics.getPerformanceTrends('workflow1');
      expect(trends).toBeDefined();
      expect(trends.executionCount).toBe(2);
      expect(trends.avgDuration).toBe(1500);
    });

    it('should export analytics', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);

      const exported = analytics.exportAnalytics();
      expect(exported.timestamp).toBeDefined();
      expect(exported.executions).toHaveLength(1);
    });

    it('should clear analytics', () => {
      analytics.recordExecution('workflow1', 1000, {}, true);
      analytics.clearAnalytics();

      const metrics = analytics.getWorkflowMetrics('workflow1');
      expect(metrics).toBeUndefined();
    });
  });
});

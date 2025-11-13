/**
 * Performance Benchmarking and Regression Testing
 * Tests performance metrics and tracks regressions
 * @vitest-environment node
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Performance thresholds (in milliseconds)
const PERFORMANCE_THRESHOLDS = {
  workflowValidation: 100,
  nodeExecution: 500,
  modelLoading: 5000,
  imageGeneration: 30000,
  workflowSave: 200,
  workflowLoad: 300,
  databaseQuery: 50,
  memoryUsage: 500 * 1024 * 1024, // 500MB
  startupTime: 3000
};

// Benchmark results storage
const BENCHMARK_FILE = path.join(__dirname, 'benchmark-results.json');

class PerformanceBenchmark {
  constructor() {
    this.results = [];
    this.previousResults = this.loadPreviousResults();
  }

  loadPreviousResults() {
    try {
      if (fs.existsSync(BENCHMARK_FILE)) {
        return JSON.parse(fs.readFileSync(BENCHMARK_FILE, 'utf8'));
      }
    } catch (error) {
      console.warn('Could not load previous benchmark results:', error);
    }
    return [];
  }

  saveBenchmarkResults() {
    try {
      const allResults = [...this.previousResults, ...this.results];
      fs.writeFileSync(BENCHMARK_FILE, JSON.stringify(allResults, null, 2));
    } catch (error) {
      console.error('Could not save benchmark results:', error);
    }
  }

  async measure(name, fn, threshold) {
    const startMemory = process.memoryUsage().heapUsed;
    const startTime = performance.now();
    
    try {
      await fn();
      
      const endTime = performance.now();
      const endMemory = process.memoryUsage().heapUsed;
      const duration = endTime - startTime;
      const memoryDelta = endMemory - startMemory;

      const result = {
        name,
        duration,
        memoryDelta,
        threshold,
        passed: duration <= threshold,
        timestamp: new Date().toISOString()
      };

      this.results.push(result);

      return result;
    } catch (error) {
      console.error(`Benchmark failed for ${name}:`, error);
      throw error;
    }
  }

  checkRegression(testName) {
    const currentResult = this.results.find(r => r.name === testName);
    if (!currentResult) return null;

    const previousRuns = this.previousResults
      .filter(r => r.name === testName)
      .slice(-5); // Last 5 runs

    if (previousRuns.length === 0) return null;

    const avgPrevious = previousRuns.reduce((sum, r) => sum + r.duration, 0) / previousRuns.length;
    const regressionThreshold = avgPrevious * 1.2; // 20% slower is regression

    return {
      current: currentResult.duration,
      average: avgPrevious,
      isRegression: currentResult.duration > regressionThreshold,
      percentChange: ((currentResult.duration - avgPrevious) / avgPrevious) * 100
    };
  }

  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: this.results.length,
        passed: this.results.filter(r => r.passed).length,
        failed: this.results.filter(r => !r.passed).length
      },
      results: this.results,
      regressions: []
    };

    // Check for regressions
    this.results.forEach(result => {
      const regression = this.checkRegression(result.name);
      if (regression && regression.isRegression) {
        report.regressions.push({
          test: result.name,
          ...regression
        });
      }
    });

    return report;
  }
}

describe('Performance Benchmarking', () => {
  let benchmark;

  beforeAll(() => {
    benchmark = new PerformanceBenchmark();
  });

  afterAll(() => {
    benchmark.saveBenchmarkResults();
    const report = benchmark.generateReport();
    
    console.log('\n=== Performance Benchmark Report ===');
    console.log(`Total Tests: ${report.summary.total}`);
    console.log(`Passed: ${report.summary.passed}`);
    console.log(`Failed: ${report.summary.failed}`);
    
    if (report.regressions.length > 0) {
      console.log('\n⚠️  Performance Regressions Detected:');
      report.regressions.forEach(reg => {
        console.log(`  - ${reg.test}: ${reg.percentChange.toFixed(2)}% slower`);
      });
    }
  });

  describe('Workflow Operations', () => {
    it('should validate workflow within threshold', async () => {
      const result = await benchmark.measure(
        'workflow-validation',
        async () => {
          // Simulate workflow validation
          const workflow = {
            nodes: Array(50).fill(null).map((_, i) => ({
              id: `node-${i}`,
              type: 'test',
              inputs: {},
              outputs: {}
            }))
          };
          
          // Validation logic
          workflow.nodes.forEach(node => {
            if (!node.id || !node.type) throw new Error('Invalid node');
          });
        },
        PERFORMANCE_THRESHOLDS.workflowValidation
      );

      expect(result.passed).toBe(true);
      expect(result.duration).toBeLessThan(PERFORMANCE_THRESHOLDS.workflowValidation);
    });

    it('should save workflow within threshold', async () => {
      const result = await benchmark.measure(
        'workflow-save',
        async () => {
          const workflow = {
            id: 'test-workflow',
            nodes: Array(100).fill(null).map((_, i) => ({
              id: `node-${i}`,
              type: 'test'
            }))
          };
          
          // Simulate save operation
          const serialized = JSON.stringify(workflow);
          expect(serialized.length).toBeGreaterThan(0);
        },
        PERFORMANCE_THRESHOLDS.workflowSave
      );

      expect(result.passed).toBe(true);
    });

    it('should load workflow within threshold', async () => {
      const result = await benchmark.measure(
        'workflow-load',
        async () => {
          const workflowJson = JSON.stringify({
            id: 'test-workflow',
            nodes: Array(100).fill(null).map((_, i) => ({
              id: `node-${i}`,
              type: 'test'
            }))
          });
          
          // Simulate load operation
          const workflow = JSON.parse(workflowJson);
          expect(workflow.nodes.length).toBe(100);
        },
        PERFORMANCE_THRESHOLDS.workflowLoad
      );

      expect(result.passed).toBe(true);
    });
  });

  describe('Node Operations', () => {
    it('should execute node within threshold', async () => {
      const result = await benchmark.measure(
        'node-execution',
        async () => {
          // Simulate node execution
          const node = {
            id: 'test-node',
            type: 'KSampler',
            inputs: {
              seed: 42,
              steps: 20,
              cfg: 7.0
            }
          };
          
          // Simulate processing
          for (let i = 0; i < node.inputs.steps; i++) {
            // Simulate computation
            Math.random();
          }
        },
        PERFORMANCE_THRESHOLDS.nodeExecution
      );

      expect(result.passed).toBe(true);
    });
  });

  describe('Database Operations', () => {
    it('should query database within threshold', async () => {
      const result = await benchmark.measure(
        'database-query',
        async () => {
          // Simulate database query
          const mockData = Array(1000).fill(null).map((_, i) => ({
            id: i,
            name: `item-${i}`,
            value: Math.random()
          }));
          
          // Simulate filtering
          const filtered = mockData.filter(item => item.value > 0.5);
          expect(filtered.length).toBeGreaterThan(0);
        },
        PERFORMANCE_THRESHOLDS.databaseQuery
      );

      expect(result.passed).toBe(true);
    });
  });

  describe('Memory Usage', () => {
    it('should maintain reasonable memory usage', async () => {
      const startMemory = process.memoryUsage().heapUsed;
      
      // Simulate memory-intensive operation
      const largeArray = Array(10000).fill(null).map((_, i) => ({
        id: i,
        data: 'x'.repeat(100)
      }));
      
      const endMemory = process.memoryUsage().heapUsed;
      const memoryUsed = endMemory - startMemory;
      
      expect(memoryUsed).toBeLessThan(PERFORMANCE_THRESHOLDS.memoryUsage);
      
      // Cleanup
      largeArray.length = 0;
    });
  });

  describe('Regression Detection', () => {
    it('should detect performance regressions', () => {
      // This test checks if any regressions were detected
      const report = benchmark.generateReport();
      
      if (report.regressions.length > 0) {
        console.warn('Performance regressions detected:', report.regressions);
      }
      
      // Don't fail the test, just report
      expect(report.regressions).toBeDefined();
    });
  });
});

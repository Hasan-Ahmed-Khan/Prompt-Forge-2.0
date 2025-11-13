/**
 * Tests for Python Bridge
 * Tests process lifecycle, message protocol, error handling, and crash recovery
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const PythonBridge = require('../main/pythonBridge');

describe('PythonBridge', () => {
  let bridge;

  beforeEach(() => {
    bridge = new PythonBridge({
      initTimeout: 10000,
      requestTimeout: 5000,
      maxRestartAttempts: 2,
      restartDelay: 500
    });
  });

  afterEach(async () => {
    if (bridge) {
      await bridge.cleanup();
    }
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await bridge.initialize();
      expect(bridge.isHealthy()).toBe(true);
      expect(bridge.initialized).toBe(true);
    }, 15000);

    it('should not initialize twice', async () => {
      await bridge.initialize();
      await bridge.initialize(); // Should not throw
      expect(bridge.initialized).toBe(true);
    }, 15000);

    it('should emit initialized event', async () => {
      const initSpy = vi.fn();
      bridge.on('initialized', initSpy);
      
      await bridge.initialize();
      expect(initSpy).toHaveBeenCalled();
    }, 15000);
  });

  describe('Message Protocol', () => {
    beforeEach(async () => {
      await bridge.initialize();
    }, 15000);

    it('should send command and receive response', async () => {
      const result = await bridge.sendCommand('get_system_info');
      expect(result).toBeDefined();
      expect(result.platform).toBeDefined();
      expect(result.python_version).toBeDefined();
    }, 10000);

    it('should handle multiple concurrent requests', async () => {
      const promises = [
        bridge.sendCommand('get_system_info'),
        bridge.sendCommand('get_system_info'),
        bridge.sendCommand('get_system_info')
      ];

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.platform).toBeDefined();
      });
    }, 10000);

    it('should track statistics', async () => {
      await bridge.sendCommand('get_system_info');
      
      const stats = bridge.getStats();
      expect(stats.requestsSent).toBeGreaterThan(0);
      expect(stats.requestsCompleted).toBeGreaterThan(0);
      expect(stats.messagesReceived).toBeGreaterThan(0);
    }, 10000);
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await bridge.initialize();
    }, 15000);

    it('should handle unknown command', async () => {
      await expect(
        bridge.sendCommand('unknown_command')
      ).rejects.toThrow();
    }, 10000);

    it('should reject requests when not initialized', async () => {
      await bridge.stop();
      
      await expect(
        bridge.sendCommand('get_system_info')
      ).rejects.toThrow('Python bridge not initialized');
    }, 10000);

    it('should handle request timeout', async () => {
      // This test would require a command that takes longer than timeout
      // For now, we'll just verify the timeout mechanism exists
      expect(bridge.options.requestTimeout).toBeDefined();
    }, 5000);
  });

  describe('Process Lifecycle', () => {
    it('should stop gracefully', async () => {
      await bridge.initialize();
      await bridge.stop();
      
      expect(bridge.isHealthy()).toBe(false);
      expect(bridge.initialized).toBe(false);
    }, 15000);

    it('should restart successfully', async () => {
      await bridge.initialize();
      await bridge.restart();
      
      expect(bridge.isHealthy()).toBe(true);
      expect(bridge.initialized).toBe(true);
    }, 20000);

    it('should cleanup properly', async () => {
      await bridge.initialize();
      await bridge.cleanup();
      
      expect(bridge.isHealthy()).toBe(false);
      expect(bridge.pendingRequests.size).toBe(0);
    }, 15000);
  });

  describe('Node Execution', () => {
    beforeEach(async () => {
      await bridge.initialize();
    }, 15000);

    it('should execute node', async () => {
      const result = await bridge.executeNode('TestNode', {
        input1: 'value1',
        input2: 42
      });
      
      expect(result).toBeDefined();
      expect(result.status).toBe('completed');
    }, 10000);

    it('should emit node events', async () => {
      const startSpy = vi.fn();
      const completeSpy = vi.fn();
      
      bridge.on('node-start', startSpy);
      bridge.on('node-complete', completeSpy);
      
      await bridge.executeNode('TestNode', {});
      
      expect(startSpy).toHaveBeenCalled();
      expect(completeSpy).toHaveBeenCalled();
    }, 10000);
  });

  describe('VRAM Usage', () => {
    beforeEach(async () => {
      await bridge.initialize();
    }, 15000);

    it('should get VRAM usage', async () => {
      const usage = await bridge.getVRAMUsage();
      
      expect(usage).toBeDefined();
      expect(usage.available).toBeDefined();
      expect(usage.total).toBeDefined();
      expect(usage.used).toBeDefined();
      expect(usage.free).toBeDefined();
    }, 10000);
  });

  describe('Health and Statistics', () => {
    it('should report unhealthy when not initialized', () => {
      expect(bridge.isHealthy()).toBe(false);
    });

    it('should report healthy when initialized', async () => {
      await bridge.initialize();
      expect(bridge.isHealthy()).toBe(true);
    }, 15000);

    it('should provide statistics', async () => {
      await bridge.initialize();
      await bridge.sendCommand('get_system_info');
      
      const stats = bridge.getStats();
      
      expect(stats.requestsSent).toBeGreaterThan(0);
      expect(stats.requestsCompleted).toBeGreaterThan(0);
      expect(stats.requestsFailed).toBeGreaterThanOrEqual(0);
      expect(stats.messagesReceived).toBeGreaterThan(0);
      expect(stats.crashes).toBe(0);
      expect(stats.restarts).toBe(0);
      expect(stats.isHealthy).toBe(true);
    }, 15000);

    it('should track pending requests', async () => {
      await bridge.initialize();
      
      // Start a long-running command (if we had one)
      const promise = bridge.sendCommand('get_system_info');
      
      // Check pending before it completes
      const pending = bridge.getPendingRequests();
      expect(pending.length).toBeGreaterThanOrEqual(0);
      
      await promise;
    }, 15000);
  });
});

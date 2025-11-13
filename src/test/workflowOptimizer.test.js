/**
 * Tests for WorkflowOptimizer
 */

import { describe, it, expect, beforeEach } from 'vitest';
import WorkflowOptimizer from '../main/workflow/WorkflowOptimizer';
import NodeRegistry from '../main/workflow/NodeRegistry';

describe('WorkflowOptimizer', () => {
  let optimizer;
  let nodeRegistry;

  beforeEach(() => {
    nodeRegistry = new NodeRegistry();
    nodeRegistry.initialize();
    optimizer = new WorkflowOptimizer(nodeRegistry);
  });

  describe('Redundant Node Removal', () => {
    it('should remove disconnected nodes', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
        '2': {
          class_type: 'CLIPTextEncode',
          inputs: { text: 'test', clip: ['1', 1] },
        },
        '3': {
          class_type: 'EmptyLatentImage',
          inputs: { width: 512, height: 512, batch_size: 1 },
        },
        '4': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['2', 0],
            latent_image: ['3', 0],
            seed: 42,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '5': {
          class_type: 'VAEDecode',
          inputs: { samples: ['4', 0], vae: ['1', 2] },
        },
        '6': {
          class_type: 'SaveImage',
          inputs: { images: ['5', 0], filename_prefix: 'test' },
        },
        // Disconnected node
        '7': {
          class_type: 'CLIPTextEncode',
          inputs: { text: 'unused', clip: ['1', 1] },
        },
      };

      const result = optimizer.optimize(workflow, { removeRedundant: true });

      expect(Object.keys(result.workflow)).not.toContain('7');
      expect(result.changes.some(c => c.type === 'removed')).toBe(true);
    });
  });

  describe('Node Consolidation', () => {
    it('should consolidate identical nodes', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
        '2': {
          class_type: 'EmptyLatentImage',
          inputs: { width: 512, height: 512, batch_size: 1 },
        },
        '3': {
          class_type: 'EmptyLatentImage',
          inputs: { width: 512, height: 512, batch_size: 1 },
        },
        '4': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['1', 1],
            negative: ['1', 1],
            latent_image: ['2', 0],
            seed: 42,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '5': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['1', 1],
            negative: ['1', 1],
            latent_image: ['3', 0],
            seed: 43,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '6': {
          class_type: 'VAEDecode',
          inputs: { samples: ['4', 0], vae: ['1', 2] },
        },
        '7': {
          class_type: 'VAEDecode',
          inputs: { samples: ['5', 0], vae: ['1', 2] },
        },
        '8': {
          class_type: 'SaveImage',
          inputs: { images: ['6', 0], filename_prefix: 'test1' },
        },
        '9': {
          class_type: 'SaveImage',
          inputs: { images: ['7', 0], filename_prefix: 'test2' },
        },
      };

      const result = optimizer.optimize(workflow, { consolidateNodes: true });

      // Should consolidate identical EmptyLatentImage nodes
      expect(Object.keys(result.workflow).length).toBeLessThan(Object.keys(workflow).length);
      expect(result.changes.some(c => c.type === 'consolidated')).toBe(true);
    });
  });

  describe('Auto Layout', () => {
    it('should position nodes hierarchically', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
        '2': {
          class_type: 'CLIPTextEncode',
          inputs: { text: 'test', clip: ['1', 1] },
        },
        '3': {
          class_type: 'EmptyLatentImage',
          inputs: { width: 512, height: 512, batch_size: 1 },
        },
        '4': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['2', 0],
            latent_image: ['3', 0],
            seed: 42,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '5': {
          class_type: 'VAEDecode',
          inputs: { samples: ['4', 0], vae: ['1', 2] },
        },
        '6': {
          class_type: 'SaveImage',
          inputs: { images: ['5', 0], filename_prefix: 'test' },
        },
      };

      const result = optimizer.optimize(workflow, { autoLayout: true });

      // Check that all nodes have positions
      Object.values(result.workflow).forEach(node => {
        expect(node.pos).toBeDefined();
        expect(Array.isArray(node.pos)).toBe(true);
        expect(node.pos.length).toBe(2);
      });

      // Check that nodes are positioned left to right based on dependencies
      const node1Pos = result.workflow['1'].pos[0];
      const node4Pos = result.workflow['4'].pos[0];
      const node6Pos = result.workflow['6'].pos[0];

      expect(node1Pos).toBeLessThan(node4Pos);
      expect(node4Pos).toBeLessThan(node6Pos);
    });
  });

  describe('Performance Suggestions', () => {
    it('should suggest improvements for complex workflows', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
      };

      // Create a deep dependency chain
      for (let i = 2; i <= 20; i++) {
        workflow[i.toString()] = {
          class_type: 'CLIPTextEncode',
          inputs: {
            text: `step ${i}`,
            clip: [(i - 1).toString(), 0],
          },
        };
      }

      workflow['21'] = {
        class_type: 'SaveImage',
        inputs: { images: ['20', 0], filename_prefix: 'test' },
      };

      const suggestions = optimizer.suggestImprovements(workflow);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.type === 'performance')).toBe(true);
    });

    it('should suggest caching for expensive operations', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
        '2': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['1', 1],
            negative: ['1', 1],
            latent_image: ['1', 0],
            seed: 42,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '3': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['1', 1],
            negative: ['1', 1],
            latent_image: ['1', 0],
            seed: 43,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '4': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['1', 1],
            negative: ['1', 1],
            latent_image: ['1', 0],
            seed: 44,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '5': {
          class_type: 'SaveImage',
          inputs: { images: ['2', 0], filename_prefix: 'test1' },
        },
        '6': {
          class_type: 'SaveImage',
          inputs: { images: ['3', 0], filename_prefix: 'test2' },
        },
        '7': {
          class_type: 'SaveImage',
          inputs: { images: ['4', 0], filename_prefix: 'test3' },
        },
      };

      const suggestions = optimizer.suggestImprovements(workflow);

      expect(suggestions.some(s => 
        s.type === 'performance' && s.message.includes('caching')
      )).toBe(true);
    });
  });

  describe('Node Level Calculation', () => {
    it('should calculate correct node depths', () => {
      const workflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: { ckpt_name: 'model.safetensors' },
        },
        '2': {
          class_type: 'CLIPTextEncode',
          inputs: { text: 'test', clip: ['1', 1] },
        },
        '3': {
          class_type: 'KSampler',
          inputs: {
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['2', 0],
            latent_image: ['1', 0],
            seed: 42,
            steps: 20,
            cfg: 7,
            sampler_name: 'euler',
            scheduler: 'normal',
            denoise: 1.0,
          },
        },
        '4': {
          class_type: 'VAEDecode',
          inputs: { samples: ['3', 0], vae: ['1', 2] },
        },
        '5': {
          class_type: 'SaveImage',
          inputs: { images: ['4', 0], filename_prefix: 'test' },
        },
      };

      const levels = optimizer.calculateNodeLevels(workflow);

      expect(levels['1']).toBe(0); // No dependencies
      expect(levels['2']).toBe(1); // Depends on 1
      expect(levels['3']).toBe(2); // Depends on 2
      expect(levels['4']).toBe(3); // Depends on 3
      expect(levels['5']).toBe(4); // Depends on 4
    });
  });

  describe('Statistics', () => {
    it('should calculate optimization statistics', () => {
      const original = {
        '1': { class_type: 'CheckpointLoaderSimple', inputs: {} },
        '2': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1] } },
        '3': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1] } },
        '4': { class_type: 'SaveImage', inputs: { images: ['2', 0] } },
        '5': { class_type: 'SaveImage', inputs: { images: ['3', 0] } },
        '6': { class_type: 'CLIPTextEncode', inputs: { clip: ['1', 1] } }, // Disconnected
      };

      const result = optimizer.optimize(original, {
        removeRedundant: true,
        consolidateNodes: false,
      });

      expect(result.stats).toBeDefined();
      expect(result.stats.originalNodeCount).toBe(6);
      expect(result.stats.optimizedNodeCount).toBeLessThan(6);
      expect(result.stats.nodesRemoved).toBeGreaterThan(0);
    });
  });
});

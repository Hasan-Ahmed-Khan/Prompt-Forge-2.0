/**
 * Tests for workflow import/export functionality
 */

import { describe, it, expect } from 'vitest';
import { importWorkflow, exportWorkflow } from '../renderer/utils/workflowIO';

describe('workflowIO', () => {
  describe('importWorkflow - New Format', () => {
    it('should import workflow with id, revision, and nodes array', () => {
      const newFormatWorkflow = {
        id: '9ae6082b-c7f4-433c-9971-7a8f65a3ea65',
        revision: 0,
        last_node_id: 55,
        last_link_id: 61,
        nodes: [
          {
            id: 39,
            type: 'CLIPLoader',
            pos: [130.26, 435.25],
            size: [270, 106],
            flags: {},
            order: 0,
            mode: 0,
            inputs: [],
            outputs: [
              {
                name: 'CLIP',
                type: 'CLIP',
                links: [44],
              },
            ],
            properties: {
              'Node name for S&R': 'CLIPLoader',
            },
            widgets_values: ['qwen_3_4b.safetensors', 'lumina2', 'default'],
          },
          {
            id: 40,
            type: 'VAELoader',
            pos: [130.26, 585.25],
            size: [270, 58],
            flags: {},
            order: 1,
            mode: 0,
            inputs: [],
            outputs: [
              {
                name: 'VAE',
                type: 'VAE',
                links: [39],
              },
            ],
            properties: {
              'Node name for S&R': 'VAELoader',
            },
            widgets_values: ['ae.safetensors'],
          },
          {
            id: 45,
            type: 'CLIPTextEncode',
            pos: [450.26, 305.25],
            size: [410, 370],
            flags: {},
            order: 5,
            mode: 0,
            inputs: [
              {
                name: 'clip',
                type: 'CLIP',
                link: 44,
              },
            ],
            outputs: [
              {
                name: 'CONDITIONING',
                type: 'CONDITIONING',
                links: [36, 41],
              },
            ],
            properties: {
              'Node name for S&R': 'CLIPTextEncode',
            },
            widgets_values: ['Test prompt'],
            color: '#232',
            bgcolor: '#353',
          },
        ],
        links: [
          [44, 39, 0, 45, 0, 'CLIP'],
          [39, 40, 0, 45, 1, 'VAE'],
        ],
        groups: [],
        config: {},
        extra: {
          ds: {
            scale: 0.4599,
            offset: [1666.27, 589.94],
          },
        },
        version: 0.4,
      };

      const result = importWorkflow(newFormatWorkflow);

      expect(result).toBeDefined();
      expect(result.nodes).toBeDefined();
      expect(result.edges).toBeDefined();
      expect(result.nodes.length).toBe(3);
      expect(result.edges.length).toBe(2);

      // Check first node
      const firstNode = result.nodes[0];
      expect(firstNode.type).toBe('custom');
      expect(firstNode.position).toBeDefined();
      expect(firstNode.position.x).toBe(130.26);
      expect(firstNode.position.y).toBe(435.25);
      expect(firstNode.data.label).toBe('CLIPLoader');

      // Check edge
      const firstEdge = result.edges[0];
      expect(firstEdge.source).toBeDefined();
      expect(firstEdge.target).toBeDefined();
      expect(firstEdge.type).toBe('default');
    });

    it('should handle nodes with multiple outputs', () => {
      const workflow = {
        id: 'test-id',
        nodes: [
          {
            id: 1,
            type: 'TestNode',
            pos: [0, 0],
            outputs: [
              { name: 'output1', type: 'TYPE1', links: [1, 2] },
              { name: 'output2', type: 'TYPE2', links: [3] },
            ],
            inputs: [],
            properties: {},
            widgets_values: [],
          },
        ],
        links: [],
      };

      const result = importWorkflow(workflow);
      expect(result.nodes[0].data.outputs.length).toBe(2);
    });

    it('should handle nodes with widget values', () => {
      const workflow = {
        id: 'test-id',
        nodes: [
          {
            id: 1,
            type: 'TestNode',
            pos: [0, 0],
            outputs: [],
            inputs: [],
            properties: {},
            widgets_values: ['value1', 'value2', 123],
          },
        ],
        links: [],
      };

      const result = importWorkflow(workflow);
      expect(result.nodes[0].data.properties).toBeDefined();
    });
  });

  describe('importWorkflow - Old Format', () => {
    it('should import workflow with nodes as object', () => {
      const oldFormatWorkflow = {
        nodes: {
          '1': {
            class_type: 'CheckpointLoaderSimple',
            inputs: {
              ckpt_name: 'model.safetensors',
            },
            _meta: {
              title: 'Load Checkpoint',
            },
          },
          '2': {
            class_type: 'CLIPTextEncode',
            inputs: {
              text: 'test prompt',
              clip: ['1', 1],
            },
          },
        },
      };

      const result = importWorkflow(oldFormatWorkflow);

      expect(result).toBeDefined();
      expect(result.nodes).toBeDefined();
      expect(result.edges).toBeDefined();
    });
  });

  describe('importWorkflow - Legacy Format', () => {
    it('should import workflow without wrapper (direct nodes object)', () => {
      const legacyWorkflow = {
        '1': {
          class_type: 'CheckpointLoaderSimple',
          inputs: {
            ckpt_name: 'model.safetensors',
          },
        },
      };

      const result = importWorkflow(legacyWorkflow);

      expect(result).toBeDefined();
      expect(result.nodes).toBeDefined();
    });
  });
});

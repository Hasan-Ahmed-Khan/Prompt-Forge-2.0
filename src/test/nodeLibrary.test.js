/**
 * Node Library Tests
 * Tests for comprehensive ComfyUI-style node library
 */

import { describe, it, expect, beforeEach } from 'vitest';
import NodeRegistry from '../main/workflow/NodeRegistry';
import { NODES, registerAllNodes } from '../main/workflow/nodes';
import { NODE_TYPES, areTypesCompatible, getTypeColor } from '../main/workflow/NodeTypes';
import { generateNodeMetadata, createNodeTemplate } from '../main/workflow/NodeMetadata';

describe('Node Library', () => {
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
    registerAllNodes(registry);
  });

  describe('Node Registration', () => {
    it('should register all nodes', () => {
      const stats = registry.getStatistics();
      expect(stats.totalNodes).toBeGreaterThan(20);
    });

    it('should register nodes in correct categories', () => {
      const categories = registry.getCategories();
      const categoryNames = categories.map(c => c.name);
      
      expect(categoryNames).toContain('loaders');
      expect(categoryNames).toContain('conditioning');
      expect(categoryNames).toContain('sampling');
      expect(categoryNames).toContain('latent');
      expect(categoryNames).toContain('image');
      expect(categoryNames).toContain('controlnet');
      expect(categoryNames).toContain('model_patches');
      expect(categoryNames).toContain('utils');
    });

    it('should have all required core nodes', () => {
      const requiredNodes = [
        'CheckpointLoaderSimple',
        'CLIPTextEncode',
        'KSampler',
        'VAEDecode',
        'SaveImage',
      ];

      for (const nodeName of requiredNodes) {
        const node = registry.getNode(nodeName);
        expect(node).toBeDefined();
      }
    });
  });

  describe('Loader Nodes', () => {
    it('should have CheckpointLoaderSimple', () => {
      const node = registry.getNode('CheckpointLoaderSimple');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
      expect(node.RETURN_TYPES).toEqual(['MODEL', 'CLIP', 'VAE']);
    });

    it('should have LoraLoader', () => {
      const node = registry.getNode('LoraLoader');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
    });

    it('should have LoraLoaderModelOnly', () => {
      const node = registry.getNode('LoraLoaderModelOnly');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
      expect(node.RETURN_TYPES).toEqual(['MODEL']);
    });

    it('should have VAELoader', () => {
      const node = registry.getNode('VAELoader');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
    });

    it('should have UpscaleModelLoader', () => {
      const node = registry.getNode('UpscaleModelLoader');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
      expect(node.RETURN_TYPES).toEqual(['UPSCALE_MODEL']);
    });
  });

  describe('Conditioning Nodes', () => {
    it('should have CLIPTextEncode', () => {
      const node = registry.getNode('CLIPTextEncode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
      expect(node.RETURN_TYPES).toEqual(['CONDITIONING']);
    });

    it('should have CLIPTextEncodeSDXL', () => {
      const node = registry.getNode('CLIPTextEncodeSDXL');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
      expect(node.RETURN_TYPES).toEqual(['CONDITIONING']);
    });

    it('should have CLIPSetLastLayer', () => {
      const node = registry.getNode('CLIPSetLastLayer');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
      expect(node.RETURN_TYPES).toEqual(['CLIP']);
    });

    it('should have ConditioningCombine', () => {
      const node = registry.getNode('ConditioningCombine');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
    });

    it('should have ConditioningAverage', () => {
      const node = registry.getNode('ConditioningAverage');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
      expect(node.RETURN_TYPES).toEqual(['CONDITIONING']);
    });
  });

  describe('Sampling Nodes', () => {
    it('should have KSampler', () => {
      const node = registry.getNode('KSampler');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('sampling');
      expect(node.RETURN_TYPES).toEqual(['LATENT']);
    });

    it('should have KSamplerAdvanced', () => {
      const node = registry.getNode('KSamplerAdvanced');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('sampling');
      expect(node.RETURN_TYPES).toEqual(['LATENT']);
    });

    it('should have SamplerCustom', () => {
      const node = registry.getNode('SamplerCustom');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('sampling');
      expect(node.RETURN_TYPES).toEqual(['LATENT', 'LATENT']);
    });

    it('should have correct sampler options', () => {
      const node = registry.getNode('KSampler');
      const inputTypes = node.INPUT_TYPES();
      const samplerNames = inputTypes.required.sampler_name[0];
      
      expect(samplerNames).toContain('euler');
      expect(samplerNames).toContain('dpmpp_2m');
      expect(samplerNames).toContain('ddim');
    });
  });

  describe('Latent Nodes', () => {
    it('should have EmptyLatentImage', () => {
      const node = registry.getNode('EmptyLatentImage');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
    });

    it('should have LatentUpscale', () => {
      const node = registry.getNode('LatentUpscale');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
    });

    it('should have LatentUpscaleBy', () => {
      const node = registry.getNode('LatentUpscaleBy');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
      expect(node.RETURN_TYPES).toEqual(['LATENT']);
    });

    it('should have LatentComposite', () => {
      const node = registry.getNode('LatentComposite');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
      expect(node.RETURN_TYPES).toEqual(['LATENT']);
    });
  });

  describe('Image Nodes', () => {
    it('should have VAEDecode', () => {
      const node = registry.getNode('VAEDecode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
    });

    it('should have VAEEncode', () => {
      const node = registry.getNode('VAEEncode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('latent');
    });

    it('should have SaveImage', () => {
      const node = registry.getNode('SaveImage');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('image');
    });

    it('should have ImageScale', () => {
      const node = registry.getNode('ImageScale');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('image/transform');
    });

    it('should have ImageUpscaleWithModel', () => {
      const node = registry.getNode('ImageUpscaleWithModel');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('image');
      expect(node.RETURN_TYPES).toEqual(['IMAGE']);
    });

    it('should have ImageBatch', () => {
      const node = registry.getNode('ImageBatch');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('image');
      expect(node.RETURN_TYPES).toEqual(['IMAGE']);
    });
  });

  describe('ControlNet Nodes', () => {
    it('should have ControlNetLoader', () => {
      const node = registry.getNode('ControlNetLoader');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('loaders');
    });

    it('should have ControlNetApply', () => {
      const node = registry.getNode('ControlNetApply');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('conditioning');
    });

    it('should have ControlNetApplyAdvanced', () => {
      const node = registry.getNode('ControlNetApplyAdvanced');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('controlnet');
      expect(node.RETURN_TYPES).toEqual(['CONDITIONING', 'CONDITIONING']);
    });
  });

  describe('Model Patch Nodes', () => {
    it('should have ModelMergeSimple', () => {
      const node = registry.getNode('ModelMergeSimple');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('model_patches');
      expect(node.RETURN_TYPES).toEqual(['MODEL']);
    });

    it('should have ModelMergeBlocks', () => {
      const node = registry.getNode('ModelMergeBlocks');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('model_patches');
      expect(node.RETURN_TYPES).toEqual(['MODEL']);
    });
  });

  describe('Utility Nodes', () => {
    it('should have PrimitiveNode', () => {
      const node = registry.getNode('PrimitiveNode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('utils');
    });

    it('should have RerouteNode', () => {
      const node = registry.getNode('RerouteNode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('utils');
    });

    it('should have NoteNode', () => {
      const node = registry.getNode('NoteNode');
      expect(node).toBeDefined();
      expect(node.CATEGORY).toBe('utils');
    });
  });

  describe('Node Types and Validation', () => {
    it('should have all core types defined', () => {
      expect(NODE_TYPES.MODEL).toBeDefined();
      expect(NODE_TYPES.CLIP).toBeDefined();
      expect(NODE_TYPES.VAE).toBeDefined();
      expect(NODE_TYPES.CONDITIONING).toBeDefined();
      expect(NODE_TYPES.LATENT).toBeDefined();
      expect(NODE_TYPES.IMAGE).toBeDefined();
    });

    it('should validate compatible types', () => {
      expect(areTypesCompatible('MODEL', 'MODEL')).toBe(true);
      expect(areTypesCompatible('*', 'MODEL')).toBe(true);
      expect(areTypesCompatible('MODEL', '*')).toBe(true);
    });

    it('should reject incompatible types', () => {
      expect(areTypesCompatible('MODEL', 'CLIP')).toBe(false);
      expect(areTypesCompatible('VAE', 'CONDITIONING')).toBe(false);
    });

    it('should have colors for all types', () => {
      expect(getTypeColor('MODEL')).toBeDefined();
      expect(getTypeColor('CLIP')).toBeDefined();
      expect(getTypeColor('VAE')).toBeDefined();
    });
  });

  describe('Node Metadata', () => {
    it('should generate metadata for all nodes', () => {
      const allNodes = registry.getAllNodes();
      
      for (const [className, nodeClass] of allNodes.entries()) {
        const metadata = generateNodeMetadata(className, nodeClass);
        
        expect(metadata.className).toBe(className);
        expect(metadata.displayName).toBeDefined();
        expect(metadata.category).toBeDefined();
        expect(metadata.inputs).toBeDefined();
        expect(metadata.outputs).toBeDefined();
      }
    });

    it('should create valid node templates', () => {
      const nodeClass = registry.getNode('CheckpointLoaderSimple');
      const metadata = generateNodeMetadata('CheckpointLoaderSimple', nodeClass);
      const template = createNodeTemplate('CheckpointLoaderSimple', metadata, 100, 100);
      
      expect(template.id).toBeDefined();
      expect(template.type).toBe('CheckpointLoaderSimple');
      expect(template.pos).toEqual([100, 100]);
      expect(template.inputs).toBeDefined();
      expect(template.outputs).toBeDefined();
    });

    it('should parse input types correctly', () => {
      const nodeClass = registry.getNode('KSampler');
      const metadata = generateNodeMetadata('KSampler', nodeClass);
      
      const seedInput = metadata.inputs.find(i => i.name === 'seed');
      expect(seedInput).toBeDefined();
      expect(seedInput.type).toBe('INT');
      expect(seedInput.widget).toBeDefined();
      
      const samplerInput = metadata.inputs.find(i => i.name === 'sampler_name');
      expect(samplerInput).toBeDefined();
      expect(samplerInput.type).toBe('SELECT');
      expect(samplerInput.choices).toBeDefined();
    });
  });

  describe('Node Input Validation', () => {
    it('should validate required inputs', () => {
      const result = registry.validateNodeInputs('CheckpointLoaderSimple', {});
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should accept valid inputs', () => {
      const result = registry.validateNodeInputs('CheckpointLoaderSimple', {
        ckpt_name: 'model.safetensors',
      });
      expect(result.valid).toBe(true);
    });
  });

  describe('Node Categories', () => {
    it('should organize nodes by category', () => {
      const byCategory = {};
      const allNodes = registry.getAllNodes();
      
      for (const [className, nodeClass] of allNodes.entries()) {
        const category = nodeClass.CATEGORY || 'uncategorized';
        if (!byCategory[category]) {
          byCategory[category] = [];
        }
        byCategory[category].push(className);
      }
      
      expect(byCategory.loaders.length).toBeGreaterThan(0);
      expect(byCategory.conditioning.length).toBeGreaterThan(0);
      expect(byCategory.sampling.length).toBeGreaterThan(0);
      expect(byCategory.latent.length).toBeGreaterThan(0);
      expect(byCategory.image.length).toBeGreaterThan(0);
    });
  });
});

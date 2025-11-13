/**
 * Tests for LoRA and ControlNet nodes
 */

const NodeRegistry = require('../main/workflow/NodeRegistry');
const LoraStackLoader = require('../main/workflow/nodes/loaders/LoraStackLoader');
const LoraSuggester = require('../main/workflow/nodes/loaders/LoraSuggester');
const ControlNetPreprocessor = require('../main/workflow/nodes/controlnet/ControlNetPreprocessor');
const MultiControlNet = require('../main/workflow/nodes/controlnet/MultiControlNet');

describe('LoRA and ControlNet Nodes', () => {
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
    registry.register('LoraStackLoader', LoraStackLoader);
    registry.register('LoraSuggester', LoraSuggester);
    registry.register('ControlNetPreprocessor', ControlNetPreprocessor);
    registry.register('MultiControlNet', MultiControlNet);
  });

  describe('LoraStackLoader', () => {
    it('should have correct input types', () => {
      const inputTypes = LoraStackLoader.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('model');
      expect(inputTypes.required).toHaveProperty('clip');
    });

    it('should support multiple LoRA slots', () => {
      const inputTypes = LoraStackLoader.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('lora_1');
      expect(inputTypes.optional).toHaveProperty('strength_model_1');
      expect(inputTypes.optional).toHaveProperty('strength_clip_1');
      expect(inputTypes.optional).toHaveProperty('lora_2');
      expect(inputTypes.optional).toHaveProperty('lora_3');
    });

    it('should return MODEL and CLIP types', () => {
      const returnTypes = LoraStackLoader.RETURN_TYPES();
      expect(returnTypes).toEqual(['MODEL', 'CLIP']);
    });

    it('should have correct category', () => {
      expect(LoraStackLoader.CATEGORY).toBe('loaders');
    });

    it('should have default strength values', () => {
      const inputTypes = LoraStackLoader.INPUT_TYPES();
      expect(inputTypes.optional.strength_model_1[1].default).toBe(1.0);
      expect(inputTypes.optional.strength_clip_1[1].default).toBe(1.0);
    });
  });

  describe('LoraSuggester', () => {
    it('should have correct input types', () => {
      const inputTypes = LoraSuggester.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('prompt');
      expect(inputTypes.required).toHaveProperty('max_suggestions');
    });

    it('should support category filtering', () => {
      const inputTypes = LoraSuggester.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('category_filter');
      const categories = inputTypes.optional.category_filter[0];
      expect(categories).toContain('all');
      expect(categories).toContain('style');
      expect(categories).toContain('character');
      expect(categories).toContain('concept');
      expect(categories).toContain('clothing');
    });

    it('should return suggestions and reasoning', () => {
      const returnTypes = LoraSuggester.RETURN_TYPES();
      expect(returnTypes).toEqual(['STRING', 'STRING']);
      
      const returnNames = LoraSuggester.RETURN_NAMES();
      expect(returnNames).toEqual(['suggestions', 'reasoning']);
    });

    it('should have default max_suggestions', () => {
      const inputTypes = LoraSuggester.INPUT_TYPES();
      expect(inputTypes.required.max_suggestions[1].default).toBe(3);
    });

    it('should have correct category', () => {
      expect(LoraSuggester.CATEGORY).toBe('loaders');
    });
  });

  describe('ControlNetPreprocessor', () => {
    it('should have correct input types', () => {
      const inputTypes = ControlNetPreprocessor.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('preprocessor');
    });

    it('should support multiple preprocessor types', () => {
      const inputTypes = ControlNetPreprocessor.INPUT_TYPES();
      const preprocessors = inputTypes.required.preprocessor[0];
      expect(preprocessors).toContain('canny');
      expect(preprocessors).toContain('depth');
      expect(preprocessors).toContain('normal');
      expect(preprocessors).toContain('openpose');
      expect(preprocessors).toContain('mlsd');
      expect(preprocessors).toContain('hed');
      expect(preprocessors).toContain('scribble');
      expect(preprocessors).toContain('seg');
      expect(preprocessors).toContain('lineart');
      expect(preprocessors).toContain('shuffle');
    });

    it('should have optional parameters', () => {
      const inputTypes = ControlNetPreprocessor.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('resolution');
      expect(inputTypes.optional).toHaveProperty('threshold_a');
      expect(inputTypes.optional).toHaveProperty('threshold_b');
    });

    it('should return IMAGE type', () => {
      const returnTypes = ControlNetPreprocessor.RETURN_TYPES();
      expect(returnTypes).toEqual(['IMAGE']);
      
      const returnNames = ControlNetPreprocessor.RETURN_NAMES();
      expect(returnNames).toEqual(['preprocessed_image']);
    });

    it('should have default values', () => {
      const inputTypes = ControlNetPreprocessor.INPUT_TYPES();
      expect(inputTypes.optional.resolution[1].default).toBe(512);
      expect(inputTypes.optional.threshold_a[1].default).toBe(100);
      expect(inputTypes.optional.threshold_b[1].default).toBe(200);
    });

    it('should have correct category', () => {
      expect(ControlNetPreprocessor.CATEGORY).toBe('controlnet');
    });
  });

  describe('MultiControlNet', () => {
    it('should have correct input types', () => {
      const inputTypes = MultiControlNet.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('conditioning');
    });

    it('should support multiple ControlNet slots', () => {
      const inputTypes = MultiControlNet.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('control_net_1');
      expect(inputTypes.optional).toHaveProperty('image_1');
      expect(inputTypes.optional).toHaveProperty('strength_1');
      expect(inputTypes.optional).toHaveProperty('control_net_2');
      expect(inputTypes.optional).toHaveProperty('image_2');
      expect(inputTypes.optional).toHaveProperty('strength_2');
      expect(inputTypes.optional).toHaveProperty('control_net_3');
      expect(inputTypes.optional).toHaveProperty('image_3');
      expect(inputTypes.optional).toHaveProperty('strength_3');
    });

    it('should return CONDITIONING type', () => {
      const returnTypes = MultiControlNet.RETURN_TYPES();
      expect(returnTypes).toEqual(['CONDITIONING']);
    });

    it('should have default strength values', () => {
      const inputTypes = MultiControlNet.INPUT_TYPES();
      expect(inputTypes.optional.strength_1[1].default).toBe(1.0);
      expect(inputTypes.optional.strength_2[1].default).toBe(1.0);
      expect(inputTypes.optional.strength_3[1].default).toBe(1.0);
    });

    it('should have correct category', () => {
      expect(MultiControlNet.CATEGORY).toBe('controlnet');
    });
  });

  describe('Node Registration', () => {
    it('should register all LoRA and ControlNet nodes', () => {
      expect(registry.getNode('LoraStackLoader')).not.toBeNull();
      expect(registry.getNode('LoraSuggester')).not.toBeNull();
      expect(registry.getNode('ControlNetPreprocessor')).not.toBeNull();
      expect(registry.getNode('MultiControlNet')).not.toBeNull();
    });

    it('should create node instances', () => {
      const loraStack = registry.createNode('LoraStackLoader');
      expect(loraStack).toBeInstanceOf(LoraStackLoader);

      const loraSuggester = registry.createNode('LoraSuggester');
      expect(loraSuggester).toBeInstanceOf(LoraSuggester);

      const cnPreprocessor = registry.createNode('ControlNetPreprocessor');
      expect(cnPreprocessor).toBeInstanceOf(ControlNetPreprocessor);

      const multiCN = registry.createNode('MultiControlNet');
      expect(multiCN).toBeInstanceOf(MultiControlNet);
    });
  });
});

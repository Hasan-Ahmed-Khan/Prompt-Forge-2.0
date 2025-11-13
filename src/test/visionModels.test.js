/**
 * Tests for vision model nodes
 */

const NodeRegistry = require('../main/workflow/NodeRegistry');
const CLIPVisionLoader = require('../main/workflow/nodes/loaders/CLIPVisionLoader');
const CLIPVisionEncode = require('../main/workflow/nodes/image/CLIPVisionEncode');
const CLIPInterrogate = require('../main/workflow/nodes/image/CLIPInterrogate');
const ImageCaption = require('../main/workflow/nodes/image/ImageCaption');
const ImageAnalyzer = require('../main/workflow/nodes/image/ImageAnalyzer');

describe('Vision Model Nodes', () => {
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
    registry.register('CLIPVisionLoader', CLIPVisionLoader);
    registry.register('CLIPVisionEncode', CLIPVisionEncode);
    registry.register('CLIPInterrogate', CLIPInterrogate);
    registry.register('ImageCaption', ImageCaption);
    registry.register('ImageAnalyzer', ImageAnalyzer);
  });

  describe('CLIPVisionLoader', () => {
    it('should have correct input types', () => {
      const inputTypes = CLIPVisionLoader.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('clip_name');
    });

    it('should support multiple CLIP models', () => {
      const inputTypes = CLIPVisionLoader.INPUT_TYPES();
      const models = inputTypes.required.clip_name[0];
      expect(models).toContain('ViT-L-14');
      expect(models).toContain('ViT-H-14');
      expect(models).toContain('ViT-g-14');
      expect(models).toContain('ViT-B-32');
      expect(models).toContain('ViT-B-16');
    });

    it('should return CLIP_VISION type', () => {
      const returnTypes = CLIPVisionLoader.RETURN_TYPES();
      expect(returnTypes).toEqual(['CLIP_VISION']);
    });

    it('should have correct category', () => {
      expect(CLIPVisionLoader.CATEGORY).toBe('loaders');
    });
  });

  describe('CLIPVisionEncode', () => {
    it('should have correct input types', () => {
      const inputTypes = CLIPVisionEncode.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('clip_vision');
    });

    it('should return CLIP_VISION_OUTPUT type', () => {
      const returnTypes = CLIPVisionEncode.RETURN_TYPES();
      expect(returnTypes).toEqual(['CLIP_VISION_OUTPUT']);
    });

    it('should have correct category', () => {
      expect(CLIPVisionEncode.CATEGORY).toBe('image');
    });
  });

  describe('CLIPInterrogate', () => {
    it('should have correct input types', () => {
      const inputTypes = CLIPInterrogate.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('mode');
    });

    it('should support multiple interrogation modes', () => {
      const inputTypes = CLIPInterrogate.INPUT_TYPES();
      const modes = inputTypes.required.mode[0];
      expect(modes).toContain('fast');
      expect(modes).toContain('best');
      expect(modes).toContain('classic');
      expect(modes).toContain('negative');
    });

    it('should return STRING type', () => {
      const returnTypes = CLIPInterrogate.RETURN_TYPES();
      expect(returnTypes).toEqual(['STRING']);
    });

    it('should have prompt return name', () => {
      const returnNames = CLIPInterrogate.RETURN_NAMES();
      expect(returnNames).toEqual(['prompt']);
    });

    it('should have max_flavors parameter', () => {
      const inputTypes = CLIPInterrogate.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('max_flavors');
      expect(inputTypes.optional.max_flavors[1].default).toBe(32);
    });
  });

  describe('ImageCaption', () => {
    it('should have correct input types', () => {
      const inputTypes = ImageCaption.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('model');
    });

    it('should support multiple caption models', () => {
      const inputTypes = ImageCaption.INPUT_TYPES();
      const models = inputTypes.required.model[0];
      expect(models).toContain('blip');
      expect(models).toContain('blip2');
      expect(models).toContain('git-large');
      expect(models).toContain('gpt4v');
      expect(models).toContain('gemini-vision');
    });

    it('should return STRING type', () => {
      const returnTypes = ImageCaption.RETURN_TYPES();
      expect(returnTypes).toEqual(['STRING']);
    });

    it('should have caption return name', () => {
      const returnNames = ImageCaption.RETURN_NAMES();
      expect(returnNames).toEqual(['caption']);
    });

    it('should have optional parameters', () => {
      const inputTypes = ImageCaption.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('prompt');
      expect(inputTypes.optional).toHaveProperty('max_length');
      expect(inputTypes.optional).toHaveProperty('temperature');
    });

    it('should have default values', () => {
      const inputTypes = ImageCaption.INPUT_TYPES();
      expect(inputTypes.optional.max_length[1].default).toBe(50);
      expect(inputTypes.optional.temperature[1].default).toBe(1.0);
    });
  });

  describe('ImageAnalyzer', () => {
    it('should have correct input types', () => {
      const inputTypes = ImageAnalyzer.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
    });

    it('should have analysis options', () => {
      const inputTypes = ImageAnalyzer.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('analyze_objects');
      expect(inputTypes.optional).toHaveProperty('analyze_style');
      expect(inputTypes.optional).toHaveProperty('analyze_colors');
      expect(inputTypes.optional).toHaveProperty('analyze_composition');
    });

    it('should return multiple outputs', () => {
      const returnTypes = ImageAnalyzer.RETURN_TYPES();
      expect(returnTypes).toEqual(['STRING', 'STRING', 'STRING']);
    });

    it('should have descriptive return names', () => {
      const returnNames = ImageAnalyzer.RETURN_NAMES();
      expect(returnNames).toEqual(['analysis', 'tags', 'metadata']);
    });

    it('should have default analysis options', () => {
      const inputTypes = ImageAnalyzer.INPUT_TYPES();
      expect(inputTypes.optional.analyze_objects[1].default).toBe(true);
      expect(inputTypes.optional.analyze_style[1].default).toBe(true);
      expect(inputTypes.optional.analyze_colors[1].default).toBe(true);
      expect(inputTypes.optional.analyze_composition[1].default).toBe(false);
    });
  });

  describe('Node Registration', () => {
    it('should register all vision model nodes', () => {
      expect(registry.getNode('CLIPVisionLoader')).not.toBeNull();
      expect(registry.getNode('CLIPVisionEncode')).not.toBeNull();
      expect(registry.getNode('CLIPInterrogate')).not.toBeNull();
      expect(registry.getNode('ImageCaption')).not.toBeNull();
      expect(registry.getNode('ImageAnalyzer')).not.toBeNull();
    });

    it('should create node instances', () => {
      const clipLoader = registry.createNode('CLIPVisionLoader');
      expect(clipLoader).toBeInstanceOf(CLIPVisionLoader);

      const clipEncode = registry.createNode('CLIPVisionEncode');
      expect(clipEncode).toBeInstanceOf(CLIPVisionEncode);

      const interrogate = registry.createNode('CLIPInterrogate');
      expect(interrogate).toBeInstanceOf(CLIPInterrogate);

      const caption = registry.createNode('ImageCaption');
      expect(caption).toBeInstanceOf(ImageCaption);

      const analyzer = registry.createNode('ImageAnalyzer');
      expect(analyzer).toBeInstanceOf(ImageAnalyzer);
    });
  });
});

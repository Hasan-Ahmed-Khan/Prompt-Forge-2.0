/**
 * Tests for image processing nodes and workflows
 */

const NodeRegistry = require('../main/workflow/NodeRegistry');
const LoadImage = require('../main/workflow/nodes/image/LoadImage');
const ImagePreprocessor = require('../main/workflow/nodes/image/ImagePreprocessor');
const ImageToLatent = require('../main/workflow/nodes/image/ImageToLatent');
const InpaintPreprocessor = require('../main/workflow/nodes/image/InpaintPreprocessor');
const MaskFromImage = require('../main/workflow/nodes/image/MaskFromImage');
const OutpaintPreprocessor = require('../main/workflow/nodes/image/OutpaintPreprocessor');

describe('Image Processing Nodes', () => {
  let registry;

  beforeEach(() => {
    registry = new NodeRegistry();
    registry.register('LoadImage', LoadImage);
    registry.register('ImagePreprocessor', ImagePreprocessor);
    registry.register('ImageToLatent', ImageToLatent);
    registry.register('InpaintPreprocessor', InpaintPreprocessor);
    registry.register('MaskFromImage', MaskFromImage);
    registry.register('OutpaintPreprocessor', OutpaintPreprocessor);
  });

  describe('LoadImage', () => {
    it('should have correct input types', () => {
      const inputTypes = LoadImage.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.optional).toHaveProperty('upload');
    });

    it('should return IMAGE and MASK types', () => {
      const returnTypes = LoadImage.RETURN_TYPES();
      expect(returnTypes).toEqual(['IMAGE', 'MASK']);
    });

    it('should have correct category', () => {
      expect(LoadImage.CATEGORY).toBe('image');
    });
  });

  describe('ImagePreprocessor', () => {
    it('should have correct input types', () => {
      const inputTypes = ImagePreprocessor.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('target_width');
      expect(inputTypes.required).toHaveProperty('target_height');
      expect(inputTypes.required).toHaveProperty('resize_mode');
      expect(inputTypes.required).toHaveProperty('normalize');
    });

    it('should support multiple resize modes', () => {
      const inputTypes = ImagePreprocessor.INPUT_TYPES();
      const resizeModes = inputTypes.required.resize_mode[0];
      expect(resizeModes).toContain('stretch');
      expect(resizeModes).toContain('crop');
      expect(resizeModes).toContain('pad');
      expect(resizeModes).toContain('fit');
    });

    it('should return IMAGE type', () => {
      const returnTypes = ImagePreprocessor.RETURN_TYPES();
      expect(returnTypes).toEqual(['IMAGE']);
    });
  });

  describe('ImageToLatent', () => {
    it('should have correct input types', () => {
      const inputTypes = ImageToLatent.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('vae');
    });

    it('should return LATENT type', () => {
      const returnTypes = ImageToLatent.RETURN_TYPES();
      expect(returnTypes).toEqual(['LATENT']);
    });

    it('should have correct category', () => {
      expect(ImageToLatent.CATEGORY).toBe('image');
    });
  });

  describe('InpaintPreprocessor', () => {
    it('should have correct input types', () => {
      const inputTypes = InpaintPreprocessor.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('mask');
      expect(inputTypes.required).toHaveProperty('grow_mask');
      expect(inputTypes.required).toHaveProperty('blur_mask');
    });

    it('should return IMAGE and MASK types', () => {
      const returnTypes = InpaintPreprocessor.RETURN_TYPES();
      expect(returnTypes).toEqual(['IMAGE', 'MASK']);
    });

    it('should have default values for mask processing', () => {
      const inputTypes = InpaintPreprocessor.INPUT_TYPES();
      expect(inputTypes.required.grow_mask[1].default).toBe(6);
      expect(inputTypes.required.blur_mask[1].default).toBe(6);
    });
  });

  describe('MaskFromImage', () => {
    it('should have correct input types', () => {
      const inputTypes = MaskFromImage.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('method');
    });

    it('should support multiple mask creation methods', () => {
      const inputTypes = MaskFromImage.INPUT_TYPES();
      const methods = inputTypes.required.method[0];
      expect(methods).toContain('alpha');
      expect(methods).toContain('threshold');
      expect(methods).toContain('color');
      expect(methods).toContain('luminance');
    });

    it('should return MASK type', () => {
      const returnTypes = MaskFromImage.RETURN_TYPES();
      expect(returnTypes).toEqual(['MASK']);
    });

    it('should support mask inversion', () => {
      const inputTypes = MaskFromImage.INPUT_TYPES();
      expect(inputTypes.optional).toHaveProperty('invert');
    });
  });

  describe('OutpaintPreprocessor', () => {
    it('should have correct input types', () => {
      const inputTypes = OutpaintPreprocessor.INPUT_TYPES();
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.required).toHaveProperty('left');
      expect(inputTypes.required).toHaveProperty('right');
      expect(inputTypes.required).toHaveProperty('top');
      expect(inputTypes.required).toHaveProperty('bottom');
      expect(inputTypes.required).toHaveProperty('feather');
    });

    it('should return IMAGE and MASK types', () => {
      const returnTypes = OutpaintPreprocessor.RETURN_TYPES();
      expect(returnTypes).toEqual(['IMAGE', 'MASK']);
    });

    it('should have default feather value', () => {
      const inputTypes = OutpaintPreprocessor.INPUT_TYPES();
      expect(inputTypes.required.feather[1].default).toBe(40);
    });
  });

  describe('Node Registration', () => {
    it('should register all image processing nodes', () => {
      expect(registry.getNode('LoadImage')).not.toBeNull();
      expect(registry.getNode('ImagePreprocessor')).not.toBeNull();
      expect(registry.getNode('ImageToLatent')).not.toBeNull();
      expect(registry.getNode('InpaintPreprocessor')).not.toBeNull();
      expect(registry.getNode('MaskFromImage')).not.toBeNull();
      expect(registry.getNode('OutpaintPreprocessor')).not.toBeNull();
    });

    it('should create node instances', () => {
      const loadImage = registry.createNode('LoadImage');
      expect(loadImage).toBeInstanceOf(LoadImage);

      const preprocessor = registry.createNode('ImagePreprocessor');
      expect(preprocessor).toBeInstanceOf(ImagePreprocessor);
    });
  });
});

describe('Image Processing Workflows', () => {
  describe('Img2Img Workflow', () => {
    it('should have valid workflow structure', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/img2img-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow).toHaveProperty('name');
      expect(workflow).toHaveProperty('workflow');
      expect(workflow.category).toBe('img2img');
    });

    it('should include LoadImage node', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/img2img-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['1'].class_type).toBe('LoadImage');
    });

    it('should include ImagePreprocessor node', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/img2img-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['5'].class_type).toBe('ImagePreprocessor');
    });

    it('should include VAEEncode for img2img', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/img2img-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['6'].class_type).toBe('VAEEncode');
    });
  });

  describe('Inpainting Workflow', () => {
    it('should have valid workflow structure', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/inpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow).toHaveProperty('name');
      expect(workflow).toHaveProperty('workflow');
      expect(workflow.category).toBe('inpainting');
    });

    it('should include MaskFromImage node', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/inpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['2'].class_type).toBe('MaskFromImage');
    });

    it('should include InpaintPreprocessor node', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/inpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['3'].class_type).toBe('InpaintPreprocessor');
    });
  });

  describe('Outpainting Workflow', () => {
    it('should have valid workflow structure', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/outpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow).toHaveProperty('name');
      expect(workflow).toHaveProperty('workflow');
      expect(workflow.category).toBe('outpainting');
    });

    it('should include OutpaintPreprocessor node', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/outpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      expect(workflow.workflow['2'].class_type).toBe('OutpaintPreprocessor');
    });

    it('should have canvas extension parameters', () => {
      const fs = require('fs');
      const path = require('path');
      const workflowPath = path.join(__dirname, '../main/workflow/templates/outpainting-basic.json');
      const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
      
      const outpaintNode = workflow.workflow['2'];
      expect(outpaintNode.inputs).toHaveProperty('left');
      expect(outpaintNode.inputs).toHaveProperty('right');
      expect(outpaintNode.inputs).toHaveProperty('top');
      expect(outpaintNode.inputs).toHaveProperty('bottom');
    });
  });
});

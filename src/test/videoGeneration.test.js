/**
 * Video Generation Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Video Generation Nodes', () => {
  describe('LoadAnimateDiffModel', () => {
    it('should have correct input types', () => {
      const LoadAnimateDiffModel = require('../main/workflow/nodes/video/LoadAnimateDiffModel');
      const inputTypes = LoadAnimateDiffModel.INPUT_TYPES();
      
      expect(inputTypes.required).toHaveProperty('model_path');
      expect(inputTypes.optional).toHaveProperty('motion_module_path');
    });

    it('should have correct return types', () => {
      const LoadAnimateDiffModel = require('../main/workflow/nodes/video/LoadAnimateDiffModel');
      
      expect(LoadAnimateDiffModel.RETURN_TYPES).toEqual(['ANIMATEDIFF_PIPELINE']);
      expect(LoadAnimateDiffModel.CATEGORY).toBe('video/loaders');
    });
  });

  describe('LoadSVDModel', () => {
    it('should have correct input types', () => {
      const LoadSVDModel = require('../main/workflow/nodes/video/LoadSVDModel');
      const inputTypes = LoadSVDModel.INPUT_TYPES();
      
      expect(inputTypes.optional).toHaveProperty('model_path');
    });

    it('should have correct return types', () => {
      const LoadSVDModel = require('../main/workflow/nodes/video/LoadSVDModel');
      
      expect(LoadSVDModel.RETURN_TYPES).toEqual(['SVD_PIPELINE']);
      expect(LoadSVDModel.CATEGORY).toBe('video/loaders');
    });
  });

  describe('AnimateDiffGenerate', () => {
    it('should have correct input types', () => {
      const AnimateDiffGenerate = require('../main/workflow/nodes/video/AnimateDiffGenerate');
      const inputTypes = AnimateDiffGenerate.INPUT_TYPES();
      
      expect(inputTypes.required).toHaveProperty('pipeline');
      expect(inputTypes.required).toHaveProperty('prompt');
      expect(inputTypes.optional).toHaveProperty('negative_prompt');
      expect(inputTypes.optional).toHaveProperty('num_frames');
      expect(inputTypes.optional).toHaveProperty('fps');
    });

    it('should have correct return types', () => {
      const AnimateDiffGenerate = require('../main/workflow/nodes/video/AnimateDiffGenerate');
      
      expect(AnimateDiffGenerate.RETURN_TYPES).toEqual(['VIDEO']);
      expect(AnimateDiffGenerate.CATEGORY).toBe('video/generation');
    });

    it('should validate frame count range', () => {
      const AnimateDiffGenerate = require('../main/workflow/nodes/video/AnimateDiffGenerate');
      const inputTypes = AnimateDiffGenerate.INPUT_TYPES();
      
      const numFramesSpec = inputTypes.optional.num_frames;
      expect(numFramesSpec[1].min).toBe(8);
      expect(numFramesSpec[1].max).toBe(64);
    });
  });

  describe('SVDGenerate', () => {
    it('should have correct input types', () => {
      const SVDGenerate = require('../main/workflow/nodes/video/SVDGenerate');
      const inputTypes = SVDGenerate.INPUT_TYPES();
      
      expect(inputTypes.required).toHaveProperty('pipeline');
      expect(inputTypes.required).toHaveProperty('image');
      expect(inputTypes.optional).toHaveProperty('num_frames');
      expect(inputTypes.optional).toHaveProperty('motion_bucket_id');
    });

    it('should have correct return types', () => {
      const SVDGenerate = require('../main/workflow/nodes/video/SVDGenerate');
      
      expect(SVDGenerate.RETURN_TYPES).toEqual(['VIDEO']);
      expect(SVDGenerate.CATEGORY).toBe('video/generation');
    });

    it('should validate motion bucket range', () => {
      const SVDGenerate = require('../main/workflow/nodes/video/SVDGenerate');
      const inputTypes = SVDGenerate.INPUT_TYPES();
      
      const motionBucketSpec = inputTypes.optional.motion_bucket_id;
      expect(motionBucketSpec[1].min).toBe(1);
      expect(motionBucketSpec[1].max).toBe(255);
    });
  });

  describe('SaveVideo', () => {
    it('should have correct input types', () => {
      const SaveVideo = require('../main/workflow/nodes/video/SaveVideo');
      const inputTypes = SaveVideo.INPUT_TYPES();
      
      expect(inputTypes.required).toHaveProperty('video');
      expect(inputTypes.optional).toHaveProperty('filename_prefix');
    });

    it('should be an output node', () => {
      const SaveVideo = require('../main/workflow/nodes/video/SaveVideo');
      
      expect(SaveVideo.OUTPUT_NODE).toBe(true);
      expect(SaveVideo.CATEGORY).toBe('video');
    });
  });

  describe('PreviewVideo', () => {
    it('should have correct input types', () => {
      const PreviewVideo = require('../main/workflow/nodes/video/PreviewVideo');
      const inputTypes = PreviewVideo.INPUT_TYPES();
      
      expect(inputTypes.required).toHaveProperty('video');
    });

    it('should be an output node', () => {
      const PreviewVideo = require('../main/workflow/nodes/video/PreviewVideo');
      
      expect(PreviewVideo.OUTPUT_NODE).toBe(true);
      expect(PreviewVideo.CATEGORY).toBe('video');
    });
  });
});

describe('Video Workflow Templates', () => {
  it('should have text-to-video template', () => {
    const fs = require('fs');
    const path = require('path');
    
    const templatePath = path.join(__dirname, '../main/workflow/templates/text-to-video-animatediff.json');
    expect(fs.existsSync(templatePath)).toBe(true);
    
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    expect(template.id).toBe('text-to-video-animatediff');
    expect(template.metadata.category).toBe('video');
  });

  it('should have image-to-video template', () => {
    const fs = require('fs');
    const path = require('path');
    
    const templatePath = path.join(__dirname, '../main/workflow/templates/image-to-video-svd.json');
    expect(fs.existsSync(templatePath)).toBe(true);
    
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    expect(template.id).toBe('image-to-video-svd');
    expect(template.metadata.category).toBe('video');
  });

  it('text-to-video template should have correct node connections', () => {
    const fs = require('fs');
    const path = require('path');
    
    const templatePath = path.join(__dirname, '../main/workflow/templates/text-to-video-animatediff.json');
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    
    // Should have LoadAnimateDiffModel -> AnimateDiffGenerate -> PreviewVideo/SaveVideo
    expect(template.nodes['1'].type).toBe('LoadAnimateDiffModel');
    expect(template.nodes['2'].type).toBe('AnimateDiffGenerate');
    expect(template.nodes['3'].type).toBe('PreviewVideo');
    expect(template.nodes['4'].type).toBe('SaveVideo');
    
    // Check connections
    expect(template.connections).toHaveLength(3);
  });

  it('image-to-video template should have correct node connections', () => {
    const fs = require('fs');
    const path = require('path');
    
    const templatePath = path.join(__dirname, '../main/workflow/templates/image-to-video-svd.json');
    const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    
    // Should have LoadImage + LoadSVDModel -> SVDGenerate -> PreviewVideo/SaveVideo
    expect(template.nodes['1'].type).toBe('LoadImage');
    expect(template.nodes['2'].type).toBe('LoadSVDModel');
    expect(template.nodes['3'].type).toBe('SVDGenerate');
    expect(template.nodes['4'].type).toBe('PreviewVideo');
    expect(template.nodes['5'].type).toBe('SaveVideo');
    
    // Check connections
    expect(template.connections).toHaveLength(4);
  });
});

describe('Video Node Types', () => {
  it('should have VIDEO type defined', () => {
    const { NODE_TYPES } = require('../main/workflow/NodeTypes');
    
    expect(NODE_TYPES).toHaveProperty('VIDEO');
    expect(NODE_TYPES.VIDEO.name).toBe('VIDEO');
    expect(NODE_TYPES.VIDEO.color).toBeDefined();
  });

  it('should have ANIMATEDIFF_PIPELINE type defined', () => {
    const { NODE_TYPES } = require('../main/workflow/NodeTypes');
    
    expect(NODE_TYPES).toHaveProperty('ANIMATEDIFF_PIPELINE');
    expect(NODE_TYPES.ANIMATEDIFF_PIPELINE.name).toBe('ANIMATEDIFF_PIPELINE');
  });

  it('should have SVD_PIPELINE type defined', () => {
    const { NODE_TYPES } = require('../main/workflow/NodeTypes');
    
    expect(NODE_TYPES).toHaveProperty('SVD_PIPELINE');
    expect(NODE_TYPES.SVD_PIPELINE.name).toBe('SVD_PIPELINE');
  });

  it('should have video categories defined', () => {
    const { NODE_CATEGORIES } = require('../main/workflow/NodeTypes');
    
    expect(NODE_CATEGORIES).toHaveProperty('video/loaders');
    expect(NODE_CATEGORIES).toHaveProperty('video/generation');
    expect(NODE_CATEGORIES).toHaveProperty('video');
  });
});

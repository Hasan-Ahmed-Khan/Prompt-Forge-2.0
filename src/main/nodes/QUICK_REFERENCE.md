# Node Implementation Quick Reference

## Project Statistics
- **Total JavaScript Files**: 91 files
- **Total Nodes Implemented**: 60+ nodes
- **Categories**: 16 categories
- **Python Bridge Nodes**: 80+ additional nodes

## Directory Structure
```
src/main/nodes/
├── advanced_samplers/    # Advanced sampling methods
├── audio/                # Audio processing nodes
├── base/                 # Base node classes
├── conditioning/         # 7 conditioning nodes ✅
├── controlnet/           # ControlNet nodes
├── image/                # 20 image processing nodes ✅
├── image_processing/     # Additional image ops
├── latent/               # 10 latent space nodes ✅
├── loaders/              # 11 model loader nodes ✅
├── mask/                 # 13 mask operation nodes ✅
├── model_operations/     # Model manipulation
├── morphology/           # 3 morphology nodes ✅
├── sampling/             # 2 sampling nodes ✅
├── specialized/          # Specialized model nodes
├── utility/              # 5 utility nodes ✅
└── video/                # Video processing nodes
```

## Recently Added Nodes (28 total)

### Loaders (6)
```javascript
CLIPLoaderNode              // Load CLIP text encoders
DualCLIPLoaderNode          // Load dual CLIP models
UNETLoaderNode              // Load UNET models
CLIPVisionLoaderNode        // Load CLIP vision models
StyleModelLoaderNode        // Load style models
LoraLoaderModelOnlyNode     // Load LoRA (model only)
```

### Conditioning (3)
```javascript
CLIPSetLastLayerNode              // Set CLIP layer cutoff
ConditioningConcatNode            // Concatenate conditioning
ConditioningSetAreaPercentageNode // Set area by percentage
```

### Latent (5)
```javascript
LatentUpscaleByNode    // Upscale by factor
LatentBlendNode        // Blend latents
LatentRotateNode       // Rotate latents
LatentFlipNode         // Flip latents
LatentCropNode         // Crop latents
```

### Image (11)
```javascript
ImageCropNode                  // Crop images
RepeatImageBatchNode           // Repeat in batch
ImageFromBatchNode             // Extract from batch
ImageAddNoiseNode              // Add noise
ImageStitchNode                // Stitch images
ResizeAndPadImageNode          // Resize and pad
GetImageSizeNode               // Get dimensions
ImageRotateNode                // Rotate images
ImageFlipNode                  // Flip images
ImageScaleToMaxDimensionNode   // Scale to max dimension
```

### Morphology (3)
```javascript
MorphologyNode         // Morphological operations
ImageRGBToYUVNode      // RGB to YUV conversion
ImageYUVToRGBNode      // YUV to RGB conversion
```

## Node Implementation Pattern

### Basic Node Structure
```javascript
const { ComfyNode } = require('../base/ComfyNode');

class MyNode extends ComfyNode {
  static type = 'MyNode';
  static category = 'category/subcategory';

  static getInputSpec() {
    return {
      required: {
        input1: { type: 'TYPE', default: value, min: 0, max: 100 },
        input2: { type: 'COMBO', options: ['opt1', 'opt2'] }
      },
      optional: {
        input3: { type: 'TYPE' }
      }
    };
  }

  static getOutputSpec() {
    return ['OUTPUT_TYPE'];
  }

  async execute(inputs) {
    const { input1, input2, input3 } = inputs;
    return this.callPythonNode('MyNode', { input1, input2, input3 });
  }
}

module.exports = { MyNode };
```

### Common Input Types
- `IMAGE` - Image tensor
- `LATENT` - Latent tensor
- `CONDITIONING` - Conditioning data
- `MODEL` - Model object
- `CLIP` - CLIP model
- `VAE` - VAE model
- `MASK` - Mask tensor
- `INT` - Integer value
- `FLOAT` - Float value
- `STRING` - String value
- `BOOLEAN` - Boolean value
- `COMBO` - Dropdown selection

### Adding a New Node

1. **Create Node File**
```bash
# Create in appropriate category folder
src/main/nodes/[category]/MyNewNode.js
```

2. **Implement Node Class**
```javascript
// Follow the pattern above
// Extend ComfyNode
// Define inputs/outputs
// Use callPythonNode()
```

3. **Update Category Index**
```javascript
// src/main/nodes/[category]/index.js
const { MyNewNode } = require('./MyNewNode');

module.exports = {
  // ... existing nodes
  MyNewNode
};
```

4. **Update Main Index**
```javascript
// src/main/nodes/index.js
// Ensure category is exported
const category = require('./category');

module.exports = {
  ...category,
  // ... other categories
};
```

5. **Update Documentation**
```markdown
# src/main/nodes/ALL_NODES_LIST.md
- [x] MyNewNode
```

## Testing New Nodes

### 1. Check Syntax
```bash
npm run lint
```

### 2. Test Node Registration
```javascript
const nodes = require('./src/main/nodes');
console.log(nodes.MyNewNode); // Should not be undefined
```

### 3. Test in Workflow
```javascript
const workflow = {
  nodes: {
    "1": {
      class_type: "MyNewNode",
      inputs: { /* ... */ }
    }
  }
};
```

## Common Issues & Solutions

### Issue: Node not found
**Solution**: Check that node is exported in category index and main index

### Issue: Python bridge error
**Solution**: Verify node name matches ComfyUI node exactly

### Issue: Type mismatch
**Solution**: Check input/output types match ComfyUI specifications

### Issue: Missing parameters
**Solution**: Ensure all required inputs are defined in getInputSpec()

## Performance Tips

1. **Use Python Bridge**: Let ComfyUI handle heavy processing
2. **Batch Operations**: Process multiple items together
3. **Lazy Loading**: Only load models when needed
4. **Cache Results**: Cache expensive computations

## Best Practices

1. ✅ Follow naming conventions (PascalCase for classes)
2. ✅ Use descriptive variable names
3. ✅ Add JSDoc comments
4. ✅ Handle errors gracefully
5. ✅ Test with various input types
6. ✅ Document special requirements
7. ✅ Keep nodes focused (single responsibility)
8. ✅ Use TypeScript types when available

## Resources

- **ComfyUI Docs**: https://github.com/comfyanonymous/ComfyUI
- **Node Reference**: `ComfyUI-master/nodes.py`
- **Implementation Guide**: `src/main/nodes/IMPLEMENTATION_GUIDE.md`
- **All Nodes List**: `src/main/nodes/ALL_NODES_LIST.md`
- **Summary**: `src/main/nodes/NODES_ADDED_SUMMARY.md`

## Quick Commands

```bash
# Count total nodes
Get-ChildItem -Path "src/main/nodes" -Recurse -Filter "*Node.js" | Measure-Object

# List all categories
Get-ChildItem -Path "src/main/nodes" -Directory

# Find a specific node
Get-ChildItem -Path "src/main/nodes" -Recurse -Filter "*NodeName*.js"

# Check for syntax errors
npm run lint

# Run tests
npm test
```

## Node Categories Overview

| Category | Count | Status | Description |
|----------|-------|--------|-------------|
| Loaders | 11 | ✅ Complete | Model loading nodes |
| Conditioning | 7 | ✅ Complete | Text conditioning |
| Latent | 10 | ✅ Complete | Latent operations |
| Image | 20 | ✅ Complete | Image processing |
| Mask | 13 | ✅ Complete | Mask operations |
| Morphology | 3 | ✅ Complete | Morphological ops |
| Sampling | 2 | ✅ Complete | Sampling methods |
| Utility | 5 | ✅ Complete | Utility nodes |
| Advanced Samplers | 1+ | 🔄 Partial | Advanced sampling |
| ControlNet | 1+ | 🔄 Partial | ControlNet support |
| Video | 0+ | 🔄 Bridge | Video processing |
| Audio | 0+ | 🔄 Bridge | Audio processing |
| Model Ops | 0+ | 🔄 Bridge | Model operations |
| Specialized | 0+ | 🔄 Bridge | Special models |

**Legend:**
- ✅ Complete: Fully implemented in JavaScript
- 🔄 Partial: Some nodes implemented, others via bridge
- 🔄 Bridge: Available via Python bridge

## Next Priority Nodes

1. **SaveAnimatedWEBP** - Save animated images
2. **SaveAnimatedPNG** - Save animated PNGs
3. **VAEDecodeTiled** - Tiled VAE decoding
4. **VAEEncodeTiled** - Tiled VAE encoding
5. **LatentFromBatch** - Extract latent from batch
6. **RepeatLatentBatch** - Repeat latent batch
7. **KSamplerSelect** - Select sampler type
8. **BasicScheduler** - Basic noise scheduler
9. **ModelMergeSimple** - Simple model merging
10. **LoadVideo** - Load video files

## Support

For issues or questions:
1. Check `IMPLEMENTATION_GUIDE.md`
2. Review `ALL_NODES_LIST.md`
3. Examine existing node implementations
4. Refer to ComfyUI documentation

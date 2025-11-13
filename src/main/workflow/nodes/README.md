# ComfyUI-Style Node Library

This directory contains a comprehensive implementation of ComfyUI-compatible nodes for the PromptForge workflow system.

## Overview

The node library provides a complete set of nodes organized into categories, with full type validation, metadata generation, and connection validation.

## Node Categories

### Loaders (6 nodes)
Nodes for loading models, checkpoints, and resources:
- **CheckpointLoaderSimple**: Load Stable Diffusion checkpoint files
- **LoraLoader**: Load and apply LoRA to both model and CLIP
- **LoraLoaderModelOnly**: Load and apply LoRA to model only
- **VAELoader**: Load VAE models
- **UpscaleModelLoader**: Load upscale models for image enhancement
- **ControlNetLoader**: Load ControlNet models

### Conditioning (6 nodes)
Nodes for text encoding and conditioning:
- **CLIPTextEncode**: Encode text prompts using CLIP
- **CLIPTextEncodeSDXL**: Encode text for SDXL with dual text encoders
- **CLIPSetLastLayer**: Set which CLIP layer to use for encoding
- **ConditioningCombine**: Combine multiple conditioning inputs
- **ConditioningAverage**: Average two conditioning inputs with adjustable strength

### Sampling (3 nodes)
Nodes for image generation sampling:
- **KSampler**: Main sampling node with standard options
- **KSamplerAdvanced**: Advanced sampling with noise control and step range
- **SamplerCustom**: Custom sampler with full control using custom sigmas

### Latent (4 nodes)
Nodes for latent space operations:
- **EmptyLatentImage**: Create empty latent image
- **LatentUpscale**: Upscale latent to specific dimensions
- **LatentUpscaleBy**: Upscale latent by scale factor
- **LatentComposite**: Composite two latent images together

### Image (6 nodes)
Nodes for image processing and output:
- **VAEDecode**: Decode latent to image using VAE
- **VAEEncode**: Encode image to latent using VAE
- **SaveImage**: Save image to disk
- **ImageScale**: Scale image to specific dimensions
- **ImageUpscaleWithModel**: Upscale image using AI model
- **ImageBatch**: Combine multiple images into batch

### ControlNet (3 nodes)
Nodes for ControlNet guidance:
- **ControlNetLoader**: Load ControlNet models
- **ControlNetApply**: Apply ControlNet to conditioning
- **ControlNetApplyAdvanced**: Apply ControlNet with advanced timing control

### Model Patches (2 nodes)
Nodes for model merging and patching:
- **ModelMergeSimple**: Merge two models with simple ratio
- **ModelMergeBlocks**: Merge models with per-block control

### Utils (3 nodes)
Utility nodes:
- **PrimitiveNode**: Output constant values
- **RerouteNode**: Reroute connections for cleaner workflows
- **NoteNode**: Add notes and documentation to workflows
- **PreviewImage**: Preview images during workflow execution

## Node Type System

### Connection Types

All nodes use typed connections with color-coding:

| Type | Color | Description |
|------|-------|-------------|
| MODEL | Purple (#B39DDB) | Stable Diffusion model |
| CLIP | Yellow (#FFD54F) | CLIP text encoder |
| VAE | Orange (#FF6E40) | VAE encoder/decoder |
| CONDITIONING | Pink (#F48FB1) | Text conditioning |
| LATENT | Cyan (#4FC3F7) | Latent image |
| IMAGE | Blue (#64B5F6) | Image data |
| MASK | Green (#81C784) | Image mask |
| CONTROL_NET | Orange (#FFB74D) | ControlNet model |
| UPSCALE_MODEL | Purple (#9575CD) | Upscale model |
| SAMPLER | Teal (#4DB6AC) | Sampler configuration |
| SIGMAS | Indigo (#7986CB) | Noise schedule sigmas |

### Widget Types

Nodes support various widget types for parameters:
- **string**: Text input
- **int**: Integer number input
- **float**: Floating point number input
- **boolean**: Checkbox
- **select**: Dropdown selection
- **multiline**: Multi-line text area
- **slider**: Slider for numeric values with min/max

## Usage

### Registering Nodes

```javascript
const NodeRegistry = require('./NodeRegistry');
const { registerAllNodes } = require('./nodes');

const registry = new NodeRegistry();
registerAllNodes(registry);
```

### Creating Node Instances

```javascript
const node = registry.createNode('CheckpointLoaderSimple');
node.setContext(executionContext);
const result = await node.execute('model.safetensors');
```

### Getting Node Metadata

```javascript
const metadata = registry.getNodeMetadata('KSampler');
console.log(metadata.inputs);  // Array of input specifications
console.log(metadata.outputs); // Array of output specifications
```

### Validating Connections

```javascript
const { areTypesCompatible } = require('./NodeTypes');

const isValid = areTypesCompatible('MODEL', 'MODEL'); // true
const isInvalid = areTypesCompatible('MODEL', 'CLIP'); // false
```

## Creating Custom Nodes

To create a custom node, extend the BaseNode class:

```javascript
const BaseNode = require('./BaseNode');

class MyCustomNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        input1: ['STRING', { default: '' }],
        input2: ['INT', { default: 0, min: 0, max: 100 }],
      },
      optional: {
        input3: ['FLOAT', { default: 1.0 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['STRING'];
  }

  static get RETURN_NAMES() {
    return ['output'];
  }

  static get FUNCTION() {
    return 'execute';
  }

  static get CATEGORY() {
    return 'custom';
  }

  static get DISPLAY_NAME() {
    return 'My Custom Node';
  }

  static get DESCRIPTION() {
    return 'Description of what this node does';
  }

  async execute(input1, input2, input3 = 1.0) {
    // Your node logic here
    const result = `${input1} - ${input2} - ${input3}`;
    return [result];
  }
}

module.exports = MyCustomNode;
```

## Node Execution Context

Nodes have access to an execution context that provides:
- **getPythonBridge()**: Access to Python runtime for ML operations
- **loadModel()**: Load models from registry
- **emit()**: Emit progress events
- **getCache()**: Access result cache

## Testing

Run the node library tests:

```bash
npm test nodeLibrary.test.js
```

Or test manually:

```bash
node -e "const NodeRegistry = require('./src/main/workflow/NodeRegistry'); const { registerAllNodes } = require('./src/main/workflow/nodes'); const registry = new NodeRegistry(); registerAllNodes(registry); console.log(registry.getStatistics());"
```

## Architecture

```
nodes/
├── BaseNode.js              # Base class for all nodes
├── index.js                 # Export all nodes
├── README.md               # This file
├── loaders/                # Model loading nodes
├── conditioning/           # Text encoding nodes
├── sampling/              # Sampling nodes
├── latent/                # Latent operations
├── image/                 # Image processing
├── controlnet/            # ControlNet nodes
├── model_patches/         # Model merging
└── utils/                 # Utility nodes

Supporting files:
├── NodeRegistry.js        # Node registration and discovery
├── NodeTypes.js          # Type definitions and validation
└── NodeMetadata.js       # Metadata generation
```

## ComfyUI Compatibility

This node library is designed to be compatible with ComfyUI workflows:
- Same node naming conventions
- Same input/output types
- Same parameter specifications
- Compatible workflow JSON format

You can import ComfyUI workflows and they will work with these nodes (assuming the Python backend supports the operations).

## Future Enhancements

Planned additions:
- Advanced nodes (FreeU, HyperTile, etc.)
- Animation nodes (AnimateDiff, frame interpolation)
- Audio nodes (text-to-speech, music generation)
- Video nodes (video processing, frame extraction)
- Custom node loader for community nodes

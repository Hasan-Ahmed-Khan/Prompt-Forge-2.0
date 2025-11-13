# Node Library Quick Reference

## Quick Start

```javascript
const NodeRegistry = require('./NodeRegistry');
const { registerAllNodes } = require('./nodes');

const registry = new NodeRegistry();
registerAllNodes(registry);
```

## Node Categories

| Category | Count | Icon | Description |
|----------|-------|------|-------------|
| Loaders | 6 | 📦 | Load models and resources |
| Conditioning | 6 | 📝 | Text encoding and conditioning |
| Sampling | 3 | 🎨 | Image generation samplers |
| Latent | 4 | 🔲 | Latent space operations |
| Image | 6 | 🖼️ | Image processing and output |
| ControlNet | 3 | 🎮 | ControlNet guidance |
| Model Patches | 2 | 🔧 | Model merging |
| Utils | 3 | 🔨 | Utility nodes |

## Connection Types & Colors

```javascript
MODEL        → #B39DDB (Purple)
CLIP         → #FFD54F (Yellow)
VAE          → #FF6E40 (Orange)
CONDITIONING → #F48FB1 (Pink)
LATENT       → #4FC3F7 (Cyan)
IMAGE        → #64B5F6 (Blue)
CONTROL_NET  → #FFB74D (Orange)
```

## Common Workflows

### Basic Text-to-Image
```
CheckpointLoaderSimple → MODEL, CLIP, VAE
CLIPTextEncode (positive) → CONDITIONING
CLIPTextEncode (negative) → CONDITIONING
EmptyLatentImage → LATENT
KSampler → LATENT
VAEDecode → IMAGE
SaveImage
```

### With LoRA
```
CheckpointLoaderSimple → MODEL, CLIP, VAE
LoraLoader → MODEL, CLIP
CLIPTextEncode → CONDITIONING
KSampler → LATENT
VAEDecode → IMAGE
SaveImage
```

### With ControlNet
```
CheckpointLoaderSimple → MODEL, CLIP, VAE
ControlNetLoader → CONTROL_NET
ControlNetApply → CONDITIONING
KSampler → LATENT
VAEDecode → IMAGE
SaveImage
```

## Node API

### Get Node
```javascript
const nodeClass = registry.getNode('KSampler');
```

### Get Metadata
```javascript
const metadata = registry.getNodeMetadata('KSampler');
// Returns: { className, displayName, description, category, inputs, outputs, ... }
```

### Create Instance
```javascript
const node = registry.createNode('KSampler');
node.setContext(executionContext);
const result = await node.execute(...args);
```

### Validate Connection
```javascript
const { areTypesCompatible } = require('./NodeTypes');
const isValid = areTypesCompatible('MODEL', 'MODEL'); // true
```

### Create Template
```javascript
const { createNodeTemplate } = require('./NodeMetadata');
const template = createNodeTemplate('KSampler', metadata, x, y);
```

## Widget Types

| Type | Description | Example |
|------|-------------|---------|
| string | Text input | `['STRING', { default: '' }]` |
| int | Integer input | `['INT', { default: 0, min: 0, max: 100 }]` |
| float | Float input | `['FLOAT', { default: 1.0, min: 0, max: 10, step: 0.1 }]` |
| boolean | Checkbox | `['BOOLEAN', { default: true }]` |
| select | Dropdown | `[['option1', 'option2'], { default: 'option1' }]` |
| multiline | Text area | `['STRING', { multiline: true }]` |
| slider | Numeric slider | `['INT', { min: 0, max: 100 }]` (auto-inferred) |

## Creating Custom Nodes

```javascript
const BaseNode = require('./BaseNode');

class MyNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        input1: ['STRING', { default: '' }],
        input2: ['INT', { default: 0, min: 0, max: 100 }],
      },
    };
  }

  static get RETURN_TYPES() {
    return ['STRING'];
  }

  static get CATEGORY() {
    return 'custom';
  }

  static get DISPLAY_NAME() {
    return 'My Custom Node';
  }

  async execute(input1, input2) {
    return [`${input1}: ${input2}`];
  }
}

module.exports = MyNode;
```

## Validation

### Input Validation
```javascript
const result = registry.validateNodeInputs('KSampler', inputs);
if (!result.valid) {
  console.error(result.errors);
}
```

### Connection Validation
```javascript
const isValid = registry.validateConnection('MODEL', 'CLIP'); // false
```

## Statistics

```javascript
const stats = registry.getStatistics();
// { totalNodes: 32, totalCategories: 9, nodesByCategory: {...} }
```

## Search

```javascript
const results = registry.searchNodes('sampler');
// Returns array of matching node metadata
```

## Categories

```javascript
const categories = registry.getCategories();
// Returns array of category info objects

const nodesInCategory = registry.getNodesByCategory('sampling');
// Returns array of node class names
```

## Testing

```bash
# Verify all nodes
node verify-node-library.js

# Run tests
npm test nodeLibrary.test.js
```

## Common Patterns

### Check if node exists
```javascript
const exists = registry.getNode('NodeName') !== null;
```

### Get all nodes in category
```javascript
const samplers = registry.getNodesByCategory('sampling')
  .map(name => registry.getNodeMetadata(name));
```

### Find nodes by type
```javascript
const allNodes = registry.getAllNodeMetadata();
const imageNodes = allNodes.filter(n => 
  n.outputs.some(o => o.type === 'IMAGE')
);
```

### Validate workflow
```javascript
function validateWorkflow(workflow) {
  for (const [nodeId, node] of Object.entries(workflow)) {
    const result = registry.validateNodeInputs(node.class_type, node.inputs);
    if (!result.valid) {
      return { valid: false, nodeId, errors: result.errors };
    }
  }
  return { valid: true };
}
```

## Tips

1. **Always register nodes before use**: Call `registerAllNodes(registry)` first
2. **Use metadata for UI**: The metadata system provides all info needed for rendering
3. **Validate connections**: Use `areTypesCompatible()` before connecting nodes
4. **Check node existence**: Always verify a node exists before using it
5. **Use categories**: Organize UI by categories for better UX
6. **Color-code connections**: Use type colors for visual clarity
7. **Widget inference**: Let the system infer widget types automatically
8. **Extend BaseNode**: Always extend BaseNode for custom nodes

## Troubleshooting

### Node not found
```javascript
if (!registry.getNode('NodeName')) {
  console.error('Node not registered. Did you call registerAllNodes()?');
}
```

### Invalid connection
```javascript
if (!areTypesCompatible(sourceType, targetType)) {
  console.error(`Cannot connect ${sourceType} to ${targetType}`);
}
```

### Missing required input
```javascript
const validation = registry.validateNodeInputs(className, inputs);
if (!validation.valid) {
  console.error('Missing inputs:', validation.errors);
}
```

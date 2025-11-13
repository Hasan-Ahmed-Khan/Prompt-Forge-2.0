# ComfyUI Nodes Integration Guide

## Overview

The ComfyUI nodes system is now fully integrated into the Electron application with complete Python bridge support for executing all 140+ ComfyUI nodes.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Renderer Process                         │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              nodesAPI.js (Renderer API)                 │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │ IPC
┌──────────────────────────┴──────────────────────────────────┐
│                      Main Process                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │          nodeHandlers.js (IPC Handlers)                 │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │      nodesIntegration.js (Integration Layer)            │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         NodeManager.js (Node Management)                │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │        PythonBridge.js (Python Communication)           │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │ stdio
┌──────────────────────────┴──────────────────────────────────┐
│                    Python Process                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              bridge.py (Python Bridge)                  │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │           ComfyUI Nodes (140+ nodes)                    │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components

### 1. Renderer Process (`src/renderer/api/nodesAPI.js`)

Provides a clean API for the renderer process to interact with nodes:

```javascript
const nodesAPI = require('./api/nodesAPI');

// Initialize
await nodesAPI.initialize();

// Get available node types
const types = await nodesAPI.getAvailableTypes();

// Create a node
const node = await nodesAPI.createNode('CLIPTextEncodeNode', 'node_1');

// Execute a node
const result = await nodesAPI.executeNode('node_1', {
  text: 'a beautiful landscape',
  clip: clipModel
});
```

### 2. IPC Handlers (`src/main/ipc/nodeHandlers.js`)

Handles IPC communication between renderer and main process:

- `nodes:initialize` - Initialize the node system
- `nodes:getAvailableTypes` - Get all available node types
- `nodes:getMetadata` - Get metadata for a specific node
- `nodes:getAllMetadata` - Get metadata for all nodes
- `nodes:create` - Create a node instance
- `nodes:execute` - Execute a node
- `nodes:delete` - Delete a node
- `nodes:clearAll` - Clear all nodes
- `nodes:loadWorkflow` - Load a workflow
- `nodes:getAvailableModels` - Get available models
- `nodes:shutdown` - Shutdown the node system

### 3. Integration Layer (`src/main/integration/nodesIntegration.js`)

Main integration point that coordinates all components:

```javascript
const { getInstance } = require('./integration/nodesIntegration');

const integration = getInstance();
await integration.initialize();

// Get status
const status = integration.getStatus();
console.log(`Nodes available: ${status.nodeCount}`);
```

### 4. Node Manager (`src/main/services/NodeManager.js`)

Manages node instances and execution:

```javascript
const { getInstance } = require('./services/NodeManager');

const manager = getInstance();
await manager.initialize();

// Create and execute nodes
const node = manager.createNode('KSamplerNode', 'sampler_1');
const result = await manager.executeNode('sampler_1', inputs);
```

### 5. Python Bridge (`src/main/services/PythonBridge.js`)

Handles communication with Python process:

```javascript
const { getInstance } = require('./services/PythonBridge');

const bridge = getInstance();
await bridge.initialize();

// Execute a node in Python
const result = await bridge.execute('clip_text_encode', {
  text: 'prompt',
  clip: clipModel
});
```

### 6. Python Bridge Script (`src/main/python/bridge.py`)

Python script that executes ComfyUI nodes:

- Loads all ComfyUI node classes
- Maps JavaScript node names to Python node names
- Executes nodes and returns results
- Handles serialization of PyTorch tensors

## Usage Examples

### Example 1: Simple Text-to-Image Workflow

```javascript
const nodesAPI = require('./api/nodesAPI');

async function generateImage() {
  await nodesAPI.initialize();

  // Create nodes
  await nodesAPI.createNode('CheckpointLoaderNode', 'checkpoint');
  await nodesAPI.createNode('CLIPTextEncodeNode', 'positive');
  await nodesAPI.createNode('CLIPTextEncodeNode', 'negative');
  await nodesAPI.createNode('EmptyLatentImageNode', 'latent');
  await nodesAPI.createNode('KSamplerNode', 'sampler');
  await nodesAPI.createNode('VAEDecodeNode', 'decoder');
  await nodesAPI.createNode('SaveImageNode', 'save');

  // Execute workflow
  const checkpoint = await nodesAPI.executeNode('checkpoint', {
    ckpt_name: 'model.safetensors'
  });

  const positive = await nodesAPI.executeNode('positive', {
    text: 'a beautiful landscape',
    clip: checkpoint.clip
  });

  const negative = await nodesAPI.executeNode('negative', {
    text: 'ugly, blurry',
    clip: checkpoint.clip
  });

  const latent = await nodesAPI.executeNode('latent', {
    width: 512,
    height: 512,
    batch_size: 1
  });

  const sampled = await nodesAPI.executeNode('sampler', {
    model: checkpoint.model,
    seed: 42,
    steps: 20,
    cfg: 7.0,
    sampler_name: 'euler',
    scheduler: 'normal',
    positive: positive.conditioning,
    negative: negative.conditioning,
    latent_image: latent.latent,
    denoise: 1.0
  });

  const decoded = await nodesAPI.executeNode('decoder', {
    samples: sampled.latent,
    vae: checkpoint.vae
  });

  const saved = await nodesAPI.executeNode('save', {
    images: decoded.image,
    filename_prefix: 'output'
  });

  console.log('Image saved:', saved);
}
```

### Example 2: Get Available Models

```javascript
async function listModels() {
  await nodesAPI.initialize();

  const checkpoints = await nodesAPI.getAvailableModels('checkpoints');
  const loras = await nodesAPI.getAvailableModels('loras');
  const vaes = await nodesAPI.getAvailableModels('vae');

  console.log('Checkpoints:', checkpoints);
  console.log('LoRAs:', loras);
  console.log('VAEs:', vaes);
}
```

### Example 3: Load ComfyUI Workflow JSON

```javascript
async function loadWorkflow(workflowJson) {
  await nodesAPI.initialize();

  const nodes = await nodesAPI.loadWorkflow(workflowJson);
  console.log(`Loaded ${nodes.length} nodes`);

  // Execute workflow...
}
```

## Integration with Main Process

The nodes integration is automatically initialized in `main.js`:

```javascript
// In main.js
const { getInstance: getNodesIntegration } = require('./integration/nodesIntegration');

let nodesIntegration;

async function initializeNodesIntegration() {
  nodesIntegration = getNodesIntegration();
  await nodesIntegration.initialize();
}

app.whenReady().then(async () => {
  // ... other initialization
  await initializeNodesIntegration();
  // ... continue
});

app.on('window-all-closed', async () => {
  if (nodesIntegration) {
    await nodesIntegration.shutdown();
  }
  // ... other cleanup
});
```

## Node Types Available

### Core Nodes (25 nodes)
- Conditioning: 4 nodes
- Sampling: 2 nodes
- Latent: 5 nodes
- Loaders: 5 nodes
- Image: 9 nodes

### Advanced Nodes (10 nodes)
- Advanced Samplers: 1+ nodes
- ControlNet: 1+ nodes
- Utility: 5 nodes
- Mask Operations: 13 nodes
- Morphology: 3 nodes
- Image Processing: 1+ nodes

### Python Bridge Supported (105+ nodes)
- Video Processing
- Audio Processing
- Model Operations
- Specialized Models (FLUX, SD3, Stable Cascade, etc.)
- And many more...

## Error Handling

All operations include proper error handling:

```javascript
try {
  const result = await nodesAPI.executeNode('node_1', inputs);
} catch (error) {
  console.error('Node execution failed:', error.message);
  // Handle error appropriately
}
```

## Performance Considerations

1. **Node Caching**: Node instances are cached for reuse
2. **Python Process**: Single Python process handles all node executions
3. **Model Caching**: Models are cached in Python process
4. **Async Execution**: All operations are asynchronous
5. **IPC Optimization**: Efficient message passing between processes

## Testing

Run the integration test:

```bash
node src/test/nodesIntegration.test.js
```

## Troubleshooting

### Python Bridge Not Initializing

Check that:
1. Python is installed and in PATH
2. ComfyUI dependencies are installed
3. ComfyUI-master folder exists in project root

### Node Execution Fails

Check that:
1. Node inputs are correct and complete
2. Required models are available
3. Python bridge is initialized
4. Check Python process stderr for errors

### IPC Communication Issues

Check that:
1. IPC handlers are registered
2. Renderer process is using correct API
3. Main process is initialized

## Future Enhancements

- [ ] Add node execution progress tracking
- [ ] Implement node execution caching
- [ ] Add visual node editor
- [ ] Support custom node loading
- [ ] Add workflow validation UI
- [ ] Implement node performance profiling

## Support

For issues or questions:
1. Check the logs in main process console
2. Check Python process stderr
3. Review the test file for examples
4. Consult the IMPLEMENTATION_GUIDE.md

---

**Status**: ✅ Fully Integrated  
**Version**: 1.0.0  
**Last Updated**: Task 7 Complete

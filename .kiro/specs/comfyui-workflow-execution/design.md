# Design Document

## Overview

This design document outlines the architecture for implementing full ComfyUI compatibility in PromptForge. The system will integrate ComfyUI's execution engine, complete node library, and all frontend features while maintaining compatibility with the existing PromptForge architecture.

The design follows a modular approach with clear separation between:
- **Backend Execution** - Python-based node execution engine
- **Node System** - Comprehensive node library with 140+ nodes
- **Frontend UI** - React-based visual workflow editor
- **Communication Layer** - IPC and WebSocket for real-time updates
- **Storage Layer** - Workflow persistence, caching, and history

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Electron Main Process                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   IPC        │  │  WebSocket   │  │   HTTP       │      │
│  │  Handlers    │  │   Server     │  │   Server     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│  ┌──────┴──────────────────┴──────────────────┴───────┐     │
│  │          Workflow Execution Coordinator            │     │
│  └──────┬──────────────────┬──────────────────┬───────┘     │
│         │                  │                  │               │
│  ┌──────┴───────┐  ┌──────┴───────┐  ┌──────┴───────┐      │
│  │   Node       │  │   Queue      │  │   Cache      │      │
│  │  Registry    │  │  Manager     │  │  Manager     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│  ┌──────┴──────────────────┴──────────────────┴───────┐     │
│  │            Python Bridge (child_process)           │     │
│  └──────────────────────────┬──────────────────────────┘     │
│                             │                                 │
└─────────────────────────────┼─────────────────────────────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────┐
│                    Python Process                             │
├─────────────────────────────┴─────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Execution   │  │    Model     │  │   Sampler    │      │
│  │   Engine     │  │  Management  │  │   System     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│  ┌──────┴──────────────────┴──────────────────┴───────┐     │
│  │              ComfyUI Core Libraries                │     │
│  │  (comfy/, comfy_execution/, comfy_extras/)         │     │
│  └────────────────────────────────────────────────────┘     │
│                                                               │
└───────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────┐
│                   Renderer Process (React)                    │
├─────────────────────────────┴─────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Workflow Section Component                  │   │
│  └──────┬───────────────────────────────────────┬───────┘   │
│         │                                        │            │
│  ┌──────┴───────┐  ┌──────────────┐  ┌─────────┴──────┐    │
│  │   Node       │  │   Canvas     │  │    Queue       │    │
│  │  Palette     │  │   Editor     │  │   Manager      │    │
│  └──────────────┘  └──────┬───────┘  └────────────────┘    │
│                            │                                  │
│  ┌──────────────┐  ┌──────┴───────┐  ┌──────────────┐      │
│  │ Properties   │  │   Results    │  │   History    │      │
│  │   Panel      │  │   Viewer     │  │   Browser    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Node Registry System

**Purpose:** Manage all available nodes and their metadata

**Location:** `src/main/workflow/NodeRegistry.js`

**Key Methods:**
```javascript
class NodeRegistry {
  // Register a single node
  registerNode(nodeClass)
  
  // Register multiple nodes from a module
  registerNodesFromModule(module)
  
  // Get node definition by class name
  getNodeDefinition(className)
  
  // Get all nodes in a category
  getNodesByCategory(category)
  
  // Search nodes by name or description
  searchNodes(query)
  
  // Export all node definitions for frontend
  exportNodeDefinitions()
  
  // Validate node inputs/outputs
  validateNodeConnection(fromNode, fromSocket, toNode, toSocket)
}
```

**Node Definition Format:**
```javascript
{
  className: "CLIPTextEncode",
  displayName: "CLIP Text Encode",
  category: "conditioning",
  description: "Encodes text using CLIP model",
  inputs: {
    required: {
      text: ["STRING", { multiline: true }],
      clip: ["CLIP", {}]
    },
    optional: {},
    hidden: {}
  },
  outputs: ["CONDITIONING"],
  function: "encode"
}
```

### 2. Workflow Execution Engine

**Purpose:** Execute workflows using DAG-based topological sorting

**Location:** `src/main/execution/WorkflowExecutor.js`

**Key Components:**

**WorkflowGraph:**
```javascript
class WorkflowGraph {
  constructor(workflow)
  
  // Build DAG from workflow JSON
  buildGraph()
  
  // Perform topological sort
  topologicalSort()
  
  // Find nodes that depend on a given node
  getDependents(nodeId)
  
  // Find nodes that a given node depends on
  getDependencies(nodeId)
  
  // Detect cycles
  detectCycles()
  
  // Get execution order
  getExecutionOrder()
}
```

**WorkflowExecutor:**
```javascript
class WorkflowExecutor {
  constructor(workflow, options)
  
  // Execute entire workflow
  async execute()
  
  // Execute a single node
  async executeNode(nodeId)
  
  // Handle node execution result
  handleNodeResult(nodeId, result)
  
  // Handle node execution error
  handleNodeError(nodeId, error)
  
  // Interrupt execution
  interrupt()
  
  // Get execution progress
  getProgress()
}
```

**Execution Flow:**
1. Parse workflow JSON
2. Build dependency graph
3. Perform topological sort
4. Execute nodes in order
5. Cache results
6. Send progress updates
7. Return final outputs

### 3. Python Bridge

**Purpose:** Communication between Node.js and Python for model execution

**Location:** `src/main/python/PythonBridge.js`

**Architecture:**
```javascript
class PythonBridge {
  constructor()
  
  // Start Python process
  async start()
  
  // Stop Python process
  async stop()
  
  // Execute Python function
  async execute(functionName, args)
  
  // Load model
  async loadModel(modelPath, modelType)
  
  // Unload model
  async unloadModel(modelId)
  
  // Execute node in Python
  async executeNode(nodeClass, inputs)
  
  // Get VRAM usage
  async getVRAMUsage()
  
  // Handle Python process crash
  handleCrash()
}
```

**Communication Protocol:**
```javascript
// Request format
{
  id: "unique-request-id",
  type: "execute_node",
  data: {
    nodeClass: "KSampler",
    inputs: {
      model: "<model_data>",
      seed: 12345,
      steps: 30,
      // ...
    }
  }
}

// Response format
{
  id: "unique-request-id",
  type: "result",
  data: {
    outputs: {
      latent: "<latent_data>"
    }
  }
}

// Progress update format
{
  type: "progress",
  data: {
    nodeId: "node-123",
    step: 15,
    totalSteps: 30,
    preview: "<base64_image>"
  }
}
```

### 4. Cache System

**Purpose:** Cache node execution results to avoid redundant computation

**Location:** `src/main/execution/ExecutionCache.js`

**Cache Types:**

**BasicCache:**
```javascript
class BasicCache {
  // Store result
  set(key, value)
  
  // Retrieve result
  get(key)
  
  // Check if cached
  has(key)
  
  // Clear cache
  clear()
  
  // Generate cache key from inputs
  generateKey(nodeId, inputs)
}
```

**LRUCache:**
```javascript
class LRUCache extends BasicCache {
  constructor(maxSize)
  
  // Evict least recently used
  evict()
  
  // Update access time
  touch(key)
}
```

**DependencyAwareCache:**
```javascript
class DependencyAwareCache extends BasicCache {
  // Track dependencies
  addDependency(nodeId, dependsOn)
  
  // Invalidate dependent caches
  invalidate(nodeId)
  
  // Get cache statistics
  getStats()
}
```

### 5. Queue Management

**Purpose:** Manage multiple workflow executions

**Location:** `src/main/workflow/QueueManager.js`

**Queue Item Structure:**
```javascript
{
  id: "queue-item-123",
  workflow: { /* workflow JSON */ },
  priority: 1,
  status: "pending", // pending, running, completed, failed, canceled
  progress: 0,
  startTime: null,
  endTime: null,
  results: null,
  error: null
}
```

**QueueManager:**
```javascript
class QueueManager {
  // Add workflow to queue
  enqueue(workflow, priority = 0)
  
  // Remove from queue
  dequeue(itemId)
  
  // Get queue status
  getQueue()
  
  // Reorder queue
  reorder(itemId, newPosition)
  
  // Cancel execution
  cancel(itemId)
  
  // Process next item
  async processNext()
  
  // Get queue statistics
  getStats()
}
```

### 6. Model Management

**Purpose:** Discover, load, and manage AI models

**Location:** `src/main/models/ModelManager.js`

**Model Registry:**
```javascript
class ModelManager {
  // Scan model directories
  async scanModels()
  
  // Get models by type
  getModelsByType(type)
  
  // Get model metadata
  getModelMetadata(modelPath)
  
  // Extract model preview
  extractPreview(modelPath)
  
  // Download model
  async downloadModel(url, destination)
  
  // Validate model
  validateModel(modelPath)
  
  // Get model hash
  getModelHash(modelPath)
}
```

**Model Types:**
- checkpoints (Stable Diffusion models)
- loras (LoRA files)
- controlnet (ControlNet models)
- vae (VAE models)
- clip (CLIP text encoders)
- clip_vision (CLIP vision models)
- upscale_models (Upscaling models)
- embeddings (Textual inversion)
- hypernetworks (Hypernetwork models)

### 7. Node Library Structure

**Purpose:** Organize all 140+ nodes into categories

**Directory Structure:**
```
src/main/nodes/
├── base/
│   ├── BaseNode.js
│   └── NodeTypes.js
├── conditioning/
│   ├── CLIPTextEncode.js
│   ├── ConditioningCombine.js
│   ├── ConditioningAverage.js
│   └── ConditioningSetArea.js
├── sampling/
│   ├── KSampler.js
│   ├── KSamplerAdvanced.js
│   └── CustomSampler.js
├── latent/
│   ├── EmptyLatentImage.js
│   ├── LatentUpscale.js
│   ├── LatentComposite.js
│   └── VAEDecode.js
├── loaders/
│   ├── CheckpointLoader.js
│   ├── LoraLoader.js
│   ├── VAELoader.js
│   └── ControlNetLoader.js
├── image/
│   ├── LoadImage.js
│   ├── SaveImage.js
│   ├── ImageScale.js
│   └── ImageUpscale.js
├── controlnet/
│   ├── ControlNetApply.js
│   └── ControlNetPreprocessor.js
├── video/
│   ├── LoadVideo.js
│   ├── SaveVideo.js
│   └── VideoFrameExtract.js
├── audio/
│   ├── LoadAudio.js
│   └── AudioEncode.js
├── api/
│   ├── OpenAINode.js
│   ├── RunwayNode.js
│   ├── PikaNode.js
│   └── [18 more API nodes]
├── advanced/
│   ├── ModelMerge.js
│   ├── FreeU.js
│   ├── HyperTile.js
│   └── [40+ advanced nodes]
└── utility/
    ├── Reroute.js
    ├── Note.js
    └── Primitive.js
```

### 8. Frontend Components

**Purpose:** Visual workflow editor and UI

**Component Hierarchy:**
```
WorkflowSection
├── WorkflowToolbar
│   ├── NewButton
│   ├── OpenButton
│   ├── SaveButton
│   ├── ExecuteButton
│   └── SettingsButton
├── NodePalette
│   ├── SearchBar
│   ├── CategoryFilter
│   └── NodeList
├── WorkflowCanvas
│   ├── NodeRenderer
│   ├── ConnectionRenderer
│   ├── SelectionBox
│   └── Minimap
├── PropertiesPanel
│   ├── NodeProperties
│   ├── InputWidgets
│   └── OutputDisplay
├── QueuePanel
│   ├── QueueList
│   ├── QueueControls
│   └── ProgressDisplay
├── ResultsPanel
│   ├── ImageGallery
│   ├── ImagePreview
│   └── ResultActions
└── HistoryPanel
    ├── HistoryList
    ├── HistoryFilter
    └── HistoryDetails
```

**WorkflowCanvas Component:**
```javascript
class WorkflowCanvas extends React.Component {
  state = {
    nodes: [],
    connections: [],
    selectedNodes: [],
    zoom: 1.0,
    pan: { x: 0, y: 0 }
  }
  
  // Node operations
  addNode(nodeType, position)
  removeNode(nodeId)
  moveNode(nodeId, position)
  selectNode(nodeId)
  
  // Connection operations
  addConnection(fromNode, fromSocket, toNode, toSocket)
  removeConnection(connectionId)
  validateConnection(fromNode, fromSocket, toNode, toSocket)
  
  // Canvas operations
  zoom(delta)
  pan(delta)
  fitToView()
  
  // Rendering
  renderNodes()
  renderConnections()
  renderSelection()
}
```

### 9. WebSocket Communication

**Purpose:** Real-time updates from backend to frontend

**Location:** `src/main/websocket/WebSocketServer.js`

**Message Types:**
```javascript
// Progress update
{
  type: "progress",
  data: {
    queueItemId: "queue-123",
    nodeId: "node-456",
    progress: 0.5,
    step: 15,
    totalSteps: 30
  }
}

// Node execution start
{
  type: "node_start",
  data: {
    queueItemId: "queue-123",
    nodeId: "node-456",
    nodeName: "KSampler"
  }
}

// Node execution complete
{
  type: "node_complete",
  data: {
    queueItemId: "queue-123",
    nodeId: "node-456",
    outputs: { /* ... */ }
  }
}

// Preview image
{
  type: "preview",
  data: {
    queueItemId: "queue-123",
    nodeId: "node-456",
    image: "data:image/png;base64,..."
  }
}

// Execution complete
{
  type: "execution_complete",
  data: {
    queueItemId: "queue-123",
    results: { /* ... */ },
    executionTime: 45.2
  }
}

// Error
{
  type: "error",
  data: {
    queueItemId: "queue-123",
    nodeId: "node-456",
    error: "Error message",
    stack: "Stack trace"
  }
}

// Queue update
{
  type: "queue_update",
  data: {
    queue: [ /* queue items */ ]
  }
}
```

## Data Models

### Workflow Format

**ComfyUI-Compatible JSON:**
```javascript
{
  "version": "1.0",
  "nodes": {
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": "sd_xl_base_1.0.safetensors"
      }
    },
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "a beautiful landscape",
        "clip": ["1", 1]
      }
    },
    "3": {
      "class_type": "KSampler",
      "inputs": {
        "model": ["1", 0],
        "positive": ["2", 0],
        "negative": ["4", 0],
        "latent_image": ["5", 0],
        "seed": 12345,
        "steps": 30,
        "cfg": 7.5,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0
      }
    }
  },
  "metadata": {
    "name": "Basic txt2img",
    "description": "Simple text to image workflow",
    "author": "user",
    "created": "2025-01-08T12:00:00Z",
    "tags": ["txt2img", "basic"]
  }
}
```

### Node Input/Output Types

**Type System:**
```javascript
const NodeTypes = {
  // Basic types
  STRING: "STRING",
  INT: "INT",
  FLOAT: "FLOAT",
  BOOLEAN: "BOOLEAN",
  
  // Model types
  MODEL: "MODEL",
  CLIP: "CLIP",
  VAE: "VAE",
  CONTROL_NET: "CONTROL_NET",
  UPSCALE_MODEL: "UPSCALE_MODEL",
  
  // Data types
  IMAGE: "IMAGE",
  LATENT: "LATENT",
  MASK: "MASK",
  CONDITIONING: "CONDITIONING",
  
  // Audio/Video types
  AUDIO: "AUDIO",
  VIDEO: "VIDEO",
  
  // Utility types
  ANY: "*"
}
```

## Error Handling

### Error Categories

1. **Validation Errors**
   - Missing required inputs
   - Invalid input types
   - Circular dependencies
   - Disconnected nodes

2. **Execution Errors**
   - Node execution failures
   - Python process crashes
   - Out of memory errors
   - Model loading failures

3. **System Errors**
   - File system errors
   - Network errors
   - Permission errors
   - Configuration errors

### Error Handling Strategy

```javascript
class ErrorHandler {
  // Categorize error
  categorizeError(error)
  
  // Generate user-friendly message
  formatErrorMessage(error)
  
  // Log error with context
  logError(error, context)
  
  // Attempt recovery
  attemptRecovery(error)
  
  // Notify user
  notifyUser(error)
}
```

### Error Recovery

- **Node Failure:** Skip node, mark as failed, continue with independent nodes
- **Python Crash:** Restart Python process, retry execution
- **Out of Memory:** Clear cache, unload models, retry with lower batch size
- **Model Not Found:** Prompt user to download or select alternative

## Testing Strategy

### Unit Tests

**Node Registry:**
- Test node registration
- Test node search
- Test connection validation
- Test node definition export

**Workflow Execution:**
- Test DAG building
- Test topological sort
- Test cycle detection
- Test execution order

**Cache System:**
- Test cache hit/miss
- Test LRU eviction
- Test dependency invalidation
- Test cache statistics

### Integration Tests

**Python Bridge:**
- Test process start/stop
- Test command execution
- Test error handling
- Test crash recovery

**Workflow Execution:**
- Test simple workflows
- Test complex workflows
- Test error scenarios
- Test interruption

**Queue Management:**
- Test queue operations
- Test priority handling
- Test concurrent execution
- Test cancellation

### End-to-End Tests

**Complete Workflows:**
- Test txt2img workflow
- Test img2img workflow
- Test ControlNet workflow
- Test LoRA workflow
- Test upscaling workflow
- Test batch processing

**UI Interactions:**
- Test node creation
- Test connection creation
- Test workflow save/load
- Test execution and results

## Performance Considerations

### Optimization Strategies

1. **Node Execution**
   - Parallel execution of independent nodes
   - Result caching to avoid redundant computation
   - Lazy loading of models
   - Memory management and cleanup

2. **UI Rendering**
   - Virtual scrolling for large node lists
   - Canvas optimization with off-screen culling
   - Debounced updates for real-time changes
   - Memoization of expensive computations

3. **Data Transfer**
   - Efficient serialization (MessagePack, Protocol Buffers)
   - Streaming for large data
   - Compression for images
   - Shared memory for Python bridge

4. **Caching**
   - Multi-level cache hierarchy
   - Intelligent cache eviction
   - Cache warming for common operations
   - Persistent cache across sessions

### Performance Metrics

- Node execution time
- Workflow execution time
- Memory usage
- Cache hit rate
- UI frame rate
- WebSocket latency

## Security Considerations

### Custom Node Sandboxing

```javascript
class NodeSandbox {
  // Execute node in isolated environment
  async executeInSandbox(nodeCode, inputs)
  
  // Restrict file system access
  restrictFileAccess(allowedPaths)
  
  // Restrict network access
  restrictNetworkAccess(allowedHosts)
  
  // Monitor resource usage
  monitorResources(limits)
  
  // Terminate on timeout
  enforceTimeout(timeout)
}
```

### API Key Management

- Store API keys in OS keychain
- Encrypt keys at rest
- Never log or expose keys
- Validate keys before use
- Support key rotation

### Workflow Validation

- Validate workflow structure
- Sanitize user inputs
- Check for malicious code
- Verify node signatures
- Scan for vulnerabilities

## Deployment Considerations

### Python Environment

- Bundle Python interpreter
- Include all required dependencies
- Support virtual environments
- Handle version conflicts
- Provide fallback mechanisms

### Model Distribution

- Support model downloading
- Verify model integrity (checksums)
- Handle large file downloads
- Resume interrupted downloads
- Organize models by type

### Updates and Migrations

- Version workflow format
- Migrate old workflows
- Update node definitions
- Handle breaking changes
- Provide migration tools

## Conclusion

This design provides a comprehensive architecture for full ComfyUI compatibility in PromptForge. The modular design allows for incremental implementation while maintaining system stability. The use of established patterns (DAG execution, caching, WebSocket communication) ensures reliability and performance.

Key design principles:
- **Modularity:** Clear separation of concerns
- **Compatibility:** Full ComfyUI workflow support
- **Performance:** Caching and optimization throughout
- **Extensibility:** Plugin system for custom nodes
- **Reliability:** Comprehensive error handling
- **User Experience:** Real-time updates and intuitive UI

# Workflow Execution Engine API Documentation

## Overview

The Workflow Execution Engine provides a complete system for executing ComfyUI-compatible workflows with DAG-based execution, caching, progress tracking, and comprehensive error handling.

## Core Classes

### WorkflowGraph

Manages the workflow graph structure, including nodes, connections, and execution order.

#### Constructor

```javascript
const graph = new WorkflowGraph(workflowJson);
```

**Parameters:**
- `workflowJson` (Object, optional): ComfyUI workflow JSON

#### Methods

##### `buildFromWorkflowJson(workflowJson)`

Build graph from ComfyUI workflow JSON format.

```javascript
const workflowJson = {
  "1": {
    "class_type": "LoadImage",
    "inputs": { "image": "input.png" }
  },
  "2": {
    "class_type": "ImageScale",
    "inputs": {
      "image": ["1", 0],
      "width": 512
    }
  }
};

graph.buildFromWorkflowJson(workflowJson);
```

##### `topologicalSort()`

Calculate execution order using Kahn's algorithm.

```javascript
const executionOrder = graph.topologicalSort();
// Returns: ['1', '2', '3', ...]
```

**Returns:** Array of node IDs in execution order

**Throws:** Error if graph contains cycles

##### `detectCycles()`

Detect cycles in the graph using DFS.

```javascript
const cycleInfo = graph.detectCycles();
// Returns: { hasCycle: false, cycle: null }
// or: { hasCycle: true, cycle: ['1', '2', '3', '1'] }
```

**Returns:** Object with `hasCycle` (boolean) and `cycle` (Array or null)

##### `getDependencies(nodeId, recursive)`

Get all nodes that a given node depends on.

```javascript
const deps = graph.getDependencies('5', true);
// Returns: ['1', '2', '3', '4']
```

**Parameters:**
- `nodeId` (string): Node ID
- `recursive` (boolean): If true, get all transitive dependencies

**Returns:** Array of node IDs

##### `getDependents(nodeId, recursive)`

Get all nodes that depend on a given node.

```javascript
const dependents = graph.getDependents('2', true);
// Returns: ['3', '4', '5']
```

**Parameters:**
- `nodeId` (string): Node ID
- `recursive` (boolean): If true, get all transitive dependents

**Returns:** Array of node IDs

##### `validate()`

Validate the graph structure.

```javascript
const validation = graph.validate();
if (!validation.valid) {
  console.error('Errors:', validation.errors);
}
```

**Returns:** Object with `valid` (boolean) and `errors` (Array)

##### `getSubgraph(nodeId)`

Extract a subgraph containing a node and all its dependencies.

```javascript
const subgraph = graph.getSubgraph('5');
```

**Returns:** New WorkflowGraph instance

##### `toWorkflowJson()`

Export graph to ComfyUI workflow JSON format.

```javascript
const json = graph.toWorkflowJson();
```

**Returns:** ComfyUI-compatible workflow JSON

##### `getStats()`

Get graph statistics.

```javascript
const stats = graph.getStats();
// Returns: {
//   nodeCount: 7,
//   connectionCount: 9,
//   startNodes: 2,
//   endNodes: 1,
//   hasCycles: false,
//   maxDepth: 4,
//   avgConnections: 2.57
// }
```

---

### WorkflowExecutor

Executes workflows with caching, progress tracking, and error handling.

#### Constructor

```javascript
const executor = new WorkflowExecutor({
  graph: workflowGraph,
  cache: executionCache,
  nodeRegistry: nodeRegistry,
  executionContext: context,
  pythonBridge: bridge
});
```

**Options:**
- `graph` (WorkflowGraph): Workflow graph to execute
- `cache` (ExecutionCache, optional): Cache for results
- `nodeRegistry` (NodeRegistry, optional): Node registry for node classes
- `executionContext` (ExecutionContext, optional): Execution context
- `pythonBridge` (PythonBridge, optional): Python bridge for model execution

#### Methods

##### `execute(initialInputs)`

Execute the entire workflow.

```javascript
const results = await executor.execute({
  seed: 12345,
  steps: 30
});
```

**Parameters:**
- `initialInputs` (Object, optional): Initial input values

**Returns:** Promise<Map> - Map of node results

**Throws:** Error if execution fails

##### `executeNode(nodeId, initialInputs)`

Execute a single node.

```javascript
const result = await executor.executeNode('3', {});
```

**Parameters:**
- `nodeId` (string): Node ID to execute
- `initialInputs` (Object, optional): Initial input values

**Returns:** Promise<any> - Node execution result

##### `interrupt()`

Interrupt execution gracefully.

```javascript
executor.interrupt();
```

##### `cancel()`

Cancel execution immediately (alias for interrupt).

```javascript
executor.cancel();
```

##### `getProgress()`

Get current execution progress.

```javascript
const progress = executor.getProgress();
// Returns: {
//   executing: true,
//   currentNode: '3',
//   currentNodeClass: 'KSampler',
//   progress: 0.5,
//   completed: 3,
//   total: 6,
//   elapsedTime: 1500,
//   estimatedTimeRemaining: 1500
// }
```

**Returns:** Object with progress information

##### `getStatistics()`

Get execution statistics.

```javascript
const stats = executor.getStatistics();
// Returns: {
//   totalExecutionTime: 3000,
//   nodeCount: 6,
//   averageNodeTime: 500,
//   slowestNodes: [...],
//   cacheStats: {...},
//   errorCount: 0,
//   errors: []
// }
```

**Returns:** Object with execution statistics

##### `getSlowestNodes(limit)`

Get slowest executing nodes.

```javascript
const slowest = executor.getSlowestNodes(5);
// Returns: [
//   { nodeId: '5', className: 'KSampler', time: 2500 },
//   { nodeId: '6', className: 'VAEDecode', time: 300 },
//   ...
// ]
```

**Parameters:**
- `limit` (number): Number of nodes to return

**Returns:** Array of node performance data

#### Events

The executor emits the following events:

##### `start`

Emitted when execution starts.

```javascript
executor.on('start', (data) => {
  console.log(`Started execution of ${data.nodeCount} nodes`);
});
```

**Data:** `{ nodeCount, timestamp }`

##### `nodeStart`

Emitted when a node starts executing.

```javascript
executor.on('nodeStart', (data) => {
  console.log(`Executing ${data.className}`);
});
```

**Data:** `{ nodeId, className, progress }`

##### `nodeComplete`

Emitted when a node completes execution.

```javascript
executor.on('nodeComplete', (data) => {
  console.log(`Node ${data.nodeId} completed in ${data.executionTime}ms`);
});
```

**Data:** `{ nodeId, className, result, progress, executionTime }`

##### `nodeError`

Emitted when a node execution fails.

```javascript
executor.on('nodeError', (data) => {
  console.error(`Node ${data.nodeId} failed: ${data.error}`);
});
```

**Data:** `{ nodeId, className, error, stack }`

##### `cacheHit`

Emitted when a cached result is used.

```javascript
executor.on('cacheHit', (data) => {
  console.log(`Cache hit for node ${data.nodeId}`);
});
```

**Data:** `{ nodeId, cacheKey }`

##### `complete`

Emitted when workflow execution completes.

```javascript
executor.on('complete', (data) => {
  console.log(`Completed in ${data.executionTime}ms`);
});
```

**Data:** `{ results, executionTime, nodeCount, errors }`

##### `error`

Emitted when workflow execution fails.

```javascript
executor.on('error', (data) => {
  console.error(`Execution failed: ${data.error}`);
});
```

**Data:** `{ error, stack, currentNode, executionTime, errors }`

##### `interrupted`

Emitted when execution is interrupted.

```javascript
executor.on('interrupted', (data) => {
  console.log(`Interrupted at node ${data.nodeId}`);
});
```

**Data:** `{ nodeId, completedNodes, totalNodes }`

---

### ExecutionContext

Provides context for node execution, including input resolution and type validation.

#### Constructor

```javascript
const context = new ExecutionContext({
  promptId: 'prompt-123',
  workflow: workflowJson,
  nodeId: '5',
  nodeClass: 'KSampler',
  modelRegistry: registry,
  hardwareUtils: utils,
  pythonBridge: bridge,
  nodeRegistry: nodeRegistry,
  nodeOutputs: outputsMap,
  metadata: {},
  progressCallback: (progress, message) => {}
});
```

#### Methods

##### `resolveNodeInputs(nodeId, nodeData, connections)`

Resolve all inputs for a node.

```javascript
const inputs = context.resolveNodeInputs('5', nodeData, connections);
// Returns: {
//   model: <model_object>,
//   positive: <conditioning>,
//   negative: <conditioning>,
//   seed: 12345,
//   steps: 30,
//   ...
// }
```

**Returns:** Object with resolved input values

##### `setOutput(data)`

Set output data for current node.

```javascript
context.setOutput(result);
```

##### `getNodeOutput(nodeId)`

Get output data from a node.

```javascript
const output = context.getNodeOutput('3');
```

##### `validateOutput(data, returnTypes)`

Validate output data against return types.

```javascript
const validation = context.validateOutput(result, ['IMAGE', 'MASK']);
if (!validation.valid) {
  console.error('Output validation errors:', validation.errors);
}
```

**Returns:** Object with `valid` (boolean) and `errors` (Array)

##### `loadModel(modelPath, modelType)`

Load a model through Python bridge.

```javascript
const model = await context.loadModel('sd_xl_base_1.0.safetensors', 'checkpoint');
```

##### `reportProgress(progress, message)`

Report progress to callback.

```javascript
context.reportProgress(0.5, 'Generating image...');
```

---

## Usage Examples

### Basic Workflow Execution

```javascript
const WorkflowGraph = require('./src/main/execution/WorkflowGraph');
const WorkflowExecutor = require('./src/main/execution/WorkflowExecutor');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');

// Load workflow
const workflowJson = require('./workflow.json');

// Create graph
const graph = new WorkflowGraph(workflowJson);

// Validate
const validation = graph.validate();
if (!validation.valid) {
  throw new Error('Invalid workflow');
}

// Create executor
const nodeRegistry = new NodeRegistry();
nodeRegistry.loadNodesFromDirectory('./src/main/nodes');

const executor = new WorkflowExecutor({
  graph,
  nodeRegistry
});

// Execute
const results = await executor.execute();
console.log('Results:', results);
```

### With Caching

```javascript
const { DependencyAwareCache } = require('./src/main/execution/ExecutionCache');

const cache = new DependencyAwareCache(1000);

const executor = new WorkflowExecutor({
  graph,
  cache,
  nodeRegistry
});

// First execution - no cache
await executor.execute();

// Second execution - uses cache
await executor.execute();

console.log('Cache stats:', cache.getStats());
```

### With Progress Tracking

```javascript
const executor = new WorkflowExecutor({ graph, nodeRegistry });

executor.on('nodeStart', (data) => {
  const percent = (data.progress * 100).toFixed(1);
  console.log(`[${percent}%] ${data.className}`);
});

executor.on('nodeComplete', (data) => {
  console.log(`  ✓ ${data.executionTime}ms`);
});

await executor.execute();
```

### With Error Handling

```javascript
try {
  const results = await executor.execute();
} catch (error) {
  console.error('Execution failed:', error.message);
  
  const stats = executor.getStatistics();
  console.error('Errors:', stats.errors);
}
```

### With Interruption

```javascript
const executor = new WorkflowExecutor({ graph, nodeRegistry });

// Start execution
const executionPromise = executor.execute();

// Interrupt after 5 seconds
setTimeout(() => {
  executor.interrupt();
}, 5000);

try {
  await executionPromise;
} catch (error) {
  console.log('Execution was interrupted');
}
```

---

## Type System

### Input Types

- `STRING` - Text string
- `INT` - Integer number
- `FLOAT` - Floating point number
- `BOOLEAN` - Boolean value
- `MODEL` - AI model
- `CLIP` - CLIP text encoder
- `VAE` - VAE model
- `CONDITIONING` - Conditioning data
- `LATENT` - Latent space data
- `IMAGE` - Image data
- `MASK` - Mask data
- `*` or `ANY` - Any type (wildcard)

### Input Specification Format

```javascript
{
  required: {
    inputName: [type, options]
  },
  optional: {
    inputName: [type, options]
  },
  hidden: {
    inputName: [type, options]
  }
}
```

**Options:**
- `default` - Default value
- `min` - Minimum value (for numbers)
- `max` - Maximum value (for numbers)
- `step` - Step size (for numbers)
- `multiline` - Multiline text (for strings)

---

## Error Types

### Validation Errors

- `cycle` - Graph contains cycles
- `disconnected` - Node is disconnected
- `missing_node` - Connection references non-existent node

### Execution Errors

- Node execution failures
- Missing inputs
- Type mismatches
- Python bridge errors

---

## Performance Tips

1. **Use Caching**: Enable caching to avoid redundant computation
2. **Optimize Graph**: Remove unnecessary nodes
3. **Monitor Progress**: Use events to track execution
4. **Handle Errors**: Implement proper error handling
5. **Clean Up**: Clear results and cache when done

---

## Integration

### With Python Bridge

```javascript
const pythonBridge = require('./src/main/pythonBridge');

const executor = new WorkflowExecutor({
  graph,
  nodeRegistry,
  pythonBridge
});
```

### With WebSocket

```javascript
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8188 });

executor.on('nodeComplete', (data) => {
  wss.clients.forEach(client => {
    client.send(JSON.stringify({
      type: 'progress',
      data
    }));
  });
});
```

### With IPC (Electron)

```javascript
const { ipcMain } = require('electron');

ipcMain.handle('workflow:execute', async (event, workflowJson) => {
  const graph = new WorkflowGraph(workflowJson);
  const executor = new WorkflowExecutor({ graph, nodeRegistry });
  
  executor.on('nodeComplete', (data) => {
    event.sender.send('workflow:progress', data);
  });
  
  return await executor.execute();
});
```

---

## Testing

```javascript
const assert = require('assert');

// Test graph building
const graph = new WorkflowGraph(workflowJson);
assert.equal(graph.nodes.size, 7);

// Test topological sort
const order = graph.topologicalSort();
assert.equal(order.length, 7);

// Test cycle detection
const cycleInfo = graph.detectCycles();
assert.equal(cycleInfo.hasCycle, false);

// Test execution
const results = await executor.execute();
assert(results.has('7'));
```

---

## License

MIT

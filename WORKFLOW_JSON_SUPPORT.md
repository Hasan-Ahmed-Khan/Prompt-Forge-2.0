# ComfyUI Workflow JSON Support

## Overview

The system now supports loading, parsing, and executing ComfyUI workflow JSON files. This allows you to import workflows created in ComfyUI and execute them in your application.

---

## Features

### ✅ Implemented
- **Load workflow JSON files** - Parse ComfyUI workflow format
- **Validate workflow structure** - Check for errors and missing nodes
- **Convert to execution graph** - Build dependency graph
- **Extract node information** - Access prompts, parameters, etc.
- **Execution order calculation** - Topological sort for correct execution
- **Progress tracking** - Monitor workflow execution
- **Compatibility checking** - Verify node availability
- **Statistics generation** - Analyze workflow composition

---

## Quick Start

### 1. Load a Workflow

```javascript
const WorkflowJSONLoader = require('./src/main/workflow/WorkflowJSONLoader');

// Load from file
const workflow = WorkflowJSONLoader.loadFromFile('my-workflow.json');

// Or parse from string
const jsonString = fs.readFileSync('workflow.json', 'utf8');
const workflow = WorkflowJSONLoader.parseWorkflow(jsonString);
```

### 2. Analyze Workflow

```javascript
// Get statistics
const stats = WorkflowJSONLoader.getStatistics(workflow);
console.log(`Nodes: ${stats.totalNodes}`);
console.log(`Links: ${stats.totalLinks}`);
console.log('Node types:', stats.nodeTypes);

// Convert to execution graph
const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
console.log('Execution order:', graph.executionOrder);
```

### 3. Execute Workflow

```javascript
const WorkflowJSONExecutor = require('./src/main/workflow/WorkflowJSONExecutor');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');

// Set up registry
const registry = new NodeRegistry();
registry.loadNodesFromDirectory('./src/main/nodes');

// Create executor
const executor = new WorkflowJSONExecutor({
  nodeRegistry: registry,
  pythonBridge: myPythonBridge, // Optional
  verbose: true
});

// Execute workflow
const result = await executor.executeFromFile('workflow.json');
console.log('Result:', result);
```

### 4. Execute with Progress

```javascript
const result = await executor.executeWithProgress(
  'workflow.json',
  (nodeId, progress) => {
    console.log(`Progress: ${progress.toFixed(1)}% - Node ${nodeId}`);
  }
);
```

---

## Workflow JSON Format

ComfyUI workflows use this structure:

```json
{
  "last_node_id": 114,
  "last_link_id": 165,
  "nodes": [
    {
      "id": 55,
      "type": "VAEDecode",
      "pos": [2025.25, 787.59],
      "size": {"0": 293.58, "1": 55.87},
      "order": 30,
      "mode": 0,
      "inputs": [
        {"name": "samples", "type": "LATENT", "link": 59},
        {"name": "vae", "type": "VAE", "link": 57}
      ],
      "outputs": [
        {"name": "IMAGE", "type": "IMAGE", "links": [68]}
      ],
      "properties": {},
      "widgets_values": []
    }
  ],
  "links": [
    [57, 41, 2, 55, 1, "VAE"]
  ],
  "groups": [],
  "config": {},
  "version": 0.4
}
```

### Node Structure
- **id**: Unique node identifier
- **type**: Node class name (e.g., "VAEDecode", "KSampler")
- **pos**: [x, y] position in UI
- **size**: Node dimensions
- **order**: Execution order hint
- **mode**: 0 = active, 4 = bypassed
- **inputs**: Array of input connections
- **outputs**: Array of output connections
- **widgets_values**: Parameter values (e.g., prompts, settings)

### Link Structure
Links are arrays: `[id, sourceNodeId, sourceSlot, targetNodeId, targetSlot, type]`

---

## API Reference

### WorkflowJSONLoader

#### Static Methods

**loadFromFile(filePath)**
```javascript
const workflow = WorkflowJSONLoader.loadFromFile('workflow.json');
```

**parseWorkflow(jsonString)**
```javascript
const workflow = WorkflowJSONLoader.parseWorkflow(jsonString);
```

**getStatistics(workflow)**
```javascript
const stats = WorkflowJSONLoader.getStatistics(workflow);
// Returns: { totalNodes, totalLinks, nodeTypes, version }
```

**toExecutionGraph(workflow)**
```javascript
const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
// Returns: { nodes, edges, executionOrder }
```

**validateCompatibility(workflow, nodeRegistry)**
```javascript
const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);
// Returns: { valid, errors, warnings, missingNodes }
```

**extractWidgetValues(node, nodeClass)**
```javascript
const values = WorkflowJSONLoader.extractWidgetValues(node, NodeClass);
// Returns: { inputName: value, ... }
```

---

### WorkflowJSONExecutor

#### Constructor

```javascript
const executor = new WorkflowJSONExecutor({
  nodeRegistry: registry,    // Required
  pythonBridge: bridge,      // Optional
  verbose: true              // Optional
});
```

#### Methods

**executeFromFile(filePath, options)**
```javascript
const result = await executor.executeFromFile('workflow.json', {
  ignoreValidation: false,
  onNodeComplete: (nodeId) => console.log(`Node ${nodeId} done`)
});
```

**executeFromString(jsonString, options)**
```javascript
const result = await executor.executeFromString(jsonString);
```

**executeWithProgress(filePath, progressCallback)**
```javascript
const result = await executor.executeWithProgress(
  'workflow.json',
  (nodeId, progress) => {
    console.log(`${progress.toFixed(1)}% complete`);
  }
);
```

**validateWorkflow(filePath)**
```javascript
const validation = executor.validateWorkflow('workflow.json');
console.log('Valid:', validation.valid);
console.log('Missing nodes:', validation.missingNodes);
```

**getWorkflowInfo(filePath)**
```javascript
const info = executor.getWorkflowInfo('workflow.json');
console.log('Version:', info.version);
console.log('Statistics:', info.statistics);
console.log('Execution order:', info.executionOrder);
```

---

## Examples

### Example 1: Load and Analyze

```javascript
const WorkflowJSONLoader = require('./src/main/workflow/WorkflowJSONLoader');

// Load workflow
const workflow = WorkflowJSONLoader.loadFromFile('my-workflow.json');

// Get statistics
const stats = WorkflowJSONLoader.getStatistics(workflow);
console.log(`Total nodes: ${stats.totalNodes}`);
console.log(`Total links: ${stats.totalLinks}`);

// Show node types
Object.entries(stats.nodeTypes).forEach(([type, count]) => {
  console.log(`  ${type}: ${count}`);
});

// Get execution order
const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
console.log('Execution order:', graph.executionOrder);
```

### Example 2: Extract Information

```javascript
// Find all KSampler nodes
const ksamplers = workflow.nodes.filter(n => n.type === 'KSampler');

ksamplers.forEach(node => {
  console.log(`KSampler ${node.id}:`);
  console.log(`  Seed: ${node.widgetValues[0]}`);
  console.log(`  Steps: ${node.widgetValues[2]}`);
  console.log(`  CFG: ${node.widgetValues[3]}`);
  console.log(`  Sampler: ${node.widgetValues[4]}`);
});

// Find all text prompts
const textEncoders = workflow.nodes.filter(n => n.type === 'CLIPTextEncode');

textEncoders.forEach(node => {
  const prompt = node.widgetValues[0];
  console.log(`Prompt: ${prompt}`);
});
```

### Example 3: Validate Before Execution

```javascript
const registry = new NodeRegistry();
registry.loadNodesFromDirectory('./src/main/nodes');

const workflow = WorkflowJSONLoader.loadFromFile('workflow.json');
const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);

if (!validation.valid) {
  console.error('Workflow validation failed:');
  validation.errors.forEach(error => console.error(`  - ${error}`));
  
  if (validation.missingNodes.length > 0) {
    console.log('\nMissing node types:');
    validation.missingNodes.forEach(type => console.log(`  - ${type}`));
  }
} else {
  console.log('✅ Workflow is valid and ready to execute');
}
```

### Example 4: Execute with Error Handling

```javascript
const executor = new WorkflowJSONExecutor({
  nodeRegistry: registry,
  pythonBridge: bridge,
  verbose: true
});

try {
  const result = await executor.executeFromFile('workflow.json');
  
  console.log('✅ Execution successful');
  console.log('Outputs:', result.outputs);
  console.log('Execution time:', result.executionTime);
  
} catch (error) {
  console.error('❌ Execution failed:', error.message);
  
  if (error.nodeId) {
    console.error(`Failed at node: ${error.nodeId}`);
  }
}
```

---

## Workflow Structure

### Normalized Workflow Object

After loading, workflows are normalized to this structure:

```javascript
{
  version: '0.4',
  lastNodeId: 114,
  lastLinkId: 165,
  nodes: [
    {
      id: 55,
      type: 'VAEDecode',
      pos: [x, y],
      size: { 0: width, 1: height },
      order: 30,
      mode: 0,
      inputs: [
        { name: 'samples', type: 'LATENT', link: 59, label: 'samples' }
      ],
      outputs: [
        { name: 'IMAGE', type: 'IMAGE', links: [68], label: 'IMAGE' }
      ],
      properties: {},
      widgetValues: []
    }
  ],
  links: [
    {
      id: 57,
      sourceNodeId: 41,
      sourceSlot: 2,
      targetNodeId: 55,
      targetSlot: 1,
      type: 'VAE'
    }
  ],
  groups: [],
  config: {},
  extra: {}
}
```

### Execution Graph

The execution graph provides a clean representation for execution:

```javascript
{
  nodes: Map {
    55 => {
      id: 55,
      type: 'VAEDecode',
      inputs: {},
      outputs: {},
      widgetValues: [],
      mode: 0
    }
  },
  edges: [
    {
      id: 57,
      from: 41,
      to: 55,
      fromOutput: 'vae',
      toInput: 'vae',
      type: 'VAE'
    }
  ],
  executionOrder: [41, 55, ...]
}
```

---

## Node Compatibility

### Supported Nodes

Nodes that are implemented in the system:
- Math nodes (IntMath, FloatMath, Compare)
- Control flow (If, Switch)
- Schedulers (Karras, Exponential, Normal, etc.)
- Some loaders (LoraLoader, etc.)

### Missing Nodes

Nodes that require Python bridge:
- VAEDecode, VAEEncode
- KSampler
- CLIPTextEncode
- CheckpointLoaderSimple
- ControlNet nodes
- Preprocessor nodes
- And many more...

### Handling Missing Nodes

```javascript
const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);

if (validation.missingNodes.length > 0) {
  console.log('Missing nodes will use Python bridge:');
  validation.missingNodes.forEach(type => {
    console.log(`  - ${type}`);
  });
  
  // Set up Python bridge
  executor.setPythonBridge(myPythonBridge);
}
```

---

## Error Handling

### Common Errors

**File Not Found**
```javascript
try {
  const workflow = WorkflowJSONLoader.loadFromFile('missing.json');
} catch (error) {
  // Error: Workflow file not found: missing.json
}
```

**Invalid JSON**
```javascript
try {
  const workflow = WorkflowJSONLoader.parseWorkflow('{ invalid }');
} catch (error) {
  // Error: Failed to parse workflow JSON: ...
}
```

**Missing Nodes**
```javascript
try {
  const result = await executor.executeFromFile('workflow.json');
} catch (error) {
  // Error: Workflow validation failed: Node type not found: ...
}
```

**Circular Dependencies**
```javascript
try {
  const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
} catch (error) {
  // Error: Circular dependency detected at node ...
}
```

---

## Best Practices

### 1. Always Validate First

```javascript
const validation = executor.validateWorkflow('workflow.json');
if (!validation.valid) {
  console.error('Validation errors:', validation.errors);
  return;
}
```

### 2. Use Progress Tracking

```javascript
await executor.executeWithProgress('workflow.json', (nodeId, progress) => {
  updateProgressBar(progress);
});
```

### 3. Handle Missing Nodes

```javascript
const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);

if (validation.missingNodes.length > 0) {
  // Set up Python bridge for missing nodes
  executor.setPythonBridge(bridge);
}
```

### 4. Extract Information Before Execution

```javascript
const info = executor.getWorkflowInfo('workflow.json');
console.log(`This workflow will execute ${info.statistics.totalNodes} nodes`);
console.log(`Estimated time: ${estimateTime(info.statistics)}`);
```

---

## Testing

Run the test suite:

```bash
node test-workflow-json-loader.js
```

Run the example:

```bash
node example-workflow-json-execution.js
```

---

## Files

### Core Files
- `src/main/workflow/WorkflowJSONLoader.js` - Load and parse workflows
- `src/main/workflow/WorkflowJSONExecutor.js` - Execute workflows
- `src/main/workflow/NodeRegistry.js` - Manage node types
- `src/main/workflow/WorkflowExecutor.js` - Core execution engine

### Test Files
- `test-workflow-json-loader.js` - Test suite
- `example-workflow-json-execution.js` - Usage examples

### Documentation
- `WORKFLOW_JSON_SUPPORT.md` - This file

---

## Future Enhancements

### Planned Features
- [ ] Workflow editing (add/remove nodes)
- [ ] Workflow merging
- [ ] Workflow templates
- [ ] Workflow optimization
- [ ] Visual workflow editor
- [ ] Workflow versioning
- [ ] Workflow sharing/export

### Python Bridge Integration
- [ ] Automatic node discovery from ComfyUI
- [ ] Dynamic node registration
- [ ] Real-time execution
- [ ] Progress streaming
- [ ] Error recovery

---

## Support

For issues or questions:
1. Check the examples in `example-workflow-json-execution.js`
2. Run tests with `test-workflow-json-loader.js`
3. Review the API reference above
4. Check workflow validation errors

---

**Status:** ✅ Fully Functional  
**Version:** 1.0.0  
**Last Updated:** October 23, 2025

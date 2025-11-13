# Workflow JSON Quick Start

## 🚀 Get Started in 3 Steps

### 1. Load a Workflow
```javascript
const WorkflowJSONLoader = require('./src/main/workflow/WorkflowJSONLoader');
const workflow = WorkflowJSONLoader.loadFromFile('my-workflow.json');
console.log(`Loaded ${workflow.nodes.length} nodes`);
```

### 2. Analyze It
```javascript
const stats = WorkflowJSONLoader.getStatistics(workflow);
console.log('Node types:', stats.nodeTypes);

const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
console.log('Execution order:', graph.executionOrder);
```

### 3. Execute It
```javascript
const WorkflowJSONExecutor = require('./src/main/workflow/WorkflowJSONExecutor');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');

const registry = new NodeRegistry();
registry.loadNodesFromDirectory('./src/main/nodes');

const executor = new WorkflowJSONExecutor({ nodeRegistry: registry });
const result = await executor.executeFromFile('my-workflow.json');
```

---

## 📋 Common Tasks

### Extract Prompts
```javascript
const textEncoders = workflow.nodes.filter(n => n.type === 'CLIPTextEncode');
textEncoders.forEach(node => {
  console.log('Prompt:', node.widgetValues[0]);
});
```

### Find KSampler Settings
```javascript
const ksamplers = workflow.nodes.filter(n => n.type === 'KSampler');
ksamplers.forEach(node => {
  console.log('Steps:', node.widgetValues[2]);
  console.log('CFG:', node.widgetValues[3]);
  console.log('Sampler:', node.widgetValues[4]);
});
```

### Validate Workflow
```javascript
const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);
if (!validation.valid) {
  console.log('Missing nodes:', validation.missingNodes);
}
```

### Execute with Progress
```javascript
await executor.executeWithProgress('workflow.json', (nodeId, progress) => {
  console.log(`${progress.toFixed(1)}% complete`);
});
```

---

## 🧪 Test It

```bash
# Run tests
node test-workflow-json-loader.js

# Run examples
node example-workflow-json-execution.js
```

---

## 📚 Learn More

- **Full Documentation:** `WORKFLOW_JSON_SUPPORT.md`
- **Implementation Details:** `WORKFLOW_JSON_IMPLEMENTATION_SUMMARY.md`
- **Examples:** `example-workflow-json-execution.js`

---

## ✅ Status

- **Implementation:** Complete
- **Tests:** Passing (100%)
- **Documentation:** Complete
- **Ready:** Yes! 🚀

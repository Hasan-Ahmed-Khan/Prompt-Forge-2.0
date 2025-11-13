# Quick Start - ComfyUI Execution Model

## 🚀 Get Started

### 1. Basic Execution
```javascript
const WorkflowJSONExecutor = require('./src/main/workflow/WorkflowJSONExecutor');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');

const registry = new NodeRegistry();
registry.loadNodesFromDirectory('./src/main/nodes');

const executor = new WorkflowJSONExecutor({
  nodeRegistry: registry,
  verbose: true
});

const result = await executor.executeFromFile('workflow.json');
console.log('Done!', result.cacheStats);
```

### 2. Queue Workflows
```javascript
// Queue Prompt (normal)
await executor.queuePrompt('workflow.json');

// Queue Front (priority)
await executor.queueFront('urgent.json');

// Check queue
const status = executor.getQueueStatus();
```

### 3. Track Progress
```javascript
executor.executionEngine.on('executing', (data) => {
  console.log(`Progress: ${data.progress.toFixed(1)}%`);
});

await executor.executeFromFile('workflow.json');
```

### 4. Manage Cache
```javascript
// Get stats
const stats = executor.getCacheStats();
console.log(`Hit rate: ${(stats.hitRate * 100).toFixed(1)}%`);

// Clear cache
executor.clearCache();
```

---

## 🧪 Test It

```bash
# Run execution engine tests
node test-execution-engine.js

# Run workflow JSON tests
node test-workflow-json-loader.js
```

---

## 📚 Learn More

- **COMFYUI_EXECUTION_MODEL.md** - Complete guide
- **EXECUTION_ENGINE_SUMMARY.md** - Implementation summary
- **WORKFLOW_JSON_SUPPORT.md** - JSON workflow guide

---

## ✅ Key Features

- ✅ Topological sorting (dependency-based execution)
- ✅ Hash-based caching (smart re-execution)
- ✅ Queue system (multiple workflows)
- ✅ Graph pruning (removes unused nodes)
- ✅ Progress tracking (real-time updates)
- ✅ Cache management (statistics & clearing)

---

**Status:** Production Ready 🚀

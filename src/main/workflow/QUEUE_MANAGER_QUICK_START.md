# QueueManager Quick Start Guide

## 5-Minute Setup

### 1. Import and Initialize

```javascript
const QueueManager = require('./src/main/workflow/QueueManager');

const queueManager = new QueueManager({
  maxConcurrentExecutions: 2,
  persistencePath: './data/queue.json',
});
```

### 2. Connect to WorkflowExecutor

```javascript
const WorkflowExecutor = require('./src/main/workflow/WorkflowExecutor');
const workflowExecutor = new WorkflowExecutor(nodeRegistry);

queueManager.on('ready-for-execution', async (item) => {
  try {
    const results = await workflowExecutor.execute(item.workflow, {
      promptId: item.prompt_id,
      progressCallback: (progress, nodeId) => {
        queueManager.updateProgress(item.prompt_id, progress, nodeId);
      },
    });
    queueManager.completeExecution(item.prompt_id, results);
  } catch (error) {
    queueManager.failExecution(item.prompt_id, error, true);
  }
});
```

### 3. Enqueue Workflows

```javascript
const result = queueManager.enqueue(workflow, {
  priority: 5,
  retryOnFailure: true,
  maxRetries: 3,
});

console.log(`Queued: ${result.prompt_id}`);
```

### 4. Monitor Status

```javascript
// Get current status
const status = queueManager.getStatus();
console.log(`Queue: ${status.queue_pending} pending, ${status.concurrent_count} running`);

// Get statistics
const stats = queueManager.getStatistics();
console.log(`Success rate: ${stats.successRate.toFixed(1)}%`);

// Get health
const health = queueManager.getHealthStatus();
console.log(`Healthy: ${health.healthy}`);
```

## Common Operations

### Cancel Execution
```javascript
queueManager.cancel(promptId);
```

### Pause/Resume Queue
```javascript
queueManager.pause();
queueManager.resume();
```

### Reorder Queue
```javascript
queueManager.reorder(promptId, 0); // Move to front
```

### Change Priority
```javascript
queueManager.changePriority(promptId, 10);
```

### Clear Queue
```javascript
queueManager.clear();
```

## Event Handling

```javascript
// Execution events
queueManager.on('execution-started', (data) => {
  console.log(`Started: ${data.prompt_id}`);
});

queueManager.on('execution-completed', (data) => {
  console.log(`Completed: ${data.prompt_id}`);
});

queueManager.on('execution-failed', (data) => {
  console.error(`Failed: ${data.prompt_id} - ${data.error}`);
});

// Queue events
queueManager.on('queue-updated', (data) => {
  console.log(`Queue updated: ${data.type}`);
});
```

## Best Practices

1. **Always handle `ready-for-execution`** - This is where execution happens
2. **Enable persistence** - Prevents loss on restart
3. **Use priorities** - Prioritize user workflows over batch jobs
4. **Monitor health** - Check regularly for issues
5. **Clean history** - Prevent memory bloat

## Troubleshooting

**Queue not processing?**
- Check if paused: `queueManager.isPaused`
- Verify `ready-for-execution` handler is set up

**Items stuck?**
- Ensure you call `completeExecution()` or `failExecution()`
- Check for errors in execution handler

**High memory?**
- Reduce `maxHistorySize`
- Clear old history: `queueManager.clearHistory({ olderThan: timestamp })`

## Full Documentation

See `QUEUE_MANAGER_README.md` for complete documentation.

## Example

See `QueueManagerExample.js` for a complete working example.

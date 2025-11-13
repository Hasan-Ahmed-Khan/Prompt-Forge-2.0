# QueueManager Documentation

## Overview

The `QueueManager` class provides comprehensive workflow execution queue management for ComfyUI-compatible workflows. It implements priority-based scheduling, concurrent execution support, queue persistence, and extensive queue management operations.

## Features

- **Priority-based Queue Ordering** - Items can be prioritized for execution
- **Concurrent Execution Support** - Multiple workflows can execute simultaneously
- **Queue Persistence** - Queue state is saved to disk and restored on restart
- **Status Tracking** - Real-time tracking of queue, execution, and history status
- **Retry Logic** - Failed executions can be automatically retried
- **Pause/Resume** - Queue processing can be paused and resumed
- **Comprehensive Statistics** - Detailed statistics on queue performance
- **Health Monitoring** - Built-in health status checks and warnings

## Requirements Implemented

- **17.1** - Enqueue/dequeue operations with priority-based ordering
- **17.2** - Queue status tracking with detailed information
- **17.3** - Queue management operations (reorder, cancel, pause/resume, clear)
- **17.4** - Queue persistence to disk
- **17.5** - Queue processing with concurrent execution and retry support

## Installation

```javascript
const QueueManager = require('./src/main/workflow/QueueManager');
```

## Basic Usage

### Creating a Queue Manager

```javascript
const queueManager = new QueueManager({
  maxConcurrentExecutions: 2,      // Max simultaneous executions
  maxQueueSize: 100,                // Max items in queue
  maxHistorySize: 1000,             // Max items in history
  enablePriorityScheduling: true,   // Enable priority-based ordering
  persistencePath: './queue.json',  // Path for persistence
  autoPersist: true,                // Auto-save on changes
});
```

### Enqueuing Workflows

```javascript
// Basic enqueue
const result = queueManager.enqueue(workflow);
console.log(`Queued with ID: ${result.prompt_id}`);

// Enqueue with options
const result = queueManager.enqueue(workflow, {
  priority: 5,                      // Higher priority = executed first
  client_id: 'client-123',          // Client identifier
  metadata: { user: 'john' },       // Custom metadata
  retryOnFailure: true,             // Retry on failure
  maxRetries: 3,                    // Max retry attempts
});
```

### Processing Queue

The queue automatically processes items when they're added. You can also manually trigger processing:

```javascript
await queueManager.processNext();
```

### Listening to Events

```javascript
// Execution started
queueManager.on('execution-started', (data) => {
  console.log(`Started: ${data.prompt_id}`);
});

// Ready for execution (connect to WorkflowExecutor here)
queueManager.on('ready-for-execution', (item) => {
  // Execute the workflow
  workflowExecutor.execute(item.workflow, {
    promptId: item.prompt_id,
    progressCallback: (progress, nodeId) => {
      queueManager.updateProgress(item.prompt_id, progress, nodeId);
    }
  }).then(results => {
    queueManager.completeExecution(item.prompt_id, results);
  }).catch(error => {
    queueManager.failExecution(item.prompt_id, error, true); // true = retry
  });
});

// Execution completed
queueManager.on('execution-completed', (data) => {
  console.log(`Completed: ${data.prompt_id} in ${data.execution_time}ms`);
});

// Execution failed
queueManager.on('execution-failed', (data) => {
  console.error(`Failed: ${data.prompt_id} - ${data.error}`);
});

// Queue updated
queueManager.on('queue-updated', (data) => {
  console.log(`Queue updated: ${data.type}`);
});
```

## Queue Management Operations

### Reordering

```javascript
// Move item to position 0 (front of queue)
queueManager.reorder(promptId, 0);

// Change priority (automatically reorders if priority scheduling enabled)
queueManager.changePriority(promptId, 10);
```

### Cancellation

```javascript
// Cancel specific item
queueManager.cancel(promptId);

// Cancel all queued items
queueManager.cancelAll();

// Interrupt running execution
queueManager.interrupt(promptId);

// Interrupt all running executions
queueManager.interruptAll();
```

### Pause/Resume

```javascript
// Pause queue processing
queueManager.pause();

// Resume queue processing
queueManager.resume();

// Check if paused
if (queueManager.isPaused) {
  console.log('Queue is paused');
}
```

### Clearing

```javascript
// Clear all queued items (not running)
const count = queueManager.clear();
console.log(`Cleared ${count} items`);

// Clear history
queueManager.clearHistory();

// Clear history older than timestamp
queueManager.clearHistory({ olderThan: Date.now() - 86400000 }); // 24 hours

// Clear history by status
queueManager.clearHistory({ status: 'failed' });
```

## Status and Information

### Queue Status

```javascript
const status = queueManager.getStatus();
console.log(status);
// {
//   queue_running: true,
//   queue_pending: 5,
//   is_paused: false,
//   current_executions: [...],
//   queued_items: [...],
//   concurrent_count: 2,
//   max_concurrent: 2,
//   priority_scheduling: true,
//   statistics: {...}
// }
```

### Statistics

```javascript
const stats = queueManager.getStatistics();
console.log(stats);
// {
//   totalQueued: 100,
//   totalCompleted: 85,
//   totalFailed: 10,
//   totalCancelled: 5,
//   successRate: 89.47,
//   averageExecutionTime: 45230,
//   totalExecutionTime: 3844550,
//   currentQueueLength: 5,
//   currentExecutions: 2,
//   historyLength: 95
// }
```

### Health Status

```javascript
const health = queueManager.getHealthStatus();
console.log(health);
// {
//   healthy: true,
//   successRate: 89.47,
//   queueUtilization: 50.0,
//   concurrentUtilization: 100.0,
//   averageWaitTime: 12500,
//   isPaused: false,
//   warnings: []
// }
```

### Execution Information

```javascript
// Get detailed info about specific execution
const info = queueManager.getExecutionInfo(promptId);
console.log(info);
// {
//   prompt_id: '...',
//   workflow: {...},
//   status: 'running',
//   progress: 45,
//   currentNode: 'node-5',
//   estimatedWaitTime: 0,
//   elapsedTime: 12500,
//   waitTime: 15000,
//   ...
// }

// Get queue position
const position = queueManager.getQueuePosition(promptId);

// Get estimated wait time
const waitTime = queueManager.getEstimatedWaitTime(promptId);
console.log(`Estimated wait: ${waitTime}ms`);
```

## History Management

```javascript
// Get history (default: last 50 items)
const history = queueManager.getHistory();

// Get history with limit
const recentHistory = queueManager.getHistory(10);

// Get history with filters
const failedHistory = queueManager.getHistory(50, {
  status: 'failed',
  startDate: Date.now() - 86400000, // Last 24 hours
});

// Get specific history item
const historyItem = queueManager.history.find(h => h.prompt_id === promptId);
```

## Persistence

```javascript
// Manual save
await queueManager.saveQueue();

// Manual load
await queueManager.loadQueue();

// Auto-persistence is enabled by default
// Queue is automatically saved on changes when autoPersist: true
```

## Configuration

### Runtime Configuration Changes

```javascript
// Change max concurrent executions
queueManager.setMaxConcurrentExecutions(4);

// Enable/disable priority scheduling
queueManager.setPriorityScheduling(true);
```

### Reset Queue Manager

```javascript
// Reset to initial state (clears everything)
queueManager.reset();
```

## Integration with WorkflowExecutor

```javascript
const QueueManager = require('./QueueManager');
const WorkflowExecutor = require('./WorkflowExecutor');

const queueManager = new QueueManager({
  maxConcurrentExecutions: 2,
});

const workflowExecutor = new WorkflowExecutor(nodeRegistry, {
  modelRegistry,
  pythonBridge,
});

// Connect queue to executor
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
    // Retry on failure if configured
    const shouldRetry = item.options.retryOnFailure;
    queueManager.failExecution(item.prompt_id, error, shouldRetry);
  }
});

// Handle interrupts
queueManager.on('execution-interrupt', (data) => {
  workflowExecutor.cancel();
});

// Enqueue workflow
const result = queueManager.enqueue(workflow, {
  priority: 5,
  retryOnFailure: true,
  maxRetries: 3,
});
```

## Events Reference

| Event | Data | Description |
|-------|------|-------------|
| `queue-updated` | `{ type, prompt_id, ... }` | Queue state changed |
| `execution-started` | `{ prompt_id, workflow, ... }` | Execution started |
| `ready-for-execution` | `{ prompt_id, workflow, ... }` | Item ready to execute |
| `execution-progress` | `{ prompt_id, progress, ... }` | Progress updated |
| `execution-completed` | `{ prompt_id, results, ... }` | Execution completed |
| `execution-failed` | `{ prompt_id, error, ... }` | Execution failed |
| `execution-cancelled` | `{ prompt_id, ... }` | Execution cancelled |
| `execution-retry` | `{ prompt_id, retry_count, ... }` | Execution retrying |
| `execution-interrupt` | `{ prompt_id }` | Interrupt signal sent |
| `queue-paused` | `{ queue_length, ... }` | Queue paused |
| `queue-resumed` | `{ queue_length, ... }` | Queue resumed |
| `queue-cleared` | `{ type, count }` | Queue cleared |
| `queue-loaded` | `{ queue_length, stats }` | Queue loaded from disk |
| `queue-reset` | `{}` | Queue reset |
| `history-cleared` | `{ cleared_count, ... }` | History cleared |
| `config-updated` | `{ setting, old_value, new_value }` | Configuration changed |

## Best Practices

1. **Always handle the `ready-for-execution` event** - This is where you connect to your WorkflowExecutor
2. **Use priority scheduling** - Prioritize user-initiated workflows over batch jobs
3. **Enable persistence** - Prevents loss of queued items on restart
4. **Monitor health status** - Check health regularly and respond to warnings
5. **Set appropriate limits** - Configure `maxConcurrentExecutions` based on available resources
6. **Use retry logic** - Enable retries for transient failures
7. **Clean up history** - Periodically clear old history to prevent memory issues

## Error Handling

```javascript
try {
  const result = queueManager.enqueue(workflow);
} catch (error) {
  if (error.message.includes('Queue is full')) {
    // Handle full queue
    console.error('Queue is at capacity');
  } else {
    // Handle other errors
    console.error('Failed to enqueue:', error);
  }
}
```

## Performance Considerations

- **Concurrent Executions**: Set based on available GPU/CPU resources
- **Queue Size**: Limit to prevent memory issues with large workflows
- **History Size**: Keep reasonable to avoid memory bloat
- **Persistence**: Auto-persist adds I/O overhead, disable for high-throughput scenarios
- **Priority Scheduling**: Adds minimal overhead, safe to keep enabled

## Troubleshooting

### Queue not processing
- Check if queue is paused: `queueManager.isPaused`
- Check if at max concurrent executions
- Ensure `ready-for-execution` event is handled

### Items stuck in queue
- Check for errors in execution handler
- Verify WorkflowExecutor is calling `completeExecution` or `failExecution`
- Check health status for warnings

### High memory usage
- Reduce `maxHistorySize`
- Clear old history regularly
- Reduce `maxQueueSize`

### Persistence issues
- Verify write permissions for `persistencePath`
- Check disk space
- Validate JSON format if manually editing

## License

Part of PromptForge - ComfyUI Integration

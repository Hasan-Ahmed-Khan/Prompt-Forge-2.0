/**
 * QueueManager Integration Example
 * Demonstrates how to integrate QueueManager with WorkflowExecutor
 */

const QueueManager = require('./QueueManager');
const WorkflowExecutor = require('./WorkflowExecutor');
const NodeRegistry = require('./NodeRegistry');
const path = require('path');

/**
 * Example: Complete queue management setup
 */
async function setupQueueManagement() {
  // Initialize components
  const nodeRegistry = new NodeRegistry();
  
  // Create queue manager
  const queueManager = new QueueManager({
    maxConcurrentExecutions: 2,
    maxQueueSize: 100,
    maxHistorySize: 1000,
    enablePriorityScheduling: true,
    persistencePath: path.join(__dirname, '../../data/queue.json'),
    autoPersist: true,
  });

  // Create workflow executor
  const workflowExecutor = new WorkflowExecutor(nodeRegistry, {
    enableCaching: true,
    enableProfiling: true,
    maxConcurrentExecutions: 2,
  });

  // Connect queue to executor
  queueManager.on('ready-for-execution', async (item) => {
    console.log(`[Queue] Starting execution: ${item.prompt_id}`);
    
    try {
      // Execute workflow
      const results = await workflowExecutor.execute(item.workflow, {
        promptId: item.prompt_id,
        metadata: item.options.metadata,
        progressCallback: (progress, nodeId) => {
          // Update queue progress
          queueManager.updateProgress(item.prompt_id, progress, nodeId);
        },
      });
      
      // Mark as complete
      queueManager.completeExecution(item.prompt_id, results);
      console.log(`[Queue] Completed execution: ${item.prompt_id}`);
      
    } catch (error) {
      console.error(`[Queue] Execution failed: ${item.prompt_id}`, error.message);
      
      // Retry on failure if configured
      const shouldRetry = item.options.retryOnFailure;
      queueManager.failExecution(item.prompt_id, error, shouldRetry);
    }
  });

  // Handle interrupts
  queueManager.on('execution-interrupt', (data) => {
    console.log(`[Queue] Interrupting execution: ${data.prompt_id}`);
    workflowExecutor.cancel();
  });

  // Log queue events
  queueManager.on('queue-updated', (data) => {
    console.log(`[Queue] Updated: ${data.type} - Queue length: ${data.queue_length || 'N/A'}`);
  });

  queueManager.on('execution-started', (data) => {
    console.log(`[Queue] Execution started: ${data.prompt_id} (${data.concurrent_count} concurrent)`);
  });

  queueManager.on('execution-completed', (data) => {
    console.log(`[Queue] Execution completed: ${data.prompt_id} in ${data.execution_time}ms`);
  });

  queueManager.on('execution-failed', (data) => {
    console.error(`[Queue] Execution failed: ${data.prompt_id} - ${data.error}`);
  });

  queueManager.on('execution-retry', (data) => {
    console.log(`[Queue] Retrying execution: ${data.prompt_id} (attempt ${data.retry_count}/${data.max_retries})`);
  });

  queueManager.on('queue-paused', () => {
    console.log('[Queue] Queue processing paused');
  });

  queueManager.on('queue-resumed', () => {
    console.log('[Queue] Queue processing resumed');
  });

  // Load persisted queue
  try {
    await queueManager.loadQueue();
    console.log('[Queue] Loaded persisted queue');
  } catch (error) {
    console.log('[Queue] No persisted queue found, starting fresh');
  }

  return { queueManager, workflowExecutor };
}

/**
 * Example: Enqueue workflows with different priorities
 */
function enqueueWorkflows(queueManager) {
  // High priority user workflow
  const userWorkflow = {
    "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "model.safetensors" } },
    "2": { class_type: "CLIPTextEncode", inputs: { text: "user prompt", clip: ["1", 1] } },
  };
  
  const userResult = queueManager.enqueue(userWorkflow, {
    priority: 10, // High priority
    metadata: { type: 'user', user_id: 'user123' },
    retryOnFailure: true,
    maxRetries: 3,
  });
  
  console.log(`Enqueued user workflow: ${userResult.prompt_id} at position ${userResult.position}`);

  // Normal priority batch workflow
  const batchWorkflow = {
    "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "model.safetensors" } },
    "2": { class_type: "CLIPTextEncode", inputs: { text: "batch prompt", clip: ["1", 1] } },
  };
  
  const batchResult = queueManager.enqueue(batchWorkflow, {
    priority: 5, // Normal priority
    metadata: { type: 'batch', batch_id: 'batch456' },
    retryOnFailure: false,
  });
  
  console.log(`Enqueued batch workflow: ${batchResult.prompt_id} at position ${batchResult.position}`);

  // Low priority background workflow
  const bgWorkflow = {
    "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "model.safetensors" } },
    "2": { class_type: "CLIPTextEncode", inputs: { text: "background prompt", clip: ["1", 1] } },
  };
  
  const bgResult = queueManager.enqueue(bgWorkflow, {
    priority: 1, // Low priority
    metadata: { type: 'background' },
    retryOnFailure: false,
  });
  
  console.log(`Enqueued background workflow: ${bgResult.prompt_id} at position ${bgResult.position}`);
}

/**
 * Example: Monitor queue health
 */
function monitorQueueHealth(queueManager) {
  setInterval(() => {
    const health = queueManager.getHealthStatus();
    const stats = queueManager.getStatistics();
    
    console.log('\n=== Queue Health Report ===');
    console.log(`Status: ${health.healthy ? '✓ Healthy' : '✗ Unhealthy'}`);
    console.log(`Success Rate: ${health.successRate.toFixed(1)}%`);
    console.log(`Queue Utilization: ${health.queueUtilization.toFixed(1)}%`);
    console.log(`Concurrent Utilization: ${health.concurrentUtilization.toFixed(1)}%`);
    console.log(`Average Wait Time: ${(health.averageWaitTime / 1000).toFixed(1)}s`);
    console.log(`Total Processed: ${stats.totalProcessed}`);
    console.log(`Completed: ${stats.totalCompleted}`);
    console.log(`Failed: ${stats.totalFailed}`);
    console.log(`Cancelled: ${stats.totalCancelled}`);
    
    if (health.warnings.length > 0) {
      console.log('\nWarnings:');
      health.warnings.forEach(warning => console.log(`  - ${warning}`));
    }
    
    console.log('========================\n');
  }, 30000); // Every 30 seconds
}

/**
 * Example: Queue management operations
 */
function demonstrateQueueOperations(queueManager) {
  // Get queue status
  const status = queueManager.getStatus();
  console.log('Queue Status:', {
    pending: status.queue_pending,
    running: status.current_executions.length,
    paused: status.is_paused,
  });

  // Get specific execution info
  if (status.queued_items.length > 0) {
    const firstItem = status.queued_items[0];
    const info = queueManager.getExecutionInfo(firstItem.prompt_id);
    console.log('First item info:', {
      id: info.prompt_id,
      priority: info.options.priority,
      estimatedWait: `${(info.estimatedWaitTime / 1000).toFixed(1)}s`,
    });
  }

  // Reorder queue item
  if (status.queued_items.length > 1) {
    const itemToMove = status.queued_items[1];
    queueManager.reorder(itemToMove.prompt_id, 0);
    console.log(`Moved item ${itemToMove.prompt_id} to front of queue`);
  }

  // Change priority
  if (status.queued_items.length > 0) {
    const item = status.queued_items[0];
    queueManager.changePriority(item.prompt_id, 20);
    console.log(`Changed priority of ${item.prompt_id} to 20`);
  }

  // Pause and resume
  queueManager.pause();
  console.log('Queue paused');
  
  setTimeout(() => {
    queueManager.resume();
    console.log('Queue resumed');
  }, 5000);
}

/**
 * Example: Cleanup old history
 */
function cleanupHistory(queueManager) {
  // Clear history older than 7 days
  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  const cleared = queueManager.clearHistory({ olderThan: sevenDaysAgo });
  console.log(`Cleared ${cleared} history items older than 7 days`);

  // Clear failed executions
  const failedCleared = queueManager.clearHistory({ status: 'failed' });
  console.log(`Cleared ${failedCleared} failed execution records`);
}

/**
 * Example: Graceful shutdown
 */
async function gracefulShutdown(queueManager) {
  console.log('Shutting down queue manager...');
  
  // Pause queue
  queueManager.pause();
  
  // Wait for current executions to complete
  while (queueManager.currentExecutions.size > 0) {
    console.log(`Waiting for ${queueManager.currentExecutions.size} executions to complete...`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Save queue state
  await queueManager.saveQueue();
  console.log('Queue state saved');
  
  console.log('Shutdown complete');
}

// Export examples
module.exports = {
  setupQueueManagement,
  enqueueWorkflows,
  monitorQueueHealth,
  demonstrateQueueOperations,
  cleanupHistory,
  gracefulShutdown,
};

// Run example if executed directly
if (require.main === module) {
  (async () => {
    console.log('Starting QueueManager example...\n');
    
    const { queueManager, workflowExecutor } = await setupQueueManagement();
    
    // Enqueue some workflows
    enqueueWorkflows(queueManager);
    
    // Start health monitoring
    monitorQueueHealth(queueManager);
    
    // Demonstrate operations after 2 seconds
    setTimeout(() => {
      demonstrateQueueOperations(queueManager);
    }, 2000);
    
    // Cleanup history after 10 seconds
    setTimeout(() => {
      cleanupHistory(queueManager);
    }, 10000);
    
    // Graceful shutdown after 30 seconds
    setTimeout(async () => {
      await gracefulShutdown(queueManager);
      process.exit(0);
    }, 30000);
    
  })().catch(error => {
    console.error('Example failed:', error);
    process.exit(1);
  });
}

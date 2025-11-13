# Workflow Execution and Debugging System

## Overview

This document describes the comprehensive workflow execution and debugging system implemented for ComfyUI-compatible workflows. The system provides advanced features including step-by-step debugging, performance profiling, real-time progress tracking, and workflow optimization.

## Components

### 1. WorkflowDebugger

Provides debugging capabilities for workflow execution.

**Features:**
- Breakpoint management (add, remove, clear)
- Execution pause/resume
- Step-by-step execution
- Node state tracking
- Variable watching
- Execution stack inspection
- Error tracking with stack traces

**Usage:**
```javascript
const debugger = executor.getDebugger();

// Add breakpoint
debugger.addBreakpoint('node_5');

// Pause execution
debugger.pause();

// Resume execution
debugger.resume();

// Step to next node
debugger.stepNext();

// Watch a variable
debugger.watchVariable('myOutput', 'node_3', 0);

// Get execution state
const state = debugger.getExecutionState();
```

**Events:**
- `execution-paused` - Execution paused at breakpoint
- `execution-resumed` - Execution resumed
- `step-next` - Step to next node
- `node-start` - Node execution started
- `node-complete` - Node execution completed
- `node-error` - Node execution error
- `debugger-reset` - Debugger state reset

### 2. PerformanceProfiler

Tracks performance metrics for workflow execution.

**Features:**
- Execution time tracking per node
- Memory usage monitoring
- CPU usage tracking
- Bottleneck identification
- Memory leak detection
- Optimization suggestions
- Profile export/import

**Usage:**
```javascript
const profiler = executor.getProfiler();

// Get profile summary
const profile = profiler.getProfileSummary(promptId);

// Get optimization suggestions
const suggestions = profiler.getOptimizationSuggestions(promptId);

// Export profile
const exported = profiler.exportProfile(promptId);

// Compare profiles
const comparison = profiler.compareProfiles(promptId1, promptId2);
```

**Profile Data:**
```javascript
{
  promptId: 'abc-123',
  totalDuration: 5234,  // ms
  nodeCount: 15,
  completedNodes: 15,
  memoryDelta: 52428800,  // bytes
  peakMemory: 104857600,
  avgDuration: 348.9,
  maxDuration: 1250,
  minDuration: 12,
  bottlenecks: [
    {
      nodeId: 'node_7',
      nodeType: 'KSampler',
      duration: 1250,
      percentOfTotal: 23.9
    }
  ],
  memoryHogs: [
    {
      nodeId: 'node_3',
      nodeType: 'CheckpointLoader',
      memoryDelta: 41943040
    }
  ]
}
```

### 3. WorkflowValidator

Validates ComfyUI-compatible workflows with comprehensive schema compliance.

**Features:**
- ComfyUI schema validation
- Node type validation
- Connection validation
- Cycle detection (DAG validation)
- Disconnected node detection
- Optimization suggestions
- Validation caching

**Usage:**
```javascript
const validator = new WorkflowValidator(nodeRegistry);

// Validate workflow
const result = validator.validate(workflow);

if (!result.valid) {
  console.error('Validation errors:', result.errors);
}

if (result.warnings.length > 0) {
  console.warn('Warnings:', result.warnings);
}

if (result.optimizations.length > 0) {
  console.log('Optimization suggestions:', result.optimizations);
}
```

**Validation Result:**
```javascript
{
  valid: true,
  errors: [],
  warnings: [
    'Disconnected nodes found: node_12'
  ],
  optimizations: [
    {
      type: 'redundancy',
      severity: 'medium',
      message: 'Found 2 identical nodes: node_3, node_7',
      suggestion: 'Consider consolidating these nodes to reduce computation',
      nodes: ['node_3', 'node_7']
    }
  ],
  nodeCount: 15,
  connectionCount: 18
}
```

### 4. WorkflowExecutor (Enhanced)

Enhanced workflow executor with debugging and profiling integration.

**New Features:**
- Integrated debugging support
- Performance profiling
- Node bypass (mode=2) and mute (mode=4) support
- Execution cancellation
- Concurrent execution limits
- Batch execution
- Memory cleanup

**Usage:**
```javascript
const executor = new WorkflowExecutor(nodeRegistry, {
  enableDebugging: true,
  enableProfiling: true,
  maxConcurrentExecutions: 2
});

// Execute workflow
const results = await executor.execute(workflow, {
  promptId: 'test-123',
  progressCallback: (progress, nodeId) => {
    console.log(`Progress: ${progress}% - Node: ${nodeId}`);
  }
});

// Cancel execution
executor.cancel();

// Batch execute
const results = await executor.batchExecute([
  { workflow: workflow1, options: {} },
  { workflow: workflow2, options: {} }
]);

// Memory cleanup
const cleanup = await executor.performMemoryCleanup();
```

**Node Modes:**
- `mode: 0` - Normal execution (default)
- `mode: 2` - Bypass (skip execution, pass through inputs)
- `mode: 4` - Mute (skip execution completely)

**Events:**
- `execution-started` - Workflow execution started
- `execution-progress` - Progress update
- `node-start` - Node execution started
- `node-complete` - Node execution completed
- `node-cached` - Node result from cache
- `node-skipped` - Node skipped (bypass/mute)
- `node-error` - Node execution error
- `execution-completed` - Workflow execution completed
- `execution-failed` - Workflow execution failed
- `execution-cancelled` - Workflow execution cancelled
- `profiling-complete` - Profiling data available

### 5. WorkflowWebSocket

WebSocket handler for real-time workflow execution updates.

**Features:**
- ComfyUI-compatible WebSocket events
- Client subscription management
- Real-time progress updates
- Node execution events
- Error notifications
- Profiling data streaming

**Events Sent to Clients:**
- `execution_start` - Execution started
- `execution_progress` - Progress update
- `executing` - Node started
- `executed` - Node completed
- `execution_cached` - Node cached
- `execution_error` - Error occurred
- `execution_success` - Execution completed
- `execution_interrupted` - Execution cancelled
- `profiling_data` - Profiling data
- `debugger_state` - Debugger state update
- `status` - Queue status update

**Client Messages:**
- `subscribe` - Subscribe to prompt updates
- `unsubscribe` - Unsubscribe from prompt updates
- `ping` - Ping server (responds with `pong`)

### 6. WorkflowService

Integrated service providing unified interface for all workflow operations.

**Features:**
- Workflow submission and validation
- Queue management
- Execution history
- Debugging controls
- Profiling access
- Statistics and analytics
- Memory management

**Usage:**
```javascript
const service = new WorkflowService(nodeRegistry, {
  modelRegistry,
  hardwareUtils,
  pythonBridge,
  enableDebugging: true,
  enableProfiling: true
});

// Initialize WebSocket
service.initializeWebSocket(httpServer);

// Submit workflow
const queueItem = await service.submitWorkflow(workflow, {
  priority: 1,
  client_id: 'client-123'
});

// Get queue status
const status = service.getQueueStatus();

// Get execution history
const history = service.getHistory({ limit: 50 });

// Debugging controls
service.addBreakpoint('node_5');
service.pauseExecution();
service.resumeExecution();
service.stepNext();

// Get statistics
const stats = service.getStatistics();

// Get profile
const profile = service.getProfile(promptId);

// Get optimization suggestions
const suggestions = service.getOptimizationSuggestions(promptId);

// Memory cleanup
const cleanup = await service.performMemoryCleanup();

// Shutdown
await service.shutdown();
```

## Workflow Execution Flow

```
1. Submit Workflow
   ↓
2. Validate Workflow (WorkflowValidator)
   ↓
3. Add to Queue (WorkflowQueue)
   ↓
4. Start Profiling (PerformanceProfiler)
   ↓
5. Build Dependency Graph
   ↓
6. Topological Sort
   ↓
7. For Each Node:
   - Check breakpoints (WorkflowDebugger)
   - Check node mode (bypass/mute)
   - Check cache
   - Start profiling node
   - Execute node
   - Record results
   - Update progress (WebSocket)
   ↓
8. Complete Execution
   ↓
9. Stop Profiling
   ↓
10. Save to History (ExecutionHistory)
    ↓
11. Send completion event (WebSocket)
```

## Performance Optimization

### Caching
- Node results are cached based on inputs
- Partial re-execution only runs changed nodes
- Cache can be cleared manually or automatically

### Memory Management
- Automatic cleanup of old cache entries
- Memory usage monitoring
- Garbage collection triggers
- Profile data cleanup

### Concurrent Execution
- Configurable concurrent execution limits
- Queue-based execution management
- Priority-based scheduling

## Debugging Workflow

### Setting Breakpoints
```javascript
// Add breakpoint before execution
service.addBreakpoint('node_5');

// Execute workflow
await service.submitWorkflow(workflow);

// Execution will pause at node_5
// Resume when ready
service.resumeExecution();
```

### Step-by-Step Execution
```javascript
// Enable step mode
service.getDebugger().stepMode = true;

// Execute workflow
await service.submitWorkflow(workflow);

// Step through each node
service.stepNext(); // Execute node_1
service.stepNext(); // Execute node_2
// ...
```

### Inspecting State
```javascript
const debugger = service.getDebugger();

// Get current execution state
const state = debugger.getExecutionState();

// Get specific node state
const nodeState = debugger.getNodeState('node_5');

// Watch variables
debugger.watchVariable('latent', 'node_4', 0);
const watched = debugger.getWatchedVariables(results);
```

## Profiling and Optimization

### Analyzing Performance
```javascript
// Get profile after execution
const profile = service.getProfile(promptId);

console.log(`Total duration: ${profile.totalDuration}ms`);
console.log(`Average node duration: ${profile.avgDuration}ms`);
console.log(`Peak memory: ${profile.peakMemory / 1024 / 1024}MB`);

// Check for bottlenecks
if (profile.bottlenecks.length > 0) {
  console.log('Bottlenecks found:');
  profile.bottlenecks.forEach(b => {
    console.log(`  ${b.nodeId}: ${b.duration}ms (${b.percentOfTotal}%)`);
  });
}
```

### Getting Optimization Suggestions
```javascript
const suggestions = service.getOptimizationSuggestions(promptId);

suggestions.forEach(s => {
  console.log(`[${s.severity}] ${s.type}: ${s.message}`);
  console.log(`  Suggestion: ${s.suggestion}`);
});
```

### Exporting Profiles
```javascript
// Export for analysis
const exported = service.exportProfile(promptId);

// Save to file
fs.writeFileSync('profile.json', JSON.stringify(exported, null, 2));
```

## WebSocket Integration

### Client Connection
```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  // Subscribe to specific prompt
  ws.send(JSON.stringify({
    type: 'subscribe',
    promptId: 'abc-123'
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'execution_progress':
      console.log(`Progress: ${message.data.progress}%`);
      break;
    case 'executing':
      console.log(`Executing node: ${message.data.node}`);
      break;
    case 'executed':
      console.log(`Completed node: ${message.data.node}`);
      break;
    case 'execution_error':
      console.error(`Error: ${message.data.exception_message}`);
      break;
  }
};
```

## Testing

Run tests:
```bash
npm test workflowDebugger.test.js
```

Tests cover:
- Breakpoint management
- Pause/resume functionality
- Node state tracking
- Node mode validation (bypass/mute)
- Performance profiling
- Memory tracking

## Requirements Covered

This implementation addresses the following requirements from task 6.3:

✅ Create comprehensive workflow validation system with ComfyUI schema compliance
✅ Build step-by-step execution visualization with real-time node highlighting
✅ Add breakpoint and debugging capabilities with execution pause/resume
✅ Implement WebSocket-based progress tracking with node execution events
✅ Create error highlighting and debugging information display with stack traces
✅ Add execution history with detailed logs and performance metrics
✅ Build performance profiling and execution time tracking per node
✅ Implement node bypass (mode=2) and mute (mode=4) functionality
✅ Add execution queue with priority management and concurrent execution limits
✅ Create batch execution capabilities with queue management
✅ Build workflow optimization suggestions and performance analysis
✅ Add memory usage monitoring and automatic cleanup

## Future Enhancements

- Visual debugger UI component
- Breakpoint conditions
- Time-travel debugging
- Performance comparison tools
- Automated optimization
- Distributed execution support

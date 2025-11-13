# Python Bridge Documentation

## Overview

The Python Bridge provides a robust IPC (Inter-Process Communication) layer between the Node.js Electron main process and Python runtime for executing ML workloads. It handles process lifecycle management, message protocol, error handling, and automatic crash recovery.

## Features

### Process Lifecycle Management
- **Initialization**: Spawns Python process with proper environment setup
- **Graceful Shutdown**: Cleanly terminates Python process with timeout fallback
- **Manual Restart**: Allows manual restart of Python process
- **Automatic Crash Recovery**: Automatically restarts Python process after crashes (configurable attempts)

### Message Protocol
- **Request/Response Pattern**: Structured message protocol with unique request IDs
- **Timeout Handling**: Configurable timeouts for initialization and requests
- **Message Buffering**: Handles partial messages and ensures complete JSON parsing
- **Event Emission**: Emits events for progress, logs, errors, and node execution

### Error Handling
- **Graceful Degradation**: Continues operation when possible, fails gracefully when not
- **Detailed Error Messages**: Provides context and stack traces for debugging
- **Pending Request Management**: Properly rejects pending requests on crash
- **Statistics Tracking**: Tracks success/failure rates and performance metrics

### Serialization
- **JSON Protocol**: Uses JSON for message serialization (extensible to MessagePack)
- **Efficient Buffering**: Minimizes memory overhead with streaming message parsing
- **Type Safety**: Validates message structure before processing

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Node.js Main Process                      │
│                                                               │
│  ┌────────────────────────────────────────────────────┐     │
│  │              PythonBridge Class                     │     │
│  │                                                      │     │
│  │  - Process Management                               │     │
│  │  - Message Protocol                                 │     │
│  │  - Error Handling                                   │     │
│  │  - Event Emission                                   │     │
│  │  - Statistics Tracking                              │     │
│  └──────────────────┬───────────────────────────────────┘     │
│                     │                                         │
│                     │ stdin/stdout/stderr                     │
│                     │                                         │
└─────────────────────┼─────────────────────────────────────────┘
                      │
┌─────────────────────┼─────────────────────────────────────────┐
│                     │         Python Process                  │
│                     │                                         │
│  ┌──────────────────┴─────────────────────────────────┐     │
│  │              PythonRuntime Class                    │     │
│  │                                                      │     │
│  │  - Command Handling                                 │     │
│  │  - Node Execution                                   │     │
│  │  - Model Management                                 │     │
│  │  - Progress Reporting                               │     │
│  └────────────────────────────────────────────────────┘     │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

## Usage

### Basic Usage

```javascript
const PythonBridge = require('./pythonBridge');

// Create bridge instance
const bridge = new PythonBridge({
  pythonPath: 'python',
  initTimeout: 30000,
  requestTimeout: 300000,
  maxRestartAttempts: 3,
  restartDelay: 1000
});

// Initialize
await bridge.initialize();

// Send command
const result = await bridge.sendCommand('get_system_info');

// Cleanup
await bridge.cleanup();
```

### Event Handling

```javascript
// Initialization events
bridge.on('initialized', () => {
  console.log('Python bridge ready');
});

// Progress tracking
bridge.on('progress', (data) => {
  console.log(`Progress: ${data.progress * 100}%`);
});

// Node execution events
bridge.on('node-start', (data) => {
  console.log(`Node started: ${data.nodeClass}`);
});

bridge.on('node-complete', (data) => {
  console.log(`Node completed: ${data.nodeClass}`);
});

// Error events
bridge.on('error', (error) => {
  console.error('Bridge error:', error);
});

bridge.on('crash', (data) => {
  console.error(`Process crashed (attempt ${data.attempts})`);
});

// Restart events
bridge.on('restarting', (data) => {
  console.log(`Restarting (attempt ${data.attempt})`);
});

bridge.on('restarted', () => {
  console.log('Process restarted successfully');
});

bridge.on('restart-failed', (error) => {
  console.error('Failed to restart:', error);
});
```

### Node Execution

```javascript
// Execute a ComfyUI node
const result = await bridge.executeNode('KSampler', {
  model: modelData,
  seed: 12345,
  steps: 30,
  cfg: 7.5,
  sampler_name: 'euler',
  scheduler: 'normal',
  positive: conditioning,
  negative: negativeConditioning,
  latent_image: latentImage,
  denoise: 1.0
});

console.log('Sampler output:', result.outputs);
```

### Health Monitoring

```javascript
// Check if bridge is healthy
if (bridge.isHealthy()) {
  console.log('Bridge is operational');
}

// Get statistics
const stats = bridge.getStats();
console.log('Requests sent:', stats.requestsSent);
console.log('Requests completed:', stats.requestsCompleted);
console.log('Requests failed:', stats.requestsFailed);
console.log('Crashes:', stats.crashes);
console.log('Restarts:', stats.restarts);
console.log('Uptime:', stats.totalUptime);

// Get pending requests
const pending = bridge.getPendingRequests();
console.log('Pending requests:', pending.length);
```

### Manual Restart

```javascript
// Restart the Python process
await bridge.restart();

// Bridge is ready to use again
const result = await bridge.sendCommand('get_system_info');
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `pythonPath` | string | `'python'` | Path to Python executable |
| `scriptPath` | string | `'../python/runtime.py'` | Path to Python runtime script |
| `initTimeout` | number | `30000` | Initialization timeout (ms) |
| `requestTimeout` | number | `300000` | Request timeout (ms) |
| `maxRestartAttempts` | number | `3` | Maximum automatic restart attempts |
| `restartDelay` | number | `1000` | Delay between restart attempts (ms) |

## Message Protocol

### Request Format

```json
{
  "requestId": 1,
  "command": "execute_node",
  "params": {
    "nodeClass": "KSampler",
    "inputs": {
      "seed": 12345,
      "steps": 30
    },
    "options": {}
  }
}
```

### Response Format

```json
{
  "type": "response",
  "requestId": 1,
  "result": {
    "status": "completed",
    "outputs": {},
    "executionTime": 1.234
  },
  "error": null
}
```

### Event Messages

#### Progress Event
```json
{
  "type": "progress",
  "progress": 0.5,
  "message": "Step 15/30",
  "nodeId": "node-123"
}
```

#### Node Start Event
```json
{
  "type": "node_start",
  "nodeClass": "KSampler",
  "timestamp": 1234567890.123
}
```

#### Node Complete Event
```json
{
  "type": "node_complete",
  "nodeClass": "KSampler",
  "timestamp": 1234567890.456
}
```

#### Log Event
```json
{
  "type": "log",
  "message": "Loading model..."
}
```

#### Error Event
```json
{
  "type": "error",
  "error": "Model not found",
  "stack": "..."
}
```

## Available Commands

### System Commands

#### `get_system_info`
Get system hardware information.

**Parameters:** None

**Returns:**
```json
{
  "platform": "Windows",
  "python_version": "3.11.0",
  "architecture": "AMD64",
  "cuda_available": true,
  "cuda_version": "12.1",
  "gpu_count": 1,
  "gpu_name": "NVIDIA GeForce RTX 4090"
}
```

#### `get_vram_usage`
Get VRAM usage information.

**Parameters:** None

**Returns:**
```json
{
  "available": true,
  "total": 25769803776,
  "used": 1073741824,
  "free": 24696061952,
  "cached": 2147483648,
  "unit": "bytes"
}
```

### Node Execution Commands

#### `execute_node`
Execute a single ComfyUI node.

**Parameters:**
- `nodeClass` (string): Node class name
- `inputs` (object): Node input values
- `options` (object): Execution options

**Returns:**
```json
{
  "status": "completed",
  "outputs": {},
  "executionTime": 1.234
}
```

#### `execute_workflow`
Execute a complete ComfyUI workflow.

**Parameters:**
- `workflow` (object): Workflow definition
- `options` (object): Execution options

**Returns:**
```json
{
  "status": "completed",
  "results": [],
  "executionTime": 45.678
}
```

### Model Management Commands

#### `scan_models`
Scan for available models.

**Parameters:** None

**Returns:** Array of model information

#### `load_model`
Load a specific model.

**Parameters:**
- `modelPath` (string): Path to model file
- `backend` (string): Backend to use ('auto', 'cuda', 'cpu')

**Returns:**
```json
{
  "status": "loaded",
  "modelId": "model-123",
  "modelPath": "/path/to/model.safetensors",
  "backend": "cuda"
}
```

#### `unload_model`
Unload a model.

**Parameters:**
- `modelId` (string): Model ID to unload

**Returns:**
```json
{
  "status": "unloaded",
  "modelId": "model-123"
}
```

## Error Handling

### Error Types

1. **Initialization Errors**
   - Python process failed to start
   - Initialization timeout
   - Invalid Python path

2. **Communication Errors**
   - Failed to write to stdin
   - Failed to parse message
   - Request timeout

3. **Execution Errors**
   - Node execution failed
   - Model loading failed
   - Out of memory

4. **Process Errors**
   - Python process crashed
   - Process killed unexpectedly
   - Restart failed

### Error Recovery

The bridge implements automatic error recovery:

1. **Crash Detection**: Monitors process close events
2. **Pending Request Rejection**: Rejects all pending requests with error
3. **Automatic Restart**: Attempts to restart process (up to `maxRestartAttempts`)
4. **Exponential Backoff**: Waits `restartDelay` between attempts
5. **Event Emission**: Emits events for monitoring and logging

## Performance Considerations

### Optimization Tips

1. **Reuse Bridge Instance**: Create one bridge instance and reuse it
2. **Batch Requests**: Send multiple requests concurrently when possible
3. **Monitor Statistics**: Track success/failure rates to identify issues
4. **Adjust Timeouts**: Tune timeouts based on your workload
5. **Handle Events**: Process events asynchronously to avoid blocking

### Memory Management

- Bridge automatically cleans up on shutdown
- Pending requests are properly rejected on crash
- Message buffer is cleared on cleanup
- Event listeners are removed on cleanup

## Testing

Run the test suite:

```bash
npm test src/test/pythonBridge.test.js
```

Run the example:

```bash
node src/main/python/PythonBridgeExample.js
```

## Troubleshooting

### Python Process Won't Start

1. Check Python is installed and in PATH
2. Verify `pythonPath` configuration
3. Check `scriptPath` points to valid runtime.py
4. Increase `initTimeout` if needed

### Requests Timing Out

1. Increase `requestTimeout` for long-running operations
2. Check Python process is responding (check stderr)
3. Monitor VRAM usage (may be out of memory)
4. Check for Python errors in logs

### Frequent Crashes

1. Check Python error logs (stderr)
2. Monitor VRAM usage
3. Reduce batch sizes or model sizes
4. Increase `maxRestartAttempts` if needed
5. Check for memory leaks in Python code

### Messages Not Parsing

1. Check Python is outputting valid JSON
2. Ensure Python output is line-buffered
3. Check for print statements in Python code
4. Monitor `parse-error` events

## Future Enhancements

- [ ] MessagePack serialization for better performance
- [ ] Shared memory for large data transfers
- [ ] Multiple Python worker processes
- [ ] Process pooling for parallel execution
- [ ] Compression for image data
- [ ] Streaming for large results
- [ ] Health check ping/pong
- [ ] Graceful degradation modes

## Requirements Satisfied

This implementation satisfies the following requirements from the spec:

- **Requirement 2.1**: Communication with Python backend for model loading
- **Requirement 2.2**: Invokes Python diffusion pipeline with correct parameters
- **Requirement 2.3**: Receives real-time progress updates via IPC
- **Requirement 2.4**: Uses efficient serialization methods
- **Requirement 2.5**: Provides fallback mechanisms and error reporting
- **Requirement 2.6**: Manages Python worker processes efficiently

## License

Part of PromptForge project.

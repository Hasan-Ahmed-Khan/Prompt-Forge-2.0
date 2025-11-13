# Caching System Documentation

## Overview

The caching system for the ComfyUI workflow execution engine provides intelligent caching of node execution results to avoid redundant computations. It implements three cache types with increasing sophistication:

1. **BasicCache** - Simple key-value cache with statistics
2. **LRUCache** - Least Recently Used eviction policy with memory management
3. **DependencyAwareCache** - Dependency tracking with cascade invalidation

## Architecture

### BasicCache

The foundation cache implementation providing:
- Simple set/get/has/clear operations
- Cache key generation from node inputs
- Comprehensive statistics tracking
- Size estimation for cached values

**Key Features:**
- Configurable maximum size
- Hit/miss tracking
- Eviction counting
- Uptime and request rate metrics

**Usage:**
```javascript
const { BasicCache } = require('./src/main/execution/ExecutionCache');

const cache = new BasicCache(1000); // Max 1000 entries

// Store a result
cache.set('key', { data: 'value' });

// Retrieve a result
const result = cache.get('key'); // Returns value or null

// Check existence
if (cache.has('key')) {
  // Key exists
}

// Generate cache key from node inputs
const key = cache.generateKey('node1', { param1: 'value1', param2: 123 });

// Get statistics
const stats = cache.getStats();
console.log(`Hit rate: ${(stats.hitRate * 100).toFixed(2)}%`);
```

### LRUCache

Extends BasicCache with Least Recently Used eviction policy:
- Automatic eviction of least recently used entries
- Memory-based size limits (optional)
- Access order tracking
- Touch method to update access time

**Key Features:**
- LRU eviction when cache is full
- Optional memory limit in bytes
- Access order maintenance
- Memory usage tracking

**Usage:**
```javascript
const { LRUCache } = require('./src/main/execution/ExecutionCache');

// Create cache with 100 entry limit and 10MB memory limit
const cache = new LRUCache(100, 10 * 1024 * 1024);

// Use like BasicCache
cache.set('key', value);
const result = cache.get('key');

// Touch a key to mark it as recently used
cache.touch('key');

// Get LRU/MRU entries
const lruEntries = cache.getLRUEntries(5); // 5 least recently used
const mruEntries = cache.getMRUEntries(5); // 5 most recently used

// Check memory usage
const stats = cache.getStats();
console.log(`Memory: ${stats.currentMemoryBytes} / ${stats.maxMemoryBytes} bytes`);
console.log(`Usage: ${stats.memoryUsagePercent.toFixed(2)}%`);
```

### DependencyAwareCache

Extends LRUCache with dependency tracking and cascade invalidation:
- Tracks dependencies between nodes
- Cascade invalidation when dependencies change
- Partial workflow re-execution support
- Dependency graph validation

**Key Features:**
- Dependency tracking between nodes
- Automatic cascade invalidation
- Affected nodes calculation
- Dependency graph visualization
- Cycle detection

**Usage:**
```javascript
const { DependencyAwareCache } = require('./src/main/execution/ExecutionCache');

const cache = new DependencyAwareCache(1000);

// Store with dependencies
const key1 = cache.generateKey('node1', inputs1);
cache.set(key1, result1, []); // No dependencies

const key2 = cache.generateKey('node2', inputs2);
cache.set(key2, result2, ['node1']); // Depends on node1

const key3 = cache.generateKey('node3', inputs3);
cache.set(key3, result3, ['node2']); // Depends on node2

// Query dependencies
const dependents = cache.getDependents('node1'); // ['node2']
const affected = cache.getAffectedNodes('node1'); // ['node2', 'node3']

// Invalidate node and all dependents
cache.invalidate('node1'); // Removes node1, node2, node3 from cache

// Check if node has cached result
if (cache.hasNodeCache('node1')) {
  const result = cache.getNodeCache('node1');
}

// Get dependency graph
const graph = cache.getDependencyGraph();

// Validate for cycles
const validation = cache.validateDependencyGraph();
if (!validation.valid) {
  console.log('Cycles detected:', validation.cycles);
}
```

## Integration with WorkflowExecutor

The caching system is integrated into the WorkflowExecutor:

```javascript
const { WorkflowExecutor } = require('./src/main/execution/WorkflowExecutor');
const { DependencyAwareCache } = require('./src/main/execution/ExecutionCache');
const { WorkflowGraph } = require('./src/main/execution/WorkflowGraph');

// Create cache
const cache = new DependencyAwareCache(1000);

// Create executor with cache
const graph = new WorkflowGraph(workflowJson);
const executor = new WorkflowExecutor({ graph, cache });

// Execute workflow (uses cache automatically)
await executor.execute();

// Get cache statistics
const stats = executor.getCacheStats();
console.log(`Cache hit rate: ${(stats.hitRate * 100).toFixed(2)}%`);

// Clear cache manually
executor.clearCache();

// Invalidate specific nodes
executor.invalidateCache(['node1', 'node2']);
```

## Cache Events

The WorkflowExecutor emits cache-related events:

```javascript
executor.on('cacheHit', ({ nodeId, className, cacheKey }) => {
  console.log(`Cache hit for ${nodeId} (${className})`);
});

executor.on('cacheMiss', ({ nodeId, className, cacheKey }) => {
  console.log(`Cache miss for ${nodeId} (${className})`);
});

executor.on('cacheCleared', ({ timestamp }) => {
  console.log('Cache cleared at', new Date(timestamp));
});

executor.on('cacheInvalidated', ({ nodeIds, timestamp }) => {
  console.log('Invalidated nodes:', nodeIds);
});
```

## Cache Key Generation

Cache keys are generated deterministically from:
- Node ID
- Node inputs (serialized)

The key format is: `nodeId:hash`

This allows:
- Unique identification of node executions
- Dependency tracking by node ID
- Efficient lookups

## Statistics

All cache types provide comprehensive statistics:

```javascript
const stats = cache.getStats();

// Common statistics
console.log('Size:', stats.size);
console.log('Max size:', stats.maxSize);
console.log('Hits:', stats.hits);
console.log('Misses:', stats.misses);
console.log('Hit rate:', stats.hitRate);
console.log('Evictions:', stats.evictions);

// LRUCache additional stats
console.log('Memory usage:', stats.currentMemoryBytes);
console.log('Memory limit:', stats.maxMemoryBytes);
console.log('Memory %:', stats.memoryUsagePercent);

// DependencyAwareCache additional stats
console.log('Invalidations:', stats.invalidations);
console.log('Dependency mappings:', stats.dependencyMappings);
console.log('Total dependencies:', stats.totalDependencies);
console.log('Nodes with cache:', stats.nodesWithCache);
```

## Performance Considerations

### Memory Management

- Use LRUCache with memory limits for large workflows
- Monitor memory usage via statistics
- Clear cache periodically if needed

### Dependency Tracking

- DependencyAwareCache has overhead for tracking
- Use BasicCache or LRUCache if dependencies not needed
- Validate dependency graph to detect cycles

### Cache Size

- Larger cache = better hit rate but more memory
- Tune based on workflow complexity
- Monitor eviction rate

## Best Practices

1. **Choose the right cache type:**
   - BasicCache: Simple workflows, no dependencies
   - LRUCache: Memory-constrained environments
   - DependencyAwareCache: Complex workflows with node dependencies

2. **Monitor statistics:**
   - Track hit rate to measure effectiveness
   - Watch memory usage to prevent OOM
   - Monitor eviction rate to tune size

3. **Clear cache when needed:**
   - After model changes
   - When workflow structure changes
   - Periodically for long-running processes

4. **Use invalidation wisely:**
   - Invalidate only changed nodes
   - Let cascade invalidation handle dependents
   - Avoid full cache clears when possible

## Testing

Run the test suite:

```bash
node test-cache-system.js
```

This tests:
- BasicCache operations
- LRU eviction
- Memory limits
- Dependency tracking
- Cascade invalidation
- Integration with WorkflowExecutor

## Requirements Fulfilled

- **19.1**: Cache node execution results to avoid redundant computation
- **19.2**: Implement dependency tracking between nodes
- **19.3**: Add cache invalidation for dependent nodes
- **19.4**: Implement LRU eviction policy with size limits
- **19.5**: Check cache before execution, store after, with manual clearing
- **19.6**: Add cache statistics tracking

## Future Enhancements

Potential improvements:
- Persistent cache (save to disk)
- Distributed cache (multi-process)
- Time-based expiration
- Cache warming strategies
- Compression for large values
- Cache preloading from history

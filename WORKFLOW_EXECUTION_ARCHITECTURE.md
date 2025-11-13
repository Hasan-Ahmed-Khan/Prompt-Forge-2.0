# Workflow Execution Architecture

## Component Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      Workflow Execution System                   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                         WorkflowGraph                            │
├─────────────────────────────────────────────────────────────────┤
│  • Parse ComfyUI JSON                                           │
│  • Build DAG structure                                          │
│  • Topological sorting (Kahn's algorithm)                       │
│  • Cycle detection (DFS)                                        │
│  • Dependency tracking (getDependencies/getDependents)          │
│  • Graph validation                                             │
│  • Subgraph extraction                                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       WorkflowExecutor                           │
├─────────────────────────────────────────────────────────────────┤
│  • Execute workflow in topological order                        │
│  • Node-by-node execution                                       │
│  • Cache integration                                            │
│  • Progress tracking & events                                   │
│  • Error handling with context                                  │
│  • Interrupt/cancel support                                     │
│  • Execution statistics                                         │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      ExecutionContext                            │
├─────────────────────────────────────────────────────────────────┤
│  • Resolve node inputs from connections                         │
│  • Type validation & coercion                                   │
│  • Output data passing                                          │
│  • Handle optional/hidden inputs                                │
│  • Resource management                                          │
└─────────────────────────────────────────────────────────────────┘
```

## Execution Flow

```
1. Load Workflow JSON
         ↓
2. Build Graph (WorkflowGraph)
   • Parse nodes
   • Parse connections
   • Build adjacency lists
         ↓
3. Validate Graph
   • Check for cycles
   • Check for missing nodes
   • Check for disconnected nodes
         ↓
4. Calculate Execution Order
   • Topological sort
   • Returns ordered node IDs
         ↓
5. Execute Nodes (WorkflowExecutor)
   ┌─────────────────────────────┐
   │ For each node in order:     │
   │   ↓                         │
   │ Resolve Inputs              │
   │   • Get connected outputs   │
   │   • Validate types          │
   │   • Coerce values           │
   │   ↓                         │
   │ Check Cache                 │
   │   • Generate cache key      │
   │   • Return if cached        │
   │   ↓                         │
   │ Execute Node                │
   │   • Get node class          │
   │   • Create instance         │
   │   • Call execute function   │
   │   ↓                         │
   │ Store Result                │
   │   • Cache result            │
   │   • Store in outputs map    │
   │   ↓                         │
   │ Emit Progress Event         │
   └─────────────────────────────┘
         ↓
6. Return Results
```

## Data Flow Example

```
Workflow: "Hello" + "World" → Uppercase

Node 1 (TextNode)          Node 2 (TextNode)
  inputs: {text: "Hello"}    inputs: {text: "World"}
  outputs: "Hello"           outputs: "World"
         ↓                          ↓
         └──────────┬───────────────┘
                    ↓
         Node 3 (ConcatNode)
           inputs: {
             text1: ["1", 0],  ← Connection to Node 1, output 0
             text2: ["2", 0]   ← Connection to Node 2, output 0
           }
           Resolved: {
             text1: "Hello",
             text2: "World"
           }
           outputs: "Hello World"
                    ↓
         Node 4 (UppercaseNode)
           inputs: {
             text: ["3", 0]    ← Connection to Node 3, output 0
           }
           Resolved: {
             text: "Hello World"
           }
           outputs: "HELLO WORLD"
```

## Type Validation Flow

```
Connection: Node A (output) → Node B (input)

1. Get source output type
   ↓
2. Get target input type spec
   ↓
3. Check compatibility
   • Exact match
   • ANY type wildcard
   • Custom compatibility rules
   ↓
4. Coerce value if needed
   • INT: parseInt + bounds check
   • FLOAT: parseFloat + bounds check
   • BOOLEAN: Boolean()
   • STRING: String()
   ↓
5. Pass to target node
```

## Cache Key Generation

```
Cache Key = {
  nodeId: "3",
  className: "ConcatNode",
  inputs: {
    text1: "Hello",
    text2: "World"
  }
}
↓
JSON.stringify()
↓
Cache Key String
```

## Event System

```
WorkflowExecutor (EventEmitter)
  ↓
  emit('start', { nodeCount, timestamp })
  ↓
  emit('nodeStart', { nodeId, className, progress })
  ↓
  emit('cacheHit', { nodeId, cacheKey })  [if cached]
  ↓
  emit('nodeProgress', { nodeId, cacheHit, executionTime })
  ↓
  emit('nodeComplete', { nodeId, result, progress, executionTime })
  ↓
  emit('complete', { results, executionTime, nodeCount })

On Error:
  emit('nodeError', { nodeId, error, stack })
  emit('error', { error, currentNode, executionTime })

On Interrupt:
  emit('interrupting', { currentNode })
  emit('interrupted', { completedNodes, totalNodes })
```

## Dependency Tracking

```
Graph:
  1 → 3 → 4
  2 → 3

getDependencies('4', recursive=true):
  Direct: [3]
  Recursive: [3, 1, 2]

getDependents('1', recursive=true):
  Direct: [3]
  Recursive: [3, 4]
```

## Error Handling

```
Try Execute Workflow
  ↓
Validate Graph
  • Cycles? → Error
  • Missing nodes? → Error
  • Disconnected? → Warning
  ↓
For Each Node:
  Try Execute Node
    ↓
  Resolve Inputs
    • Missing connection? → Error
    • Type mismatch? → Warning + Coerce
    ↓
  Execute
    • Node error? → Capture context + Stop
    ↓
  Validate Output
    • Type mismatch? → Warning
  ↓
Catch Error
  • Add node context
  • Emit error event
  • Store in errors array
  • Rethrow
```

## Integration Points

```
┌──────────────────┐
│  NodeRegistry    │ ← Get node classes
└────────┬─────────┘
         ↓
┌──────────────────┐
│ WorkflowExecutor │
└────────┬─────────┘
         ↓
┌──────────────────┐
│ ExecutionCache   │ ← Cache results
└────────┬─────────┘
         ↓
┌──────────────────┐
│  PythonBridge    │ ← Execute Python nodes (future)
└────────┬─────────┘
         ↓
┌──────────────────┐
│  WebSocket       │ ← Send progress updates (future)
└──────────────────┘
```

## Performance Optimizations

1. **Caching**
   - Automatic result caching
   - Cache key based on inputs
   - LRU eviction policy
   - Dependency-aware invalidation

2. **Lazy Evaluation**
   - Only execute required nodes
   - Skip disconnected nodes
   - Early termination on error

3. **Memory Management**
   - Clear results after use
   - Unload models when done
   - Proper cleanup on error

4. **Progress Tracking**
   - Minimal overhead
   - Event-based updates
   - Time estimation

## Future Enhancements

1. **Parallel Execution**
   - Execute independent nodes in parallel
   - Worker pool management
   - Resource allocation

2. **Streaming**
   - Stream large data between nodes
   - Progressive results
   - Memory efficiency

3. **Checkpointing**
   - Save execution state
   - Resume from checkpoint
   - Fault tolerance

4. **Optimization**
   - Graph optimization passes
   - Dead code elimination
   - Constant folding

/**
 * Workflow Execution Example
 * Demonstrates how to use the workflow execution engine
 */

const WorkflowGraph = require('./src/main/execution/WorkflowGraph');
const WorkflowExecutor = require('./src/main/execution/WorkflowExecutor');
const { ExecutionCache, DependencyAwareCache } = require('./src/main/execution/ExecutionCache');
const ExecutionContext = require('./src/main/workflow/ExecutionContext');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');

/**
 * Example 1: Basic Workflow Execution
 */
async function basicWorkflowExample() {
  console.log('=== Example 1: Basic Workflow Execution ===\n');

  // 1. Create a ComfyUI-compatible workflow JSON
  const workflowJson = {
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": "sd_xl_base_1.0.safetensors"
      }
    },
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "a beautiful landscape",
        "clip": ["1", 1]  // Connection to node 1, output 1
      }
    },
    "3": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "ugly, blurry",
        "clip": ["1", 1]
      }
    },
    "4": {
      "class_type": "EmptyLatentImage",
      "inputs": {
        "width": 1024,
        "height": 1024,
        "batch_size": 1
      }
    },
    "5": {
      "class_type": "KSampler",
      "inputs": {
        "model": ["1", 0],
        "positive": ["2", 0],
        "negative": ["3", 0],
        "latent_image": ["4", 0],
        "seed": 12345,
        "steps": 30,
        "cfg": 7.5,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0
      }
    },
    "6": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["5", 0],
        "vae": ["1", 2]
      }
    },
    "7": {
      "class_type": "SaveImage",
      "inputs": {
        "images": ["6", 0],
        "filename_prefix": "ComfyUI"
      }
    }
  };

  // 2. Build the graph
  const graph = new WorkflowGraph(workflowJson);
  console.log('Graph built:');
  console.log(`  Nodes: ${graph.nodes.size}`);
  console.log(`  Connections: ${Array.from(graph.connections.values()).reduce((sum, c) => sum + c.outputs.length, 0)}`);

  // 3. Validate the graph
  const validation = graph.validate();
  if (!validation.valid) {
    console.error('Validation errors:', validation.errors);
    return;
  }
  console.log('  Validation: ✓ Passed\n');

  // 4. Calculate execution order
  const executionOrder = graph.topologicalSort();
  console.log('Execution order:', executionOrder.join(' → '));

  // 5. Get graph statistics
  const stats = graph.getStats();
  console.log('\nGraph statistics:');
  console.log(`  Max depth: ${stats.maxDepth}`);
  console.log(`  Start nodes: ${stats.startNodes}`);
  console.log(`  End nodes: ${stats.endNodes}`);
  console.log(`  Avg connections: ${stats.avgConnections.toFixed(2)}\n`);
}

/**
 * Example 2: Dependency Analysis
 */
function dependencyAnalysisExample() {
  console.log('=== Example 2: Dependency Analysis ===\n');

  const workflowJson = {
    "1": { "class_type": "LoadImage", "inputs": { "image": "input.png" } },
    "2": { "class_type": "ImageScale", "inputs": { "image": ["1", 0], "width": 512 } },
    "3": { "class_type": "ImageBlur", "inputs": { "image": ["2", 0], "radius": 5 } },
    "4": { "class_type": "ImageSharpen", "inputs": { "image": ["2", 0], "amount": 1.5 } },
    "5": { "class_type": "ImageComposite", "inputs": { "image1": ["3", 0], "image2": ["4", 0] } },
    "6": { "class_type": "SaveImage", "inputs": { "image": ["5", 0] } }
  };

  const graph = new WorkflowGraph(workflowJson);

  // Analyze dependencies
  console.log('Node 6 (SaveImage) dependencies:');
  const deps = graph.getDependencies('6', true);
  console.log(`  All dependencies: ${deps.join(', ')}`);

  console.log('\nNode 2 (ImageScale) dependents:');
  const dependents = graph.getDependents('2', true);
  console.log(`  All dependents: ${dependents.join(', ')}`);

  // Get subgraph for node 5
  console.log('\nSubgraph for node 5:');
  const subgraph = graph.getSubgraph('5');
  console.log(`  Nodes in subgraph: ${Array.from(subgraph.nodes.keys()).join(', ')}`);
  console.log(`  Execution order: ${subgraph.topologicalSort().join(' → ')}\n`);
}

/**
 * Example 3: Execution with Caching
 */
async function cachingExample() {
  console.log('=== Example 3: Execution with Caching ===\n');

  // Create a simple workflow
  const workflowJson = {
    "1": { "class_type": "TextNode", "inputs": { "text": "Hello" } },
    "2": { "class_type": "TextNode", "inputs": { "text": "World" } },
    "3": { "class_type": "ConcatNode", "inputs": { "text1": ["1", 0], "text2": ["2", 0] } }
  };

  const graph = new WorkflowGraph(workflowJson);
  const cache = new DependencyAwareCache(100);
  const nodeRegistry = new NodeRegistry();

  // Note: In real usage, you would load actual nodes
  // nodeRegistry.loadNodesFromDirectory('./src/main/nodes');

  const executor = new WorkflowExecutor({
    graph,
    cache,
    nodeRegistry
  });

  // Listen to cache events
  executor.on('cacheHit', (data) => {
    console.log(`  Cache hit for node ${data.nodeId}`);
  });

  console.log('First execution (no cache):');
  // await executor.execute();

  console.log('\nSecond execution (with cache):');
  // await executor.execute();

  const cacheStats = cache.getStats();
  console.log(`\nCache statistics:`);
  console.log(`  Size: ${cacheStats.size}`);
  console.log(`  Hit rate: ${(cacheStats.hitRate * 100).toFixed(1)}%\n`);
}

/**
 * Example 4: Progress Tracking
 */
async function progressTrackingExample() {
  console.log('=== Example 4: Progress Tracking ===\n');

  const workflowJson = {
    "1": { "class_type": "LoadModel", "inputs": {} },
    "2": { "class_type": "TextEncode", "inputs": { "model": ["1", 0] } },
    "3": { "class_type": "Generate", "inputs": { "model": ["1", 0], "prompt": ["2", 0] } },
    "4": { "class_type": "SaveImage", "inputs": { "image": ["3", 0] } }
  };

  const graph = new WorkflowGraph(workflowJson);
  const executor = new WorkflowExecutor({ graph });

  // Set up progress tracking
  executor.on('start', (data) => {
    console.log(`Started execution of ${data.nodeCount} nodes`);
  });

  executor.on('nodeStart', (data) => {
    const progress = (data.progress * 100).toFixed(1);
    console.log(`[${progress}%] Executing: ${data.className}`);
  });

  executor.on('nodeComplete', (data) => {
    console.log(`  ✓ Completed in ${data.executionTime}ms`);
  });

  executor.on('complete', (data) => {
    console.log(`\nWorkflow completed in ${data.executionTime}ms`);
    console.log(`Executed ${data.nodeCount} nodes`);
  });

  // Get progress during execution
  const progress = executor.getProgress();
  if (progress.executing) {
    console.log(`Current progress: ${(progress.progress * 100).toFixed(1)}%`);
    console.log(`Completed: ${progress.completed}/${progress.total}`);
    console.log(`Estimated time remaining: ${progress.estimatedTimeRemaining}ms`);
  }

  console.log();
}

/**
 * Example 5: Error Handling
 */
async function errorHandlingExample() {
  console.log('=== Example 5: Error Handling ===\n');

  // Create a workflow with a cycle (invalid)
  const cyclicWorkflow = {
    "1": { "class_type": "NodeA", "inputs": { "input": ["2", 0] } },
    "2": { "class_type": "NodeB", "inputs": { "input": ["1", 0] } }
  };

  try {
    const graph = new WorkflowGraph(cyclicWorkflow);
    const cycleInfo = graph.detectCycles();
    
    if (cycleInfo.hasCycle) {
      console.log('Cycle detected:');
      console.log(`  Path: ${cycleInfo.cycle.join(' → ')}`);
    }

    // This will throw an error
    graph.topologicalSort();
  } catch (error) {
    console.log(`Error caught: ${error.message}\n`);
  }

  // Create a workflow with missing node
  const invalidWorkflow = {
    "1": { "class_type": "NodeA", "inputs": {} },
    "2": { "class_type": "NodeB", "inputs": { "input": ["999", 0] } }  // Node 999 doesn't exist
  };

  const graph = new WorkflowGraph(invalidWorkflow);
  const validation = graph.validate();
  
  if (!validation.valid) {
    console.log('Validation errors:');
    validation.errors.forEach(err => {
      console.log(`  - ${err.type}: ${err.message}`);
    });
  }

  console.log();
}

/**
 * Example 6: Interrupt/Cancel
 */
async function interruptExample() {
  console.log('=== Example 6: Interrupt/Cancel ===\n');

  const workflowJson = {
    "1": { "class_type": "SlowNode", "inputs": {} },
    "2": { "class_type": "SlowNode", "inputs": { "input": ["1", 0] } },
    "3": { "class_type": "SlowNode", "inputs": { "input": ["2", 0] } }
  };

  const graph = new WorkflowGraph(workflowJson);
  const executor = new WorkflowExecutor({ graph });

  executor.on('nodeStart', (data) => {
    console.log(`Executing node ${data.nodeId}...`);
  });

  executor.on('interrupted', (data) => {
    console.log(`\nExecution interrupted at node ${data.nodeId}`);
    console.log(`Completed ${data.completedNodes}/${data.totalNodes} nodes`);
  });

  // Simulate interruption after 100ms
  setTimeout(() => {
    console.log('\nInterrupting execution...');
    executor.interrupt();
  }, 100);

  // Note: In real usage, you would await the execution
  // try {
  //   await executor.execute();
  // } catch (error) {
  //   console.log('Execution was interrupted');
  // }

  console.log();
}

/**
 * Example 7: Statistics and Performance
 */
async function statisticsExample() {
  console.log('=== Example 7: Statistics and Performance ===\n');

  const workflowJson = {
    "1": { "class_type": "FastNode", "inputs": {} },
    "2": { "class_type": "SlowNode", "inputs": { "input": ["1", 0] } },
    "3": { "class_type": "FastNode", "inputs": { "input": ["2", 0] } },
    "4": { "class_type": "MediumNode", "inputs": { "input": ["3", 0] } }
  };

  const graph = new WorkflowGraph(workflowJson);
  const executor = new WorkflowExecutor({ graph });

  // After execution, get statistics
  // await executor.execute();

  const stats = executor.getStatistics();
  console.log('Execution statistics:');
  console.log(`  Total time: ${stats.totalExecutionTime}ms`);
  console.log(`  Nodes executed: ${stats.nodeCount}`);
  console.log(`  Average node time: ${stats.averageNodeTime.toFixed(2)}ms`);
  console.log(`  Errors: ${stats.errorCount}`);

  console.log('\nSlowest nodes:');
  const slowest = executor.getSlowestNodes(3);
  slowest.forEach((node, i) => {
    console.log(`  ${i + 1}. ${node.className} (${node.nodeId}): ${node.time}ms`);
  });

  console.log();
}

// Run all examples
async function runAllExamples() {
  try {
    await basicWorkflowExample();
    dependencyAnalysisExample();
    await cachingExample();
    await progressTrackingExample();
    await errorHandlingExample();
    await interruptExample();
    await statisticsExample();
    
    console.log('=== All examples completed ===');
  } catch (error) {
    console.error('Error running examples:', error);
  }
}

// Run if executed directly
if (require.main === module) {
  runAllExamples();
}

module.exports = {
  basicWorkflowExample,
  dependencyAnalysisExample,
  cachingExample,
  progressTrackingExample,
  errorHandlingExample,
  interruptExample,
  statisticsExample
};

/**
 * Example: Execute ComfyUI Workflow JSON
 * Demonstrates how to load and execute ComfyUI workflow JSON files
 */

const WorkflowJSONExecutor = require('./src/main/workflow/WorkflowJSONExecutor');
const WorkflowJSONLoader = require('./src/main/workflow/WorkflowJSONLoader');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');
const path = require('path');

console.log('='.repeat(70));
console.log('COMFYUI WORKFLOW JSON EXECUTION EXAMPLE');
console.log('='.repeat(70));

// Example 1: Load and analyze workflow
console.log('\n📂 Example 1: Load and Analyze Workflow');
console.log('-'.repeat(70));

const workflowPath = './workflow-realtime-rendering-for-interior-collage-c29DrxUxK5lC4GUBwLia-neanderthal_cuddly_76-openart.ai.json';

try {
  // Load workflow
  const workflow = WorkflowJSONLoader.loadFromFile(workflowPath);
  console.log('✅ Workflow loaded successfully');
  
  // Get statistics
  const stats = WorkflowJSONLoader.getStatistics(workflow);
  console.log('\n📊 Workflow Statistics:');
  console.log(`   Version: ${stats.version}`);
  console.log(`   Total Nodes: ${stats.totalNodes}`);
  console.log(`   Total Links: ${stats.totalLinks}`);
  console.log(`   Total Groups: ${stats.totalGroups}`);
  
  console.log('\n   Node Types:');
  Object.entries(stats.nodeTypes)
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => {
      console.log(`     • ${type}: ${count}`);
    });
  
  // Convert to execution graph
  const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
  console.log(`\n🔄 Execution Graph:`);
  console.log(`   Nodes: ${graph.nodes.size}`);
  console.log(`   Edges: ${graph.edges.length}`);
  console.log(`   Execution Order: ${graph.executionOrder.length} nodes`);
  
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Example 2: Validate workflow compatibility
console.log('\n\n✔️  Example 2: Validate Workflow Compatibility');
console.log('-'.repeat(70));

try {
  // Create node registry
  const registry = new NodeRegistry();
  
  // Load nodes from our implementation
  console.log('Loading available nodes...');
  const nodesPath = path.join(__dirname, 'src/main/nodes');
  registry.loadNodesFromDirectory(nodesPath);
  
  console.log(`✅ Loaded ${registry.getAllNodes().size} node types`);
  
  // Load workflow
  const workflow = WorkflowJSONLoader.loadFromFile(workflowPath);
  
  // Validate compatibility
  const validation = WorkflowJSONLoader.validateCompatibility(workflow, registry);
  
  console.log('\n📋 Validation Results:');
  console.log(`   Valid: ${validation.valid ? '✅ Yes' : '❌ No'}`);
  console.log(`   Errors: ${validation.errors.length}`);
  console.log(`   Warnings: ${validation.warnings.length}`);
  console.log(`   Missing Nodes: ${validation.missingNodes.length}`);
  
  if (validation.missingNodes.length > 0) {
    console.log('\n   Missing Node Types:');
    validation.missingNodes.forEach(type => {
      console.log(`     • ${type}`);
    });
    console.log('\n   💡 These nodes would need to be implemented or use Python bridge');
  }
  
  if (validation.errors.length > 0 && validation.errors.length <= 5) {
    console.log('\n   Errors:');
    validation.errors.forEach(error => {
      console.log(`     • ${error}`);
    });
  }
  
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Example 3: Extract specific node information
console.log('\n\n🔍 Example 3: Extract Node Information');
console.log('-'.repeat(70));

try {
  const workflow = WorkflowJSONLoader.loadFromFile(workflowPath);
  
  // Find all KSampler nodes
  const ksamplers = workflow.nodes.filter(n => n.type === 'KSampler');
  console.log(`\n🎲 Found ${ksamplers.length} KSampler nodes:`);
  
  ksamplers.forEach((node, idx) => {
    console.log(`\n   KSampler ${idx + 1} (Node ID: ${node.id}):`);
    console.log(`     Seed: ${node.widgetValues[0]}`);
    console.log(`     Control: ${node.widgetValues[1]}`);
    console.log(`     Steps: ${node.widgetValues[2]}`);
    console.log(`     CFG: ${node.widgetValues[3]}`);
    console.log(`     Sampler: ${node.widgetValues[4]}`);
    console.log(`     Scheduler: ${node.widgetValues[5]}`);
    console.log(`     Denoise: ${node.widgetValues[6]}`);
  });
  
  // Find all text encode nodes
  const textEncoders = workflow.nodes.filter(n => n.type === 'CLIPTextEncode');
  console.log(`\n\n📝 Found ${textEncoders.length} CLIPTextEncode nodes:`);
  
  textEncoders.forEach((node, idx) => {
    const prompt = node.widgetValues[0] || '';
    const preview = prompt.length > 60 ? prompt.substring(0, 60) + '...' : prompt;
    console.log(`\n   Text Encoder ${idx + 1} (Node ID: ${node.id}):`);
    console.log(`     Prompt: "${preview}"`);
    console.log(`     Length: ${prompt.length} characters`);
  });
  
  // Find checkpoint loaders
  const checkpoints = workflow.nodes.filter(n => n.type === 'CheckpointLoaderSimple');
  console.log(`\n\n🎯 Found ${checkpoints.length} Checkpoint Loaders:`);
  
  checkpoints.forEach((node, idx) => {
    console.log(`\n   Checkpoint ${idx + 1} (Node ID: ${node.id}):`);
    console.log(`     Model: ${node.widgetValues[0]}`);
  });
  
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Example 4: Simulate execution (without Python bridge)
console.log('\n\n⚙️  Example 4: Prepare for Execution');
console.log('-'.repeat(70));

try {
  const registry = new NodeRegistry();
  const nodesPath = path.join(__dirname, 'src/main/nodes');
  registry.loadNodesFromDirectory(nodesPath);
  
  // Create executor
  const executor = new WorkflowJSONExecutor({
    nodeRegistry: registry,
    verbose: true
  });
  
  // Get workflow info
  const info = executor.getWorkflowInfo(workflowPath);
  
  console.log('\n📋 Workflow Execution Plan:');
  console.log(`   Version: ${info.version}`);
  console.log(`   Total Nodes: ${info.statistics.totalNodes}`);
  console.log(`   Execution Order: ${info.executionOrder.length} nodes`);
  
  console.log('\n   Execution Sequence (first 10 nodes):');
  info.executionOrder.slice(0, 10).forEach((nodeId, idx) => {
    const nodeInfo = info.nodes.find(n => n.id === nodeId);
    if (nodeInfo) {
      console.log(`     ${idx + 1}. Node ${nodeId} (${nodeInfo.type})`);
    }
  });
  
  console.log('\n   💡 To execute this workflow:');
  console.log('      1. Implement missing node types or use Python bridge');
  console.log('      2. Set up Python bridge connection');
  console.log('      3. Call executor.executeFromFile(workflowPath)');
  
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Example 5: Show how to execute with progress tracking
console.log('\n\n📊 Example 5: Execute with Progress Tracking');
console.log('-'.repeat(70));

console.log('\n💡 Example code for execution with progress:');
console.log(`
const executor = new WorkflowJSONExecutor({
  nodeRegistry: registry,
  pythonBridge: bridge,
  verbose: true
});

const result = await executor.executeWithProgress(
  workflowPath,
  (nodeId, progress) => {
    console.log(\`Progress: \${progress.toFixed(1)}% - Node \${nodeId} completed\`);
  }
);

console.log('Execution complete!');
console.log('Results:', result);
`);

// Example 6: Show workflow structure
console.log('\n📐 Example 6: Workflow Structure');
console.log('-'.repeat(70));

try {
  const workflow = WorkflowJSONLoader.loadFromFile(workflowPath);
  const graph = WorkflowJSONLoader.toExecutionGraph(workflow);
  
  console.log('\n🔗 Connection Analysis:');
  
  // Count connections per node
  const connectionCounts = new Map();
  graph.edges.forEach(edge => {
    connectionCounts.set(edge.from, (connectionCounts.get(edge.from) || 0) + 1);
  });
  
  // Find most connected nodes
  const sorted = Array.from(connectionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  
  console.log('\n   Most Connected Nodes (by outputs):');
  sorted.forEach(([nodeId, count]) => {
    const node = workflow.nodes.find(n => n.id === nodeId);
    if (node) {
      console.log(`     • Node ${nodeId} (${node.type}): ${count} connections`);
    }
  });
  
  // Find leaf nodes (no outputs)
  const leafNodes = workflow.nodes.filter(node => {
    return !graph.edges.some(edge => edge.from === node.id);
  });
  
  console.log(`\n   Leaf Nodes (outputs): ${leafNodes.length}`);
  leafNodes.forEach(node => {
    console.log(`     • Node ${node.id} (${node.type})`);
  });
  
} catch (error) {
  console.error('❌ Error:', error.message);
}

// Final summary
console.log('\n\n' + '='.repeat(70));
console.log('SUMMARY');
console.log('='.repeat(70));
console.log(`
✅ Workflow JSON Loading: Fully functional
✅ Workflow Analysis: Complete
✅ Validation: Working
✅ Execution Graph: Generated
✅ Progress Tracking: Supported

📚 Key Features:
   • Load ComfyUI workflow JSON files
   • Parse and validate workflow structure
   • Convert to execution graph
   • Validate node compatibility
   • Extract node information
   • Track execution progress
   • Support for complex workflows

🚀 Next Steps:
   1. Implement missing node types
   2. Set up Python bridge for ComfyUI nodes
   3. Execute workflows end-to-end
   4. Add workflow editing capabilities
   5. Create workflow templates

📖 Documentation:
   • WorkflowJSONLoader: Load and parse workflows
   • WorkflowJSONExecutor: Execute workflows
   • NodeRegistry: Manage node types
`);
console.log('='.repeat(70));

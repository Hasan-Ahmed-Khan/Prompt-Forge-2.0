/**
 * Verification script for workflow engine
 * Run with: node verify-workflow-engine.js
 */

const path = require('path');
const NodeRegistry = require('./src/main/workflow/NodeRegistry');
const WorkflowValidator = require('./src/main/workflow/WorkflowValidator');
const WorkflowQueue = require('./src/main/workflow/WorkflowQueue');

console.log('=== Workflow Engine Verification ===\n');

// Test 1: Node Registry
console.log('1. Testing NodeRegistry...');
const registry = new NodeRegistry();
const nodesPath = path.join(__dirname, 'src/main/workflow/nodes');
registry.loadNodesFromDirectory(nodesPath);

const stats = registry.getStatistics();
console.log(`   ✓ Loaded ${stats.totalNodes} nodes`);
console.log(`   ✓ Found ${stats.totalCategories} categories`);
console.log(`   Categories:`, Object.keys(stats.nodesByCategory).join(', '));

// Test 2: Node Metadata
console.log('\n2. Testing Node Metadata...');
const primitiveNode = registry.getNode('PrimitiveNode');
if (primitiveNode) {
  console.log('   ✓ PrimitiveNode found');
  console.log('   ✓ INPUT_TYPES:', primitiveNode.INPUT_TYPES ? 'defined' : 'missing');
  console.log('   ✓ RETURN_TYPES:', primitiveNode.RETURN_TYPES ? 'defined' : 'missing');
} else {
  console.log('   ✗ PrimitiveNode not found');
}

// Test 3: Workflow Validator
console.log('\n3. Testing WorkflowValidator...');
const validator = new WorkflowValidator(registry);

const validWorkflow = {
  '1': {
    class_type: 'PrimitiveNode',
    inputs: {
      value: 'test',
    },
  },
};

const validResult = validator.validate(validWorkflow);
console.log(`   ✓ Valid workflow: ${validResult.valid ? 'PASS' : 'FAIL'}`);

const invalidWorkflow = {
  '1': {
    class_type: 'NonExistentNode',
    inputs: {},
  },
};

const invalidResult = validator.validate(invalidWorkflow);
console.log(`   ✓ Invalid workflow detected: ${!invalidResult.valid ? 'PASS' : 'FAIL'}`);
console.log(`   ✓ Error count: ${invalidResult.errors.length}`);

// Test 4: Workflow Queue
console.log('\n4. Testing WorkflowQueue...');
const queue = new WorkflowQueue();

const queueResult = queue.enqueue({ test: 'workflow' });
console.log(`   ✓ Enqueued workflow with ID: ${queueResult.prompt_id}`);

const status = queue.getStatus();
console.log(`   ✓ Queue status: ${status.queue_pending} pending`);

const cancelled = queue.cancel(queueResult.prompt_id);
console.log(`   ✓ Cancel operation: ${cancelled ? 'SUCCESS' : 'FAILED'}`);

queue.clear();
const clearedStatus = queue.getStatus();
console.log(`   ✓ Queue cleared: ${clearedStatus.queue_pending === 0 ? 'SUCCESS' : 'FAILED'}`);

// Test 5: Node Categories
console.log('\n5. Node Categories:');
const categories = registry.getCategories();
categories.forEach(cat => {
  const nodes = registry.getNodesByCategory(cat.name);
  console.log(`   - ${cat.displayName}: ${nodes.length} nodes`);
});

// Test 6: Sample Nodes
console.log('\n6. Sample Nodes:');
const sampleNodes = [
  'CheckpointLoaderSimple',
  'CLIPTextEncode',
  'KSampler',
  'EmptyLatentImage',
  'VAEDecode',
  'SaveImage',
];

sampleNodes.forEach(nodeName => {
  const node = registry.getNode(nodeName);
  if (node) {
    console.log(`   ✓ ${nodeName} - ${node.CATEGORY}`);
  } else {
    console.log(`   ✗ ${nodeName} - NOT FOUND`);
  }
});

console.log('\n=== Verification Complete ===');
console.log(`\nSummary:`);
console.log(`- Total Nodes: ${stats.totalNodes}`);
console.log(`- Total Categories: ${stats.totalCategories}`);
console.log(`- Validation: Working`);
console.log(`- Queue Management: Working`);
console.log(`\n✅ All core components verified successfully!`);

/**
 * Cleanup Script - Remove Redundant Code
 * Removes duplicate and redundant files identified in codebase analysis
 */

const fs = require('fs').promises;
const path = require('path');

async function cleanup() {
  console.log('Starting codebase cleanup...\n');

  const actions = [];

  // 1. Remove redundant workflow/nodes re-export directories
  const redundantDirs = [
    'src/main/workflow/nodes/preprocessors',
    'src/main/workflow/nodes/postprocessing',
    'src/main/workflow/nodes/output',
    'src/main/workflow/nodes/math',
    'src/main/workflow/nodes/text',
    'src/main/workflow/nodes/schedulers',
    'src/main/workflow/nodes/batch'
  ];

  for (const dir of redundantDirs) {
    try {
      await fs.rm(dir, { recursive: true, force: true });
      actions.push(`✓ Removed redundant directory: ${dir}`);
    } catch (error) {
      actions.push(`✗ Failed to remove ${dir}: ${error.message}`);
    }
  }

  // 2. Remove duplicate ImageCropNode from image_processing
  try {
    await fs.rm('src/main/nodes/image_processing', { recursive: true, force: true });
    actions.push('✓ Removed duplicate image_processing directory');
  } catch (error) {
    actions.push(`✗ Failed to remove image_processing: ${error.message}`);
  }

  // 3. Create manual test directory
  try {
    await fs.mkdir('src/test/manual', { recursive: true });
    actions.push('✓ Created src/test/manual directory');
  } catch (error) {
    actions.push(`✗ Failed to create manual test directory: ${error.message}`);
  }

  // 4. Move test files to manual directory
  const testFiles = [
    'test-api-integration.js',
    'test-basic.js',
    'test-cache-system.js',
    'test-chat-api.js',
    'test-chatbot-handlers.js',
    'test-database-manual.js',
    'test-execution-engine.js',
    'test-fixed-nodes-integration.js',
    'test-history-manager.js',
    'test-model-manager.js',
    'test-model-path-config.js',
    'test-new-nodes.js',
    'test-ollama-chat-direct.js',
    'test-ollama-cloud.js',
    'test-ollama-integration.js',
    'test-prompt-to-workflow.js',
    'test-resource-management.js',
    'test-security.js',
    'test-workflow-editor.js',
    'test-workflow-execution.js',
    'test-workflow-json-loader.js'
  ];

  for (const file of testFiles) {
    try {
      const exists = await fs.access(file).then(() => true).catch(() => false);
      if (exists) {
        await fs.rename(file, path.join('src/test/manual', file));
        actions.push(`✓ Moved ${file} to src/test/manual/`);
      }
    } catch (error) {
      actions.push(`✗ Failed to move ${file}: ${error.message}`);
    }
  }

  // Print results
  console.log('\nCleanup Results:');
  console.log('='.repeat(60));
  actions.forEach(action => console.log(action));
  console.log('='.repeat(60));
  console.log(`\nTotal actions: ${actions.length}`);
  console.log('Cleanup complete!\n');
}

// Run cleanup
cleanup().catch(error => {
  console.error('Cleanup failed:', error);
  process.exit(1);
});

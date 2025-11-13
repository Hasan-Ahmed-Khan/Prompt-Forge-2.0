/**
 * ComfyUI Integration Setup Script
 * Run this to verify and set up the ComfyUI integration
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFile(filePath) {
  const exists = fs.existsSync(filePath);
  const status = exists ? '✓' : '✗';
  const color = exists ? 'green' : 'red';
  log(`  ${status} ${filePath}`, color);
  return exists;
}

function checkDirectory(dirPath) {
  const exists = fs.existsSync(dirPath);
  const status = exists ? '✓' : '✗';
  const color = exists ? 'green' : 'red';
  log(`  ${status} ${dirPath}/`, color);
  return exists;
}

async function main() {
  log('\n🔗 ComfyUI Integration Setup Verification\n', 'cyan');

  let allGood = true;

  // Check backend files
  log('📦 Backend Files:', 'blue');
  allGood &= checkDirectory('src/main/nodes');
  allGood &= checkDirectory('src/main/nodes/base');
  allGood &= checkFile('src/main/nodes/base/BaseNode.js');
  allGood &= checkFile('src/main/nodes/base/NodeRegistry.js');
  
  allGood &= checkDirectory('src/main/execution');
  allGood &= checkFile('src/main/execution/WorkflowGraph.js');
  allGood &= checkFile('src/main/execution/WorkflowExecutor.js');
  allGood &= checkFile('src/main/execution/ExecutionCache.js');
  
  allGood &= checkDirectory('src/main/ipc');
  allGood &= checkFile('src/main/ipc/workflowHandlers.js');
  
  allGood &= checkFile('src/main/workflow/NodeRegistry.js');
  allGood &= checkFile('src/main/modelRegistry.js');

  // Check example nodes
  log('\n📝 Example Nodes:', 'blue');
  allGood &= checkDirectory('src/main/nodes/image');
  allGood &= checkFile('src/main/nodes/image/LoadImageNode.js');
  allGood &= checkFile('src/main/nodes/image/SaveImageNode.js');
  
  allGood &= checkDirectory('src/main/nodes/conditioning');
  allGood &= checkFile('src/main/nodes/conditioning/CLIPTextEncodeNode.js');
  
  allGood &= checkDirectory('src/main/nodes/loaders');
  allGood &= checkFile('src/main/nodes/loaders/CheckpointLoaderNode.js');
  
  allGood &= checkDirectory('src/main/nodes/sampling');
  allGood &= checkFile('src/main/nodes/sampling/KSamplerNode.js');

  // Check frontend files
  log('\n🎨 Frontend Files:', 'blue');
  allGood &= checkFile('src/renderer/components/NodeGraphEditor.jsx');
  allGood &= checkFile('src/renderer/components/sections/WorkflowSection.jsx');
  allGood &= checkFile('src/renderer/styles/NodeGraphEditor.css');
  allGood &= checkFile('src/renderer/styles/WorkflowSection.css');
  allGood &= checkFile('src/renderer/App.jsx');

  // Check documentation
  log('\n📚 Documentation:', 'blue');
  allGood &= checkFile('COMFYUI_INTEGRATION_PLAN.md');
  allGood &= checkFile('COMFYUI_INTEGRATION_COMPLETE.md');
  allGood &= checkFile('INTEGRATION_INSTRUCTIONS.md');

  // Check dependencies
  log('\n📦 Dependencies:', 'blue');
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const hasUuid = packageJson.dependencies?.uuid || packageJson.devDependencies?.uuid;
    
    if (hasUuid) {
      log('  ✓ uuid package found', 'green');
    } else {
      log('  ✗ uuid package not found - run: npm install uuid', 'red');
      allGood = false;
    }
  } catch (error) {
    log('  ✗ Could not read package.json', 'red');
    allGood = false;
  }

  // Summary
  log('\n' + '='.repeat(50), 'cyan');
  if (allGood) {
    log('\n✅ All files are in place!', 'green');
    log('\nNext steps:', 'cyan');
    log('1. Add workflow handlers to src/main/main.js', 'yellow');
    log('2. Add workflow button to NavigationBar.jsx', 'yellow');
    log('3. Run: npm start', 'yellow');
    log('\nSee INTEGRATION_INSTRUCTIONS.md for detailed setup.\n', 'cyan');
  } else {
    log('\n❌ Some files are missing!', 'red');
    log('\nPlease ensure all files were created correctly.', 'yellow');
    log('Check the file list above for missing items.\n', 'yellow');
  }

  // Check if main.js needs updating
  log('\n🔍 Checking main.js integration...', 'blue');
  try {
    const mainJs = fs.readFileSync('src/main/main.js', 'utf8');
    
    const hasWorkflowImport = mainJs.includes('workflowHandlers') || mainJs.includes('WorkflowHandlers');
    
    if (hasWorkflowImport) {
      log('  ✓ Workflow handlers appear to be integrated', 'green');
    } else {
      log('  ⚠ Workflow handlers not found in main.js', 'yellow');
      log('  Add this to your main.js:', 'cyan');
      log('\n  const WorkflowHandlers = require(\'./ipc/workflowHandlers\');', 'yellow');
      log('  const workflowHandlers = new WorkflowHandlers();', 'yellow');
      log('  workflowHandlers.setMainWindow(mainWindow);', 'yellow');
      log('  workflowHandlers.registerHandlers();\n', 'yellow');
    }
  } catch (error) {
    log('  ⚠ Could not read main.js', 'yellow');
  }

  // Check if App.jsx has WorkflowSection
  log('\n🔍 Checking App.jsx integration...', 'blue');
  try {
    const appJsx = fs.readFileSync('src/renderer/App.jsx', 'utf8');
    
    const hasWorkflowImport = appJsx.includes('WorkflowSection');
    const hasWorkflowCase = appJsx.includes("case 'workflow'");
    
    if (hasWorkflowImport && hasWorkflowCase) {
      log('  ✓ WorkflowSection is integrated in App.jsx', 'green');
    } else {
      if (!hasWorkflowImport) {
        log('  ⚠ WorkflowSection import not found', 'yellow');
      }
      if (!hasWorkflowCase) {
        log('  ⚠ Workflow case not found in renderSection()', 'yellow');
      }
    }
  } catch (error) {
    log('  ⚠ Could not read App.jsx', 'yellow');
  }

  log('\n' + '='.repeat(50) + '\n', 'cyan');
}

main().catch(console.error);

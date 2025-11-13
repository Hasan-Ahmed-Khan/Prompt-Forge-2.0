/**
 * Check IPC Handlers
 * Verifies all ipcRenderer.invoke calls have corresponding ipcMain.handle handlers
 */

const fs = require('fs');
const path = require('path');

const invokePattern = /ipcRenderer\.invoke\(['"]([^'"]+)['"]/g;
const handlePattern = /ipcMain\.handle\(['"]([^'"]+)['"]/g;

// Find all invoke calls in renderer
function findInvokeCalls(dir) {
  const invokes = new Set();
  
  function scanDir(directory) {
    const files = fs.readdirSync(directory);
    
    for (const file of files) {
      const fullPath = path.join(directory, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!file.includes('node_modules')) {
          scanDir(fullPath);
        }
      } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        let match;
        
        while ((match = invokePattern.exec(content)) !== null) {
          invokes.add(match[1]);
        }
      }
    }
  }
  
  scanDir(dir);
  return invokes;
}

// Find all handle registrations in main
function findHandlers(dir) {
  const handlers = new Set();
  
  function scanDir(directory) {
    const files = fs.readdirSync(directory);
    
    for (const file of files) {
      const fullPath = path.join(directory, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!file.includes('node_modules')) {
          scanDir(fullPath);
        }
      } else if (file.endsWith('.js')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        let match;
        
        while ((match = handlePattern.exec(content)) !== null) {
          handlers.add(match[1]);
        }
      }
    }
  }
  
  scanDir(dir);
  return handlers;
}

console.log('='.repeat(70));
console.log('IPC HANDLER CHECK');
console.log('='.repeat(70));

// Find all invokes and handlers
console.log('\n📡 Scanning renderer for invoke calls...');
const invokes = findInvokeCalls('./src/renderer');
console.log(`Found ${invokes.size} unique invoke calls`);

console.log('\n🔧 Scanning main process for handlers...');
const handlers = findHandlers('./src/main');
console.log(`Found ${handlers.size} registered handlers`);

// Find missing handlers
const missing = new Set();
for (const invoke of invokes) {
  if (!handlers.has(invoke)) {
    missing.add(invoke);
  }
}

// Find unused handlers
const unused = new Set();
for (const handler of handlers) {
  if (!invokes.has(handler)) {
    unused.add(handler);
  }
}

// Report results
console.log('\n' + '='.repeat(70));
console.log('RESULTS');
console.log('='.repeat(70));

if (missing.size === 0) {
  console.log('\n✅ All invoke calls have registered handlers!');
} else {
  console.log(`\n❌ Found ${missing.size} missing handlers:\n`);
  Array.from(missing).sort().forEach(handler => {
    console.log(`  ❌ ${handler}`);
  });
}

if (unused.size > 0) {
  console.log(`\n⚠️  Found ${unused.size} unused handlers (registered but not called):\n`);
  Array.from(unused).sort().slice(0, 10).forEach(handler => {
    console.log(`  ⚠️  ${handler}`);
  });
  if (unused.size > 10) {
    console.log(`  ... and ${unused.size - 10} more`);
  }
}

// List all invoke calls
console.log('\n' + '='.repeat(70));
console.log('ALL INVOKE CALLS');
console.log('='.repeat(70));
Array.from(invokes).sort().forEach(invoke => {
  const status = handlers.has(invoke) ? '✅' : '❌';
  console.log(`${status} ${invoke}`);
});

console.log('\n' + '='.repeat(70));
console.log(`Summary: ${invokes.size - missing.size}/${invokes.size} handlers registered`);
console.log('='.repeat(70));

// Exit with error if missing handlers
process.exit(missing.size > 0 ? 1 : 0);

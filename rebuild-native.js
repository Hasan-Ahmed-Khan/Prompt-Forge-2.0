/**
 * Rebuild Native Modules for Electron
 * Run this script when native modules need to be rebuilt
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Rebuilding native modules for Electron...\n');

// List of native modules to rebuild
const nativeModules = ['better-sqlite3', 'keytar'];

// Check if modules exist
const modulesToRebuild = nativeModules.filter(mod => {
  const modulePath = path.join(__dirname, 'node_modules', mod);
  return fs.existsSync(modulePath);
});

if (modulesToRebuild.length === 0) {
  console.log('No native modules found to rebuild.');
  process.exit(0);
}

console.log('Found native modules:', modulesToRebuild.join(', '));
console.log('\nNote: Make sure Electron is not running before rebuilding.\n');

// Try to rebuild each module
for (const mod of modulesToRebuild) {
  try {
    console.log(`Rebuilding ${mod}...`);
    execSync(`npx electron-rebuild -f -w ${mod}`, {
      stdio: 'inherit',
      cwd: __dirname
    });
    console.log(`✓ ${mod} rebuilt successfully\n`);
  } catch (error) {
    console.error(`✗ Failed to rebuild ${mod}`);
    console.error(`  Error: ${error.message}\n`);
    
    if (error.message.includes('EPERM') || error.message.includes('operation not permitted')) {
      console.error('  This error usually means:');
      console.error('  1. Electron is currently running - close it and try again');
      console.error('  2. The file is locked by another process');
      console.error('  3. You need administrator privileges\n');
    }
  }
}

console.log('\nRebuild process completed.');
console.log('If you encountered errors, try:');
console.log('1. Close all Electron/Node processes');
console.log('2. Run this script again');
console.log('3. If still failing, delete node_modules and run: npm install\n');

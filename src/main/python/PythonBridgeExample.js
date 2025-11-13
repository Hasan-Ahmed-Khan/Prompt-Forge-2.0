/**
 * Example usage of PythonBridge
 * Demonstrates initialization, command execution, and event handling
 */

const PythonBridge = require('../pythonBridge');

async function main() {
  // Create bridge instance
  const bridge = new PythonBridge({
    initTimeout: 30000,
    requestTimeout: 60000,
    maxRestartAttempts: 3
  });

  // Set up event listeners
  bridge.on('initialized', () => {
    console.log('✓ Python bridge initialized');
  });

  bridge.on('progress', (data) => {
    console.log(`Progress: ${data.progress * 100}% - ${data.message}`);
  });

  bridge.on('node-start', (data) => {
    console.log(`→ Node started: ${data.nodeClass}`);
  });

  bridge.on('node-complete', (data) => {
    console.log(`✓ Node completed: ${data.nodeClass}`);
  });

  bridge.on('crash', (data) => {
    console.error(`✗ Python process crashed (attempt ${data.attempts})`);
  });

  bridge.on('restarted', () => {
    console.log('✓ Python process restarted successfully');
  });

  try {
    // Initialize the bridge
    console.log('Initializing Python bridge...');
    await bridge.initialize();

    // Get system information
    console.log('\nGetting system information...');
    const sysInfo = await bridge.sendCommand('get_system_info');
    console.log('System Info:', JSON.stringify(sysInfo, null, 2));

    // Get VRAM usage
    console.log('\nGetting VRAM usage...');
    const vramUsage = await bridge.getVRAMUsage();
    console.log('VRAM Usage:', JSON.stringify(vramUsage, null, 2));

    // Execute a test node
    console.log('\nExecuting test node...');
    const nodeResult = await bridge.executeNode('TestNode', {
      input1: 'test value',
      input2: 42
    });
    console.log('Node Result:', JSON.stringify(nodeResult, null, 2));

    // Get statistics
    console.log('\nBridge Statistics:');
    const stats = bridge.getStats();
    console.log(JSON.stringify(stats, null, 2));

    // Test concurrent requests
    console.log('\nTesting concurrent requests...');
    const promises = [
      bridge.sendCommand('get_system_info'),
      bridge.sendCommand('get_vram_usage'),
      bridge.sendCommand('get_system_info')
    ];
    const results = await Promise.all(promises);
    console.log(`✓ Completed ${results.length} concurrent requests`);

    // Demonstrate restart
    console.log('\nTesting manual restart...');
    await bridge.restart();
    console.log('✓ Restart completed');

    // Verify bridge is still working
    const postRestartInfo = await bridge.sendCommand('get_system_info');
    console.log('✓ Bridge working after restart');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    // Cleanup
    console.log('\nCleaning up...');
    await bridge.cleanup();
    console.log('✓ Cleanup completed');
  }
}

// Run example if executed directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };

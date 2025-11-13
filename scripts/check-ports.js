#!/usr/bin/env node

/**
 * Check if required ports are available before starting the app
 */

const net = require('net');

const PORTS = {
  'Vite Dev Server': 5174,
  'Backend API': 3000,
  'WebSocket': 3001,
};

function checkPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(false);
      } else {
        resolve(true);
      }
    });
    
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    
    server.listen(port);
  });
}

async function checkAllPorts() {
  console.log('🔍 Checking port availability...\n');
  
  let allAvailable = true;
  
  for (const [name, port] of Object.entries(PORTS)) {
    const available = await checkPort(port);
    const status = available ? '✅' : '❌';
    console.log(`${status} ${name} (port ${port}): ${available ? 'Available' : 'In use'}`);
    
    if (!available) {
      allAvailable = false;
    }
  }
  
  console.log('');
  
  if (!allAvailable) {
    console.log('⚠️  Some ports are in use. Options:');
    console.log('   1. Stop the processes using these ports');
    console.log('   2. The app will try to use alternative ports');
    console.log('');
    console.log('To find and kill processes using these ports (Windows):');
    console.log('   netstat -ano | findstr ":3000"');
    console.log('   taskkill /PID <PID> /F');
    console.log('');
    process.exit(1);
  } else {
    console.log('✅ All ports are available!');
    console.log('');
  }
}

checkAllPorts().catch(console.error);

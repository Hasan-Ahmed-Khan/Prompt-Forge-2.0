/**
 * Python Environment Bundling Script
 * Creates isolated Python environment for distribution
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

const platform = os.platform();
const arch = os.arch();

console.log(`Bundling Python environment for ${platform}-${arch}...`);

// Configuration
const config = {
  pythonVersion: '3.11',
  outputDir: path.join(__dirname, '..', 'python-env'),
  requirements: path.join(__dirname, 'requirements.txt'),
  packages: [
    'torch',
    'torchvision',
    'diffusers',
    'transformers',
    'accelerate',
    'safetensors',
    'pillow',
    'numpy',
    'opencv-python',
    'pyyaml',
    'requests',
    'websockets',
    'aiohttp'
  ]
};

// Create output directory
if (!fs.existsSync(config.outputDir)) {
  fs.mkdirSync(config.outputDir, { recursive: true });
}

/**
 * Check if Python is installed
 */
function checkPython() {
  try {
    const version = execSync('python --version', { encoding: 'utf-8' });
    console.log(`Found Python: ${version.trim()}`);
    return true;
  } catch (error) {
    try {
      const version = execSync('python3 --version', { encoding: 'utf-8' });
      console.log(`Found Python: ${version.trim()}`);
      return true;
    } catch (error2) {
      console.error('Python not found. Please install Python 3.11 or higher.');
      return false;
    }
  }
}

/**
 * Create virtual environment
 */
function createVirtualEnv() {
  console.log('Creating virtual environment...');
  
  const pythonCmd = platform === 'win32' ? 'python' : 'python3';
  const venvPath = config.outputDir;
  
  try {
    execSync(`${pythonCmd} -m venv "${venvPath}"`, {
      stdio: 'inherit'
    });
    console.log('Virtual environment created successfully.');
    return true;
  } catch (error) {
    console.error('Failed to create virtual environment:', error.message);
    return false;
  }
}

/**
 * Get pip executable path
 */
function getPipPath() {
  if (platform === 'win32') {
    return path.join(config.outputDir, 'Scripts', 'pip.exe');
  } else {
    return path.join(config.outputDir, 'bin', 'pip');
  }
}

/**
 * Get Python executable path
 */
function getPythonPath() {
  if (platform === 'win32') {
    return path.join(config.outputDir, 'Scripts', 'python.exe');
  } else {
    return path.join(config.outputDir, 'bin', 'python');
  }
}

/**
 * Install packages
 */
function installPackages() {
  console.log('Installing Python packages...');
  
  const pipPath = getPipPath();
  
  // Upgrade pip
  try {
    console.log('Upgrading pip...');
    execSync(`"${pipPath}" install --upgrade pip`, {
      stdio: 'inherit'
    });
  } catch (error) {
    console.warn('Failed to upgrade pip:', error.message);
  }
  
  // Install PyTorch with CUDA support (if available)
  try {
    console.log('Installing PyTorch...');
    if (platform === 'win32' || platform === 'linux') {
      // Try CUDA version first
      execSync(`"${pipPath}" install torch torchvision --index-url https://download.pytorch.org/whl/cu121`, {
        stdio: 'inherit'
      });
    } else {
      // macOS - CPU only
      execSync(`"${pipPath}" install torch torchvision`, {
        stdio: 'inherit'
      });
    }
  } catch (error) {
    console.warn('Failed to install CUDA PyTorch, falling back to CPU version...');
    try {
      execSync(`"${pipPath}" install torch torchvision`, {
        stdio: 'inherit'
      });
    } catch (error2) {
      console.error('Failed to install PyTorch:', error2.message);
      return false;
    }
  }
  
  // Install other packages
  const otherPackages = config.packages.filter(pkg => !['torch', 'torchvision'].includes(pkg));
  
  for (const pkg of otherPackages) {
    try {
      console.log(`Installing ${pkg}...`);
      execSync(`"${pipPath}" install ${pkg}`, {
        stdio: 'inherit'
      });
    } catch (error) {
      console.warn(`Failed to install ${pkg}:`, error.message);
    }
  }
  
  console.log('Package installation completed.');
  return true;
}

/**
 * Create requirements.txt for reference
 */
function createRequirementsTxt() {
  const pipPath = getPipPath();
  
  try {
    const requirements = execSync(`"${pipPath}" freeze`, {
      encoding: 'utf-8'
    });
    
    fs.writeFileSync(
      path.join(config.outputDir, 'requirements.txt'),
      requirements
    );
    
    console.log('requirements.txt created.');
  } catch (error) {
    console.warn('Failed to create requirements.txt:', error.message);
  }
}

/**
 * Create Python environment info file
 */
function createEnvInfo() {
  const pythonPath = getPythonPath();
  
  try {
    const pythonVersion = execSync(`"${pythonPath}" --version`, {
      encoding: 'utf-8'
    }).trim();
    
    const info = {
      platform: platform,
      arch: arch,
      pythonVersion: pythonVersion,
      createdAt: new Date().toISOString(),
      packages: config.packages
    };
    
    fs.writeFileSync(
      path.join(config.outputDir, 'env-info.json'),
      JSON.stringify(info, null, 2)
    );
    
    console.log('Environment info created.');
  } catch (error) {
    console.warn('Failed to create env info:', error.message);
  }
}

/**
 * Clean up unnecessary files
 */
function cleanup() {
  console.log('Cleaning up unnecessary files...');
  
  const dirsToRemove = [
    path.join(config.outputDir, 'Lib', 'site-packages', 'pip'),
    path.join(config.outputDir, 'Lib', 'site-packages', 'setuptools'),
    path.join(config.outputDir, 'lib', 'python*', 'site-packages', 'pip'),
    path.join(config.outputDir, 'lib', 'python*', 'site-packages', 'setuptools')
  ];
  
  // Remove __pycache__ directories
  try {
    if (platform === 'win32') {
      execSync(`for /d /r "${config.outputDir}" %d in (__pycache__) do @if exist "%d" rd /s /q "%d"`, {
        shell: 'cmd.exe',
        stdio: 'ignore'
      });
    } else {
      execSync(`find "${config.outputDir}" -type d -name __pycache__ -exec rm -rf {} +`, {
        stdio: 'ignore'
      });
    }
  } catch (error) {
    // Ignore errors
  }
  
  console.log('Cleanup completed.');
}

/**
 * Main execution
 */
async function main() {
  console.log('=== Python Environment Bundling ===\n');
  
  // Check Python
  if (!checkPython()) {
    process.exit(1);
  }
  
  // Create virtual environment
  if (!createVirtualEnv()) {
    process.exit(1);
  }
  
  // Install packages
  if (!installPackages()) {
    console.error('Package installation failed.');
    process.exit(1);
  }
  
  // Create metadata files
  createRequirementsTxt();
  createEnvInfo();
  
  // Cleanup
  cleanup();
  
  console.log('\n=== Python environment bundled successfully! ===');
  console.log(`Location: ${config.outputDir}`);
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { main, config };

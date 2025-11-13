# PromptForge Setup Guide

## Prerequisites

Before setting up PromptForge, ensure you have the following installed:

### Required Software
- **Node.js** 18.x or higher ([Download](https://nodejs.org/))
- **Python** 3.10 or higher ([Download](https://www.python.org/))
- **Git** ([Download](https://git-scm.com/))

### Recommended Hardware
- **GPU**: NVIDIA GPU with CUDA support (8GB+ VRAM recommended)
- **RAM**: 16GB+ system memory
- **Storage**: 50GB+ free disk space for models

## Installation Steps

### 1. Clone the Repository
```bash
git clone <repository-url>
cd promptforge
```

### 2. Install Node.js Dependencies
```bash
npm install
```

This will install:
- Electron and build tools
- React and ReactFlow
- Express and WebSocket server
- Development tools (Vite, Vitest, ESLint)

### 3. Install Python Dependencies
```bash
# Create a virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install Python packages
pip install -r src/python/requirements.txt
```

This will install:
- PyTorch and torchvision
- Diffusers and Transformers
- Image processing libraries
- Utility packages

### 4. Configure Environment Variables
```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your preferred settings
```

Key configuration options:
- `API_PORT`: Backend API port (default: 3000)
- `WS_PORT`: WebSocket port (default: 3001)
- `PYTHON_PATH`: Path to Python executable
- `MODELS_PATH`: Directory for storing models

### 5. Verify Installation
```bash
# Run tests to verify setup
npm test

# Check Python runtime
python src/python/runtime.py
# Should output: READY
```

## Development

### Start Development Server
```bash
npm run dev
```

This starts:
- **Vite dev server** on http://localhost:5173
- **Electron app** with hot reload
- **Express backend** on http://localhost:3000
- **WebSocket server** on ws://localhost:3001

### Development Workflow
1. Make changes to React components in `src/renderer/`
2. Changes will hot-reload automatically
3. For Electron main process changes, restart the app
4. For Python changes, restart the app

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode (for development)
npm run test:watch

# Run linter
npm run lint
```

## Building for Production

### Build for Current Platform
```bash
npm run build
```

### Build for Specific Platforms
```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

Built applications will be in the `dist/` directory.

## Troubleshooting

### Python Not Found
If you get "Python not found" errors:
1. Ensure Python is in your PATH
2. Set `PYTHON_PATH` in `.env` to the full path to your Python executable
3. On Windows, you may need to use `python` or `py` command

### CUDA/GPU Issues
If GPU is not detected:
1. Install NVIDIA CUDA Toolkit ([Download](https://developer.nvidia.com/cuda-downloads))
2. Install PyTorch with CUDA support:
   ```bash
   pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
   ```
3. Verify CUDA: `python -c "import torch; print(torch.cuda.is_available())"`

### Port Already in Use
If ports 3000 or 3001 are in use:
1. Change ports in `.env` file
2. Update `src/main/config.js` if needed
3. Restart the application

### Module Not Found Errors
If you get module import errors:
1. Delete `node_modules/` and run `npm install` again
2. Clear npm cache: `npm cache clean --force`
3. Ensure all dependencies are installed

### Build Failures
If builds fail:
1. Ensure all dependencies are installed
2. Check Node.js version: `node --version` (should be 18+)
3. Clear build cache: `rm -rf build/ dist/`
4. Try building again

## Next Steps

After successful setup:
1. Review the [Project Structure](PROJECT_STRUCTURE.md)
2. Read the [README](README.md) for feature overview
3. Check the [Design Document](.kiro/specs/universal-model-support/design.md)
4. Start implementing tasks from [tasks.md](.kiro/specs/universal-model-support/tasks.md)

## Getting Help

If you encounter issues:
1. Check this troubleshooting guide
2. Review error messages carefully
3. Check the logs in the console
4. Consult the project documentation

## Additional Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [React Documentation](https://react.dev/)
- [ReactFlow Documentation](https://reactflow.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [PyTorch Documentation](https://pytorch.org/docs/)
- [Diffusers Documentation](https://huggingface.co/docs/diffusers/)

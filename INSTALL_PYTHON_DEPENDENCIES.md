# Install Python Dependencies - Quick Guide

## Prerequisites

### 1. Install Python 3.8-3.11
```bash
# Check if Python is installed
python --version

# Should show: Python 3.8.x, 3.9.x, 3.10.x, or 3.11.x
```

**Don't have Python?**
- Windows: Download from [python.org](https://www.python.org/downloads/)
- Mac: `brew install python@3.11`
- Linux: `sudo apt install python3.11`

## Installation Steps

### Step 1: Install PyTorch

#### Option A: CPU Only (Recommended for Testing)
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

**Pros**:
- ✅ Works on any computer
- ✅ No NVIDIA GPU needed
- ✅ Smaller download
- ⚠️ Slower execution

#### Option B: CUDA (For NVIDIA GPUs)
```bash
# For CUDA 11.8
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# For CUDA 12.1
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
```

**Pros**:
- ✅ Fast GPU acceleration
- ✅ Production ready
- ⚠️ Requires NVIDIA GPU
- ⚠️ Larger download

**Check your CUDA version**:
```bash
nvidia-smi
```

### Step 2: Install ComfyUI Dependencies
```bash
cd ComfyUI-master
pip install -r requirements.txt
```

This installs:
- Pillow (image processing)
- numpy (numerical operations)
- safetensors (model loading)
- And other required packages

### Step 3: Verify Installation
```bash
# Test PyTorch
python -c "import torch; print('PyTorch:', torch.__version__); print('CUDA available:', torch.cuda.is_available())"

# Test other dependencies
python -c "import PIL; import numpy; print('Dependencies OK')"
```

**Expected output**:
```
PyTorch: 2.x.x
CUDA available: True  (or False if CPU only)
Dependencies OK
```

## Quick Install Script

### Windows (PowerShell)
```powershell
# CPU version
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
cd ComfyUI-master
pip install -r requirements.txt
cd ..
npm start
```

### Mac/Linux (Bash)
```bash
# CPU version
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
cd ComfyUI-master
pip install -r requirements.txt
cd ..
npm start
```

## Troubleshooting

### "pip not found"
```bash
# Try python -m pip instead
python -m pip install torch torchvision
```

### "Permission denied"
```bash
# Use --user flag
pip install --user torch torchvision
```

### "Requirements file not found"
```bash
# Make sure you're in the right directory
cd ComfyUI-master
ls requirements.txt  # Should exist
```

### Import errors after installation
```bash
# Reinstall dependencies
pip install --force-reinstall -r requirements.txt
```

## What Gets Installed

### Core Dependencies
- **torch** (~2GB CPU, ~4GB CUDA) - PyTorch deep learning framework
- **torchvision** (~100MB) - Image processing utilities
- **Pillow** (~10MB) - Image manipulation
- **numpy** (~20MB) - Numerical operations
- **safetensors** (~5MB) - Safe model loading

### Optional Dependencies
- **opencv-python** - Video processing
- **scipy** - Scientific computing
- **tqdm** - Progress bars
- **psutil** - System monitoring

## Disk Space Requirements

### Minimum
- PyTorch CPU: ~2GB
- Dependencies: ~500MB
- **Total: ~2.5GB**

### With CUDA
- PyTorch CUDA: ~4GB
- Dependencies: ~500MB
- **Total: ~4.5GB**

### With Models
- Base models: ~2-4GB each
- LoRAs: ~100-500MB each
- **Plan for 10-50GB** for a good model collection

## Testing Your Installation

### Test 1: Python Bridge
```bash
npm start
```

**Look for**:
```
Python bridge initialized
✓ Node manager initialized
```

### Test 2: Simple Workflow
1. Open app
2. Go to Workflow tab
3. Add CheckpointLoaderSimple node
4. Add SaveImage node
5. Click Execute

**Should work** (even without models, will show error but Python works)

### Test 3: Check Device
Look in console for:
```
Total VRAM 0 MB, total RAM 16384 MB  (CPU mode)
```
or
```
Total VRAM 8192 MB, total RAM 16384 MB  (GPU mode)
```

## Upgrading Later

### Switch from CPU to CUDA
```bash
# Uninstall CPU version
pip uninstall torch torchvision

# Install CUDA version
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# Restart app
npm start
```

### Update Dependencies
```bash
cd ComfyUI-master
pip install --upgrade -r requirements.txt
```

## Summary

### Quick Install (CPU)
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
cd ComfyUI-master
pip install -r requirements.txt
cd ..
npm start
```

### Quick Install (CUDA)
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
cd ComfyUI-master
pip install -r requirements.txt
cd ..
npm start
```

### Verify
```bash
python -c "import torch; print('PyTorch OK')"
npm start  # Should work!
```

**That's it! Your Python environment is ready!** 🎉

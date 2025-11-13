# Python Setup for PromptForge

## Quick Start

### Automated Installation (Recommended)

**Windows:**
```cmd
install-python-deps.bat
```

**Mac/Linux:**
```bash
chmod +x install-python-deps.sh
./install-python-deps.sh
```

### Manual Installation

**CPU Only (Works on any system):**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
cd ComfyUI-master
pip install -r requirements.txt
```

**With CUDA 11.8 (NVIDIA GPU):**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
pip install -r requirements.txt
cd ComfyUI-master
pip install -r requirements.txt
```

**With CUDA 12.1 (Newer NVIDIA GPU):**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
pip install -r requirements.txt
cd ComfyUI-master
pip install -r requirements.txt
```

## Prerequisites

### Python Version
- **Required**: Python 3.8, 3.9, 3.10, or 3.11
- **Not recommended**: Python 3.12+ (some dependencies may not work)

**Check your Python version:**
```bash
python --version
```

### System Requirements

**Minimum:**
- RAM: 8GB
- Disk Space: 10GB
- CPU: Any modern processor

**Recommended:**
- RAM: 16GB+
- Disk Space: 50GB+ (for models)
- GPU: NVIDIA with 6GB+ VRAM
- CUDA: 11.8 or 12.1

## Installation Options

### Option 1: CPU Only

**Pros:**
- ✅ Works on any computer
- ✅ No GPU required
- ✅ Smaller download (~2GB)
- ✅ Easy setup

**Cons:**
- ⚠️ Slower execution (1-5 minutes per image)
- ⚠️ Uses system RAM

**Install:**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

### Option 2: CUDA (GPU Acceleration)

**Pros:**
- ✅ Fast execution (5-30 seconds per image)
- ✅ Uses GPU VRAM
- ✅ Production ready

**Cons:**
- ⚠️ Requires NVIDIA GPU
- ⚠️ Larger download (~4GB)
- ⚠️ Requires CUDA drivers

**Check CUDA version:**
```bash
nvidia-smi
```

**Install CUDA 11.8:**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
pip install -r requirements.txt
```

**Install CUDA 12.1:**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
pip install -r requirements.txt
```

## Verification

### Test PyTorch Installation
```bash
python -c "import torch; print('PyTorch:', torch.__version__); print('CUDA:', torch.cuda.is_available())"
```

**Expected output (CPU):**
```
PyTorch: 2.x.x
CUDA: False
```

**Expected output (CUDA):**
```
PyTorch: 2.x.x+cu118
CUDA: True
```

### Test Other Dependencies
```bash
python -c "import PIL; import numpy; import transformers; print('All dependencies OK')"
```

### Test PromptForge
```bash
npm start
```

**Look for:**
```
Python bridge initialized
ComfyUI modules loaded successfully
✓ Node manager initialized
```

## Troubleshooting

### "Python not found"

**Windows:**
1. Download Python from [python.org](https://www.python.org/downloads/)
2. During installation, check "Add Python to PATH"
3. Restart terminal

**Mac:**
```bash
brew install python@3.11
```

**Linux:**
```bash
sudo apt install python3.11 python3-pip
```

### "pip not found"

```bash
python -m ensurepip --upgrade
```

### "No module named 'torch'"

```bash
pip install torch torchvision torchaudio
```

### "CUDA not available" (but you have NVIDIA GPU)

1. **Check NVIDIA drivers:**
   ```bash
   nvidia-smi
   ```

2. **Install CUDA toolkit:**
   - Download from [NVIDIA CUDA Toolkit](https://developer.nvidia.com/cuda-downloads)

3. **Reinstall PyTorch with CUDA:**
   ```bash
   pip uninstall torch torchvision torchaudio
   pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
   ```

### "Out of memory" errors

**For CPU:**
- Close other applications
- Reduce batch size
- Use smaller models

**For GPU:**
- Reduce image resolution
- Use lower precision (fp16)
- Clear VRAM: restart app

### Import errors

```bash
# Reinstall all dependencies
pip install --force-reinstall -r requirements.txt
```

### Version conflicts

```bash
# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # Mac/Linux
venv\Scripts\activate     # Windows

# Install in clean environment
pip install -r requirements.txt
```

## Virtual Environment (Recommended)

### Why Use Virtual Environment?
- ✅ Isolates dependencies
- ✅ Prevents conflicts
- ✅ Easy to reset
- ✅ Multiple Python versions

### Create Virtual Environment

**Windows:**
```cmd
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

**Mac/Linux:**
```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Deactivate
```bash
deactivate
```

## Updating Dependencies

### Update All
```bash
pip install --upgrade -r requirements.txt
```

### Update Specific Package
```bash
pip install --upgrade torch
```

### Check Outdated Packages
```bash
pip list --outdated
```

## Disk Space Management

### Check Installation Size
```bash
pip list --format=freeze | wc -l  # Number of packages
du -sh venv/  # Virtual environment size
```

### Clean Cache
```bash
pip cache purge
```

### Uninstall Unused Packages
```bash
pip uninstall package-name
```

## Performance Tips

### CPU Mode
- Use smaller models
- Reduce image resolution
- Lower step count
- Enable CPU optimizations

### GPU Mode
- Use fp16 precision
- Enable xformers (if available)
- Batch processing
- Model offloading

## Security Notes

### Safe Installation
- ✅ Use official PyPI packages
- ✅ Verify package names
- ✅ Check package versions
- ✅ Use virtual environments

### Avoid
- ❌ Installing from unknown sources
- ❌ Running as administrator/root
- ❌ Disabling security warnings

## Additional Resources

### Documentation
- [PyTorch Documentation](https://pytorch.org/docs/)
- [ComfyUI Documentation](https://github.com/comfyanonymous/ComfyUI)
- [Python Virtual Environments](https://docs.python.org/3/tutorial/venv.html)

### Support
- Check `INSTALL_PYTHON_DEPENDENCIES.md` for detailed instructions
- See `PYTHON_USAGE_EXPLAINED.md` for architecture details
- Review `TROUBLESHOOTING.md` for common issues

## Summary

### Quick Commands

**Install (CPU):**
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

**Install (CUDA):**
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip install -r requirements.txt
```

**Verify:**
```bash
python -c "import torch; print(torch.__version__)"
```

**Run:**
```bash
npm start
```

**That's it!** Your Python environment is ready for PromptForge! 🎉

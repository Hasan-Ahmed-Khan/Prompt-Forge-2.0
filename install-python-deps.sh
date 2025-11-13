#!/bin/bash
# PromptForge Python Dependencies Installation Script
# This script helps you install Python dependencies for PromptForge

set -e  # Exit on error

echo "=========================================="
echo "PromptForge Python Dependencies Installer"
echo "=========================================="
echo ""

# Check Python version
echo "Checking Python version..."
if ! command -v python &> /dev/null; then
    if ! command -v python3 &> /dev/null; then
        echo "❌ Error: Python not found!"
        echo "Please install Python 3.8-3.11 from https://www.python.org/"
        exit 1
    fi
    PYTHON_CMD=python3
else
    PYTHON_CMD=python
fi

PYTHON_VERSION=$($PYTHON_CMD --version 2>&1 | awk '{print $2}')
echo "✓ Found Python $PYTHON_VERSION"

# Check pip
echo "Checking pip..."
if ! $PYTHON_CMD -m pip --version &> /dev/null; then
    echo "❌ Error: pip not found!"
    echo "Please install pip: $PYTHON_CMD -m ensurepip --upgrade"
    exit 1
fi
echo "✓ pip is available"
echo ""

# Ask user for installation type
echo "Choose installation type:"
echo "1) CPU Only (works on any system, slower)"
echo "2) CUDA 11.8 (for NVIDIA GPUs)"
echo "3) CUDA 12.1 (for newer NVIDIA GPUs)"
echo "4) Skip PyTorch (already installed)"
echo ""
read -p "Enter choice [1-4]: " choice

case $choice in
    1)
        echo ""
        echo "Installing PyTorch (CPU)..."
        $PYTHON_CMD -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
        ;;
    2)
        echo ""
        echo "Installing PyTorch (CUDA 11.8)..."
        $PYTHON_CMD -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
        ;;
    3)
        echo ""
        echo "Installing PyTorch (CUDA 12.1)..."
        $PYTHON_CMD -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
        ;;
    4)
        echo ""
        echo "Skipping PyTorch installation..."
        ;;
    *)
        echo "Invalid choice. Exiting."
        exit 1
        ;;
esac

# Install other dependencies
echo ""
echo "Installing other dependencies..."
$PYTHON_CMD -m pip install -r requirements.txt

# Install ComfyUI dependencies
echo ""
echo "Installing ComfyUI dependencies..."
if [ -d "ComfyUI-master" ]; then
    cd ComfyUI-master
    $PYTHON_CMD -m pip install -r requirements.txt
    cd ..
    echo "✓ ComfyUI dependencies installed"
else
    echo "⚠ Warning: ComfyUI-master directory not found"
    echo "  Some features may not work without ComfyUI"
fi

# Verify installation
echo ""
echo "Verifying installation..."
$PYTHON_CMD -c "import torch; print('✓ PyTorch:', torch.__version__); print('✓ CUDA available:', torch.cuda.is_available())" 2>/dev/null || echo "⚠ PyTorch verification failed"
$PYTHON_CMD -c "import PIL; print('✓ Pillow installed')" 2>/dev/null || echo "⚠ Pillow verification failed"
$PYTHON_CMD -c "import numpy; print('✓ NumPy installed')" 2>/dev/null || echo "⚠ NumPy verification failed"

echo ""
echo "=========================================="
echo "✓ Installation complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Start the app: npm start"
echo "2. Go to Workflow tab"
echo "3. Start creating workflows!"
echo ""
echo "If you encounter issues:"
echo "- Check the console for errors"
echo "- See INSTALL_PYTHON_DEPENDENCIES.md for troubleshooting"
echo "- Try: pip install --upgrade -r requirements.txt"
echo ""

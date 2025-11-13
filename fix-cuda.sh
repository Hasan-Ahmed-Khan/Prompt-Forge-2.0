#!/bin/bash
echo "Reinstalling PyTorch with CUDA support..."
echo ""

# Uninstall current PyTorch
echo "Uninstalling current PyTorch..."
pip uninstall -y torch torchvision torchaudio

# Install PyTorch with CUDA 11.8 (compatible with GTX 3050)
echo ""
echo "Installing PyTorch with CUDA 11.8..."
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118

# Verify installation
echo ""
echo "Verifying CUDA installation..."
python -c "import torch; print('PyTorch version:', torch.__version__); print('CUDA available:', torch.cuda.is_available()); print('CUDA version:', torch.version.cuda if torch.cuda.is_available() else 'N/A')"

echo ""
echo "Done! Restart your app."

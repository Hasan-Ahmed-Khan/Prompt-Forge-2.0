#!/bin/bash
# Post-installation script for Linux

set -e

echo "Running PromptForge post-installation setup..."

# Get the installation directory
INSTALL_DIR="/opt/PromptForge"
USER_HOME="$HOME"

# Create user data directories
mkdir -p "$USER_HOME/.config/promptforge"
mkdir -p "$USER_HOME/.local/share/promptforge/models"
mkdir -p "$USER_HOME/.local/share/promptforge/workflows"
mkdir -p "$USER_HOME/.local/share/promptforge/output"
mkdir -p "$USER_HOME/.local/share/promptforge/cache"

# Set proper permissions
chmod -R 755 "$USER_HOME/.config/promptforge"
chmod -R 755 "$USER_HOME/.local/share/promptforge"

# Create symbolic links for easy access
if [ ! -L "$USER_HOME/PromptForge" ]; then
  ln -s "$USER_HOME/.local/share/promptforge" "$USER_HOME/PromptForge"
fi

# Check for Python 3
if ! command -v python3 &> /dev/null; then
  echo "Warning: Python 3 is not installed. Please install Python 3.8 or higher."
  echo "On Ubuntu/Debian: sudo apt install python3 python3-pip python3-venv"
  echo "On Fedora/RHEL: sudo dnf install python3 python3-pip"
fi

# Check for NVIDIA drivers (optional)
if command -v nvidia-smi &> /dev/null; then
  echo "NVIDIA GPU detected:"
  nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader
else
  echo "No NVIDIA GPU detected. CPU-only mode will be used."
fi

# Update desktop database
if command -v update-desktop-database &> /dev/null; then
  update-desktop-database "$USER_HOME/.local/share/applications" 2>/dev/null || true
fi

# Update MIME database
if command -v update-mime-database &> /dev/null; then
  update-mime-database "$USER_HOME/.local/share/mime" 2>/dev/null || true
fi

echo "PromptForge installation completed successfully!"
echo "You can now launch PromptForge from your application menu."

exit 0

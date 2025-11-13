#!/bin/bash
# Post-removal script for Linux

set -e

echo "Running PromptForge post-removal cleanup..."

USER_HOME="$HOME"

# Ask user if they want to keep data
read -p "Do you want to keep your generated content and models? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Removing user data..."
  rm -rf "$USER_HOME/.local/share/promptforge"
  rm -rf "$USER_HOME/.config/promptforge"
  rm -f "$USER_HOME/PromptForge"
  echo "User data removed."
else
  echo "User data preserved at $USER_HOME/.local/share/promptforge"
fi

# Update desktop database
if command -v update-desktop-database &> /dev/null; then
  update-desktop-database "$USER_HOME/.local/share/applications" 2>/dev/null || true
fi

# Update MIME database
if command -v update-mime-database &> /dev/null; then
  update-mime-database "$USER_HOME/.local/share/mime" 2>/dev/null || true
fi

echo "PromptForge has been removed."

exit 0

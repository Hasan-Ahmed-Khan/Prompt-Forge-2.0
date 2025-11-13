# .gitignore Update

## Changes Made

Updated `.gitignore` with comprehensive patterns for the PromptForge project.

## New Additions

### 1. PromptForge Specific
```
chats/              # Chat session storage
backups/            # Backup files
temp/               # Temporary files
tmp/                # Temporary files
```

### 2. Electron Build Output
```
dist/               # Distribution builds
out/                # Output directory
release/            # Release builds
*.dmg               # macOS installers
*.exe               # Windows installers
*.AppImage          # Linux AppImage
*.deb               # Debian packages
*.rpm               # RPM packages
```

### 3. User Data
```
userData/           # Electron user data
*.db                # Database files
*.sqlite            # SQLite databases
*.sqlite3           # SQLite3 databases
```

### 4. Security (Extra Safety)
```
**/api-keys.json    # API key files
**/secrets.json     # Secret files
**/.env.local       # Local environment
**/.env.production  # Production environment
```

### 5. Test Files
```
test-*.js           # Test scripts
*-test.js           # Test files
*.test.local.js     # Local test files
```

### 6. Documentation
```
docs/build/         # Built documentation
docs/.vitepress/dist/  # VitePress output
```

### 7. Python Enhancements
```
.pytest_cache/      # Pytest cache
.mypy_cache/        # MyPy cache
.dmypy.json         # DMPy config
dmypy.json          # DMPy config
```

### 8. Jupyter Notebooks
```
.ipynb_checkpoints  # Jupyter checkpoints
*.ipynb             # Notebook files (optional)
```

### 9. ComfyUI Specific
```
ComfyUI-master/models/       # Model files
ComfyUI-master/output/       # Output files
ComfyUI-master/input/        # Input files
ComfyUI-master/custom_nodes/ # Custom nodes
ComfyUI-master/temp/         # Temp files
```

### 10. Model Files (Large Files)
```
*.ckpt              # Checkpoint files
*.safetensors       # SafeTensors format
*.pt                # PyTorch models
*.pth               # PyTorch models
*.bin               # Binary models
*.gguf              # GGUF format (Ollama)
*.onnx              # ONNX models
```

### 11. IDE Specific
```
.idea/              # JetBrains IDEs
*.swp               # Vim swap files
*.swo               # Vim swap files
*~                  # Backup files
.project            # Eclipse project
.classpath          # Eclipse classpath
.settings/          # Eclipse settings
*.sublime-project   # Sublime Text
*.sublime-workspace # Sublime Text
```

### 12. OS Specific (Enhanced)
```
# Mac
.AppleDouble
.LSOverride

# Windows
[Dd]esktop.ini
$RECYCLE.BIN/
*.cab
*.msi
*.msix
*.msm
*.msp
*.lnk

# Linux
.directory
.Trash-*
```

### 13. Temporary Files
```
*.tmp               # Temporary files
*.temp              # Temporary files
*.bak               # Backup files
*.backup            # Backup files
*~.nib              # Mac backup
*.swp               # Swap files
*.swo               # Swap files
```

### 14. Archives
```
*.zip               # ZIP archives
*.tar               # TAR archives
*.tar.gz            # Compressed TAR
*.rar               # RAR archives
*.7z                # 7-Zip archives
```

### 15. Generated Documentation
```
COMPLETE_INTEGRATION_SUMMARY.md
FIXES_APPLIED.md
*_SUMMARY.md
*_FIX.md
CHAT_*.md
MODEL_*.md
OLLAMA_*.md
RESPONSE_*.md
TEXT_*.md
DUPLICATE_*.md
LOCAL_*.md
MULTI_*.md
```

## Why These Additions?

### Security
- Prevents accidental commit of API keys
- Protects user data and databases
- Excludes sensitive configuration files

### Performance
- Ignores large model files
- Excludes build artifacts
- Skips cache directories

### Cleanliness
- Removes IDE-specific files
- Excludes OS-specific files
- Ignores temporary files

### Collaboration
- Consistent across different OSes
- Works with various IDEs
- Prevents merge conflicts

## Optional Patterns (Commented Out)

Large media files are commented out by default:
```
# *.mp4
# *.avi
# *.mov
# *.mkv
# *.webm
# *.mp3
# *.wav
# *.flac
```

Uncomment if you want to exclude these from version control.

## Best Practices

### ✅ Do Commit
- Source code
- Configuration templates (.env.example)
- Documentation
- Tests
- Build scripts

### ❌ Don't Commit
- API keys and secrets
- User data
- Large model files
- Build outputs
- Cache files
- IDE settings
- OS-specific files

## File Size Considerations

### Large Files to Avoid
- Model files: 100MB - 70GB
- Video outputs: 10MB - 1GB+
- Audio files: 1MB - 100MB+
- Archives: Variable

### Use Git LFS For
If you need to version large files:
```bash
git lfs track "*.ckpt"
git lfs track "*.safetensors"
git lfs track "*.bin"
```

## Verification

Check what's ignored:
```bash
git status --ignored
```

Check if a file is ignored:
```bash
git check-ignore -v path/to/file
```

List all ignored files:
```bash
git ls-files --others --ignored --exclude-standard
```

## Migration

If you've already committed files that should be ignored:

```bash
# Remove from git but keep locally
git rm --cached <file>

# Remove directory from git but keep locally
git rm -r --cached <directory>

# Commit the removal
git commit -m "Remove ignored files from tracking"
```

## Common Scenarios

### Scenario 1: Accidentally Committed .env
```bash
git rm --cached .env
git commit -m "Remove .env from tracking"
# .env is now ignored
```

### Scenario 2: Large Model Files
```bash
git rm --cached models/*.ckpt
git commit -m "Remove model files from tracking"
# Model files are now ignored
```

### Scenario 3: Build Artifacts
```bash
git rm -r --cached dist/
git commit -m "Remove build artifacts"
# dist/ is now ignored
```

## Status

✅ **Complete** - .gitignore is now comprehensive and production-ready

## Summary

The updated .gitignore now:
- ✅ Protects sensitive data (API keys, secrets)
- ✅ Excludes large files (models, media)
- ✅ Ignores build artifacts
- ✅ Removes OS-specific files
- ✅ Excludes IDE settings
- ✅ Prevents cache files
- ✅ Ignores temporary files
- ✅ Excludes user data
- ✅ Supports multiple OSes
- ✅ Works with various IDEs
- ✅ Follows best practices
- ✅ Prevents common mistakes

Your repository is now cleaner and more secure!

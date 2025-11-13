# Build Configuration

This directory contains all configuration files needed for building and distributing PromptForge across multiple platforms.

## Files

### `electron-builder.config.js`
Main configuration file for electron-builder. Defines:
- Application metadata
- Platform-specific build settings
- File inclusion/exclusion patterns
- Code signing configuration
- Update server configuration

### `installer.nsh`
NSIS (Nullsoft Scriptable Install System) script for Windows installer. Handles:
- File associations (.promptforge)
- URL protocol handler (promptforge://)
- Registry entries
- Environment variables
- Post-installation tasks

### `entitlements.mac.plist`
macOS entitlements file for hardened runtime. Grants permissions for:
- JIT compilation
- Network access
- File system access
- Camera and microphone
- Dynamic library loading

### `linux-after-install.sh`
Post-installation script for Linux packages. Performs:
- User directory creation
- Permission setup
- Symbolic link creation
- Desktop database updates
- Hardware detection

### `linux-after-remove.sh`
Post-removal script for Linux packages. Handles:
- Optional user data cleanup
- Desktop database updates
- Symbolic link removal

### `bundle-python.js`
Python environment bundling script. Creates:
- Isolated virtual environment
- PyTorch installation (with CUDA)
- ML dependencies
- Environment metadata
- Optimized package structure

### `requirements.txt`
Python package requirements for the bundled environment.

## Usage

### Building for All Platforms

```bash
# Prepare Python environment
npm run build:python

# Build for all platforms
npm run build:all
```

### Platform-Specific Builds

```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

## Configuration

### Customizing Build Settings

Edit `electron-builder.config.js` to customize:

```javascript
module.exports = {
  appId: 'com.yourcompany.app',
  productName: 'YourApp',
  // ... other settings
};
```

### Code Signing

#### Windows
Set environment variables:
```bash
set CSC_LINK=path\to\certificate.pfx
set CSC_KEY_PASSWORD=your_password
```

#### macOS
Set environment variables:
```bash
export CSC_LINK=path/to/certificate.p12
export CSC_KEY_PASSWORD=your_password
export APPLE_ID=your@email.com
export APPLE_ID_PASSWORD=app-specific-password
```

### Update Server

Configure in `electron-builder.config.js`:

```javascript
publish: {
  provider: 'github',
  owner: 'your-org',
  repo: 'your-repo',
  releaseType: 'release'
}
```

## Python Environment

### Customizing Python Packages

Edit `requirements.txt` to add/remove packages:

```txt
# Core ML frameworks
torch>=2.1.0
diffusers>=0.25.0

# Your custom packages
your-package>=1.0.0
```

### Manual Python Bundling

```bash
node build-config/bundle-python.js
```

This creates `python-env/` directory with:
- Virtual environment
- All required packages
- Environment metadata
- Optimized structure

## Platform-Specific Notes

### Windows

**Requirements:**
- Visual Studio Build Tools
- Windows SDK

**Output:**
- NSIS installer (.exe)
- Portable executable (.exe)

**Features:**
- Registry integration
- File associations
- Start menu shortcuts
- Desktop shortcuts

### macOS

**Requirements:**
- Xcode Command Line Tools
- Apple Developer account (for signing)

**Output:**
- DMG installer
- ZIP archive

**Features:**
- Code signing
- Notarization
- Universal binaries (Intel + Apple Silicon)
- Hardened runtime

### Linux

**Requirements:**
- Build essentials
- Required libraries (libnotify, libappindicator, etc.)

**Output:**
- AppImage (portable)
- Debian package (.deb)
- RPM package
- Snap package

**Features:**
- Desktop integration
- MIME type associations
- Post-install scripts
- Multiple package formats

## Troubleshooting

### Build Fails

**Python bundling fails:**
```bash
# Check Python installation
python --version

# Manually create environment
python -m venv python-env
```

**Native modules fail:**
```bash
# Rebuild native modules
npm run postinstall
```

**Electron builder fails:**
```bash
# Clear cache
rm -rf dist/
rm -rf build/

# Rebuild
npm run build
```

### Code Signing Issues

**Windows:**
- Verify certificate is valid
- Check password is correct
- Ensure certificate is not expired

**macOS:**
- Verify Apple Developer account
- Check certificate is installed in Keychain
- Ensure provisioning profile is valid

### Python Environment Issues

**Missing packages:**
```bash
# Reinstall packages
cd python-env
./bin/pip install -r ../build-config/requirements.txt
```

**CUDA not detected:**
- Verify NVIDIA drivers are installed
- Check CUDA toolkit version
- Try CPU-only PyTorch build

## Best Practices

### Before Building

1. Update version in `package.json`
2. Test on clean system
3. Verify all dependencies are installed
4. Check code signing certificates
5. Review build configuration

### After Building

1. Test installers on clean systems
2. Verify file associations work
3. Test update mechanism
4. Check application runs correctly
5. Verify all features work

### Security

1. Always sign releases
2. Use secure certificate storage
3. Verify update signatures
4. Keep certificates private
5. Rotate certificates regularly

## Resources

- [Electron Builder Documentation](https://www.electron.build/)
- [NSIS Documentation](https://nsis.sourceforge.io/Docs/)
- [macOS Code Signing](https://developer.apple.com/support/code-signing/)
- [Linux Packaging Guide](https://www.electron.build/configuration/linux)

## Support

For build-related issues:
- Check [GitHub Issues](https://github.com/promptforge/promptforge/issues)
- Join [Discord Community](https://discord.gg/promptforge)
- Read [Documentation](https://docs.promptforge.com)

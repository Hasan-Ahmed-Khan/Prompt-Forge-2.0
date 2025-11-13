# Quick Start: Building and Distributing PromptForge

## Prerequisites

### Required Software
- Node.js 18+ and npm
- Python 3.11+
- Git

### Platform-Specific Requirements

**Windows:**
- Visual Studio Build Tools (for native modules)
- Windows SDK

**macOS:**
- Xcode Command Line Tools
- Apple Developer account (for code signing)

**Linux:**
- Build essentials (`build-essential` on Ubuntu)
- Required libraries: `libnotify`, `libappindicator`, `libxtst`, `libnss3`

## Installation

```bash
# Clone repository
git clone https://github.com/promptforge/promptforge.git
cd promptforge

# Install dependencies
npm install

# Bundle Python environment (required for distribution)
npm run build:python
```

## Development

```bash
# Start development server
npm run dev

# This runs:
# - Vite dev server (React frontend)
# - Electron in development mode
```

## Building for Distribution

### 1. Prepare Python Environment

```bash
# Bundle Python with all ML dependencies
npm run build:python

# This creates python-env/ directory with:
# - Virtual environment
# - PyTorch (with CUDA if available)
# - Diffusers, Transformers, etc.
```

### 2. Build Application

```bash
# Build for current platform
npm run build

# Or build for specific platform
npm run build:win      # Windows
npm run build:mac      # macOS
npm run build:linux    # Linux

# Or build for all platforms
npm run build:all
```

### 3. Find Build Artifacts

Built installers are in the `dist/` directory:

**Windows:**
- `PromptForge-{version}-x64-Setup.exe`
- `PromptForge-{version}-x64-Portable.exe`

**macOS:**
- `PromptForge-{version}-x64.dmg`
- `PromptForge-{version}-arm64.dmg`
- `PromptForge-{version}-universal.dmg`

**Linux:**
- `PromptForge-{version}-x64.AppImage`
- `PromptForge-{version}-x64.deb`
- `PromptForge-{version}-x64.rpm`

## Code Signing

### Windows

1. Obtain code signing certificate (.p12 or .pfx)
2. Set environment variables:
   ```bash
   set CSC_LINK=path\to\certificate.pfx
   set CSC_KEY_PASSWORD=your_password
   ```
3. Build: `npm run build:win`

### macOS

1. Enroll in Apple Developer Program
2. Create certificates in Xcode
3. Set environment variables:
   ```bash
   export CSC_LINK=path/to/certificate.p12
   export CSC_KEY_PASSWORD=your_password
   export APPLE_ID=your@email.com
   export APPLE_ID_PASSWORD=app-specific-password
   ```
4. Build: `npm run build:mac`

### Linux

Linux packages typically don't require code signing, but you can use GPG:

```bash
# Sign with GPG
gpg --detach-sign --armor dist/PromptForge-{version}-x64.AppImage
```

## Publishing Updates

### 1. Update Version

```bash
# Update version in package.json
npm version patch  # or minor, or major
```

### 2. Build Release

```bash
npm run build:all
```

### 3. Create GitHub Release

1. Go to GitHub repository
2. Create new release with version tag (e.g., `v1.0.1`)
3. Upload build artifacts from `dist/` directory
4. Publish release

### 4. Auto-Updater Configuration

The auto-updater is configured to check GitHub releases:

```javascript
// In build-config/electron-builder.config.js
publish: {
  provider: 'github',
  owner: 'promptforge',
  repo: 'promptforge',
  releaseType: 'release'
}
```

Users will automatically receive update notifications.

## Testing Builds

### Test Installation

1. **Windows**: Run the installer, verify shortcuts, file associations
2. **macOS**: Open DMG, drag to Applications, verify it runs
3. **Linux**: Install package, verify desktop entry, run from menu

### Test Updates

1. Build and install version 1.0.0
2. Create GitHub release 1.0.1
3. Run application, check for updates
4. Verify download and installation

### Test Help System

1. Open application
2. Click Help button
3. Test all tabs (Overview, Tutorials, FAQ, Community)
4. Start a guided tour
5. Verify tooltips on hover

## Troubleshooting

### Build Fails

**Python bundling fails:**
```bash
# Ensure Python is in PATH
python --version

# Manually create virtual environment
python -m venv python-env
```

**Native module compilation fails:**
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

### Update Issues

**Updates not detected:**
- Verify GitHub release is published (not draft)
- Check release tag format (must be `v1.0.0`)
- Verify artifacts are uploaded

**Download fails:**
- Check network connectivity
- Verify GitHub API access
- Check available disk space

### Help System Issues

**Tours not working:**
- Verify element IDs match tour targets
- Check console for errors
- Ensure elements are visible

**Tooltips not showing:**
- Verify element IDs are registered
- Check tooltip delay setting
- Ensure elements are interactive

## Best Practices

### Before Release

- [ ] Update version number
- [ ] Update CHANGELOG.md
- [ ] Test on clean systems
- [ ] Verify all features work
- [ ] Check for console errors
- [ ] Test update process
- [ ] Verify code signing
- [ ] Test help system

### Release Checklist

- [ ] Build for all platforms
- [ ] Sign all builds
- [ ] Create GitHub release
- [ ] Upload all artifacts
- [ ] Write release notes
- [ ] Test auto-updater
- [ ] Announce release

### Post-Release

- [ ] Monitor for issues
- [ ] Respond to user feedback
- [ ] Track update adoption
- [ ] Plan next release

## Resources

- [Electron Builder Documentation](https://www.electron.build/)
- [electron-updater Documentation](https://www.electron.build/auto-update)
- [Code Signing Guide](https://www.electron.build/code-signing)
- [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github)

## Support

- **Discord**: https://discord.gg/promptforge
- **GitHub Issues**: https://github.com/promptforge/promptforge/issues
- **Documentation**: https://docs.promptforge.com
- **Email**: support@promptforge.com

# Auto-Updater System

This document describes the auto-updater system implementation for PromptForge.

## Overview

The auto-updater system provides:
- Automatic update checks
- Secure update downloads with signature verification
- Incremental updates to minimize download sizes
- Rollback functionality for failed updates
- User-friendly update notifications
- Backup and restore capabilities

## Architecture

### Components

1. **AutoUpdaterService** (`src/main/services/autoUpdater.js`)
   - Main service handling update logic
   - Manages update checks, downloads, and installations
   - Provides backup and restore functionality

2. **Update IPC Handlers** (`src/main/ipc/updateHandlers.js`)
   - IPC communication between main and renderer processes
   - Exposes update functions to the UI

3. **UpdateService** (`src/renderer/services/updateService.js`)
   - Client-side service for update operations
   - Event-based communication with main process

4. **UpdateNotification** (`src/renderer/components/UpdateNotification.jsx`)
   - UI component for update notifications
   - Displays update progress and actions

## Features

### Automatic Update Checks

The system automatically checks for updates at configurable intervals (default: 24 hours).

```javascript
// Start automatic checks
await updateService.startAutoCheck(24); // Check every 24 hours

// Stop automatic checks
await updateService.stopAutoCheck();
```

### Manual Update Checks

Users can manually check for updates:

```javascript
// Check for updates (user-initiated)
await updateService.checkForUpdates(true);
```

### Update Download

When an update is available, users can download it:

```javascript
// Download update
await updateService.downloadUpdate();
```

### Update Installation

After download, users can install the update:

```javascript
// Install and restart
await updateService.installUpdate();
```

### Version Skipping

Users can skip specific versions:

```javascript
// Skip version
await updateService.skipVersion('1.2.0');
```

### Backup and Restore

The system creates backups before updates:

```javascript
// Create backup
const result = await updateService.createBackup();
console.log('Backup created at:', result.backupPath);

// Restore from backup
await updateService.restoreBackup(backupPath);

// Cleanup old backups (keep 5 most recent)
await updateService.cleanupBackups(5);
```

## Configuration

### Update Feed

The update feed is configured in `build-config/electron-builder.config.js`:

```javascript
publish: {
  provider: 'github',
  owner: 'promptforge',
  repo: 'promptforge',
  releaseType: 'release'
}
```

### Auto-Updater Settings

Settings are configured in `src/main/services/autoUpdater.js`:

```javascript
// Allow prerelease versions (development only)
autoUpdater.allowPrerelease = app.isPackaged ? false : true;

// Auto-download updates
autoUpdater.autoDownload = false;

// Auto-install on app quit
autoUpdater.autoInstallOnAppQuit = true;
```

## Update Process

### 1. Check for Updates

```mermaid
sequenceDiagram
    participant UI
    participant Renderer
    participant Main
    participant GitHub
    
    UI->>Renderer: Check for updates
    Renderer->>Main: IPC: update:check
    Main->>GitHub: Check releases
    GitHub-->>Main: Release info
    Main-->>Renderer: Update available
    Renderer-->>UI: Show notification
```

### 2. Download Update

```mermaid
sequenceDiagram
    participant UI
    participant Renderer
    participant Main
    participant GitHub
    
    UI->>Renderer: Download update
    Renderer->>Main: IPC: update:download
    Main->>GitHub: Download release
    loop Progress
        GitHub-->>Main: Download progress
        Main-->>Renderer: Progress event
        Renderer-->>UI: Update progress bar
    end
    GitHub-->>Main: Download complete
    Main-->>Renderer: Update downloaded
    Renderer-->>UI: Show install prompt
```

### 3. Install Update

```mermaid
sequenceDiagram
    participant UI
    participant Renderer
    participant Main
    participant System
    
    UI->>Renderer: Install update
    Renderer->>Main: IPC: update:install
    Main->>Main: Create backup
    Main->>System: Quit and install
    System->>System: Install update
    System->>System: Restart app
```

## Security

### Signature Verification

Updates are verified using electron-updater's built-in signature verification:

- **Windows**: Authenticode signature verification
- **macOS**: Code signing verification
- **Linux**: GPG signature verification (optional)

### Additional Verification

The system provides additional SHA-256 hash verification:

```javascript
// Verify update signature
const isValid = await autoUpdater.verifyUpdateSignature(filePath, signature);
```

## Error Handling

### Update Errors

The system handles various error scenarios:

1. **Network Errors**: Retry with exponential backoff
2. **Download Errors**: Resume interrupted downloads
3. **Installation Errors**: Restore from backup
4. **Verification Errors**: Reject invalid updates

### Rollback

If an update fails, the system can restore from backup:

```javascript
try {
  await updateService.installUpdate();
} catch (error) {
  console.error('Update failed:', error);
  await updateService.restoreBackup(lastBackupPath);
}
```

## Events

The auto-updater emits the following events:

- `update-checking`: Update check started
- `update-available`: Update is available
- `update-not-available`: No update available
- `update-download-progress`: Download progress
- `update-downloaded`: Download complete
- `update-error`: Error occurred

### Event Handling

```javascript
// Listen for events
updateService.on('update-available', (info) => {
  console.log('Update available:', info.version);
});

updateService.on('update-download-progress', (progress) => {
  console.log('Download progress:', progress.percent);
});

updateService.on('update-downloaded', (info) => {
  console.log('Update downloaded:', info.version);
});
```

## Testing

### Development Mode

In development mode, the auto-updater allows:
- Prerelease versions
- Version downgrades
- Local update servers

### Testing Updates

1. Build the application:
   ```bash
   npm run build
   ```

2. Create a GitHub release with the built artifacts

3. Test the update process:
   ```bash
   npm start
   ```

## Deployment

### Creating Releases

1. Update version in `package.json`
2. Build installers:
   ```bash
   npm run build:all
   ```
3. Create GitHub release with built artifacts
4. Tag the release with version number

### Release Channels

- **Stable**: Production releases (default)
- **Beta**: Beta releases (opt-in)
- **Alpha**: Alpha releases (opt-in)

## Best Practices

1. **Always create backups** before installing updates
2. **Test updates** in development before releasing
3. **Provide clear release notes** for users
4. **Monitor update success rates** through analytics
5. **Keep old backups** for emergency rollbacks
6. **Sign all releases** with valid certificates
7. **Use semantic versioning** for version numbers

## Troubleshooting

### Update Check Fails

- Check network connectivity
- Verify GitHub API access
- Check update feed configuration

### Download Fails

- Check available disk space
- Verify download URL
- Check firewall settings

### Installation Fails

- Check file permissions
- Verify signature
- Restore from backup

### Rollback Required

```javascript
// List available backups
const backupDir = path.join(app.getPath('userData'), 'backups');
const backups = fs.readdirSync(backupDir);

// Restore from most recent backup
const latestBackup = backups[0];
await updateService.restoreBackup(path.join(backupDir, latestBackup));
```

## Future Enhancements

- [ ] Delta updates for smaller downloads
- [ ] Staged rollouts for gradual deployment
- [ ] A/B testing for updates
- [ ] Automatic rollback on crash detection
- [ ] Update analytics and telemetry
- [ ] Custom update channels
- [ ] Offline update packages

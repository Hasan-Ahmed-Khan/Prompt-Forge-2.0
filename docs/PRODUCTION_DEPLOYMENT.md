# Production Deployment Guide

## Overview

This guide covers the complete production deployment process for PromptForge, including infrastructure setup, monitoring, security hardening, and disaster recovery procedures.

## Table of Contents

1. [Infrastructure Setup](#infrastructure-setup)
2. [Deployment Process](#deployment-process)
3. [Monitoring and Logging](#monitoring-and-logging)
4. [Security Hardening](#security-hardening)
5. [Disaster Recovery](#disaster-recovery)
6. [Rollback Procedures](#rollback-procedures)

## Infrastructure Setup

### System Requirements

#### Minimum Requirements
- **OS**: Windows 10/11, macOS 10.15+, Ubuntu 20.04+
- **CPU**: 4 cores
- **RAM**: 8GB
- **Storage**: 20GB free space
- **GPU**: Optional (NVIDIA with 4GB+ VRAM for local inference)

#### Recommended Requirements
- **OS**: Windows 11, macOS 13+, Ubuntu 22.04+
- **CPU**: 8+ cores
- **RAM**: 16GB+
- **Storage**: 50GB+ SSD
- **GPU**: NVIDIA RTX 3060+ with 8GB+ VRAM

### Build Environment Setup

```bash
# Install Node.js 18+
node --version  # Should be 18.x or higher

# Install Python 3.10+
python --version  # Should be 3.10 or higher

# Install dependencies
npm install

# Rebuild native modules
npm run rebuild

# Run tests
npm run test:qa:critical
```

### Environment Configuration

Create production `.env` file:

```env
# Application
NODE_ENV=production
APP_VERSION=1.0.0
LOG_LEVEL=info

# Database
DB_PATH=./data/promptforge.db
DB_BACKUP_PATH=./data/backups

# Security
ENABLE_TELEMETRY=false
PRIVACY_MODE=true
SECURE_STORAGE=true

# Updates
AUTO_UPDATE_ENABLED=true
UPDATE_CHANNEL=stable
UPDATE_CHECK_INTERVAL=86400000

# Performance
MAX_CONCURRENT_GENERATIONS=2
CACHE_SIZE_MB=1024
MODEL_CACHE_PATH=./cache/models

# Cloud Services (Optional)
RUNPOD_API_KEY=
VASTAI_API_KEY=
HUGGINGFACE_TOKEN=
```

## Deployment Process

### Pre-Deployment Checklist

- [ ] All tests passing (`npm run test:qa`)
- [ ] Code coverage > 80%
- [ ] Security audit clean (`npm run security:audit`)
- [ ] Performance benchmarks within thresholds
- [ ] Accessibility compliance verified
- [ ] Documentation updated
- [ ] Release notes prepared
- [ ] Changelog updated

### Build Process

#### Windows Build

```bash
# Build for Windows
npm run build:win

# Output: dist/PromptForge-Setup-1.0.0.exe
```

#### macOS Build

```bash
# Build for macOS
npm run build:mac

# Output: dist/PromptForge-1.0.0.dmg
# Output: dist/PromptForge-1.0.0-mac.zip
```

#### Linux Build

```bash
# Build for Linux
npm run build:linux

# Output: dist/PromptForge-1.0.0.AppImage
# Output: dist/PromptForge-1.0.0.deb
```

### Code Signing

#### Windows

```bash
# Sign Windows executable
signtool sign /f certificate.pfx /p password /tr http://timestamp.digicert.com /td sha256 /fd sha256 dist/PromptForge-Setup-1.0.0.exe
```

#### macOS

```bash
# Sign macOS app
codesign --deep --force --verify --verbose --sign "Developer ID Application: Your Name" dist/mac/PromptForge.app

# Notarize
xcrun notarytool submit dist/PromptForge-1.0.0.dmg --apple-id your@email.com --password app-specific-password --team-id TEAMID
```

### Distribution

#### GitHub Releases

```bash
# Create release
gh release create v1.0.0 \
  dist/PromptForge-Setup-1.0.0.exe \
  dist/PromptForge-1.0.0.dmg \
  dist/PromptForge-1.0.0.AppImage \
  --title "PromptForge v1.0.0" \
  --notes-file RELEASE_NOTES.md
```

#### Update Server

Configure `electron-updater` in `build-config/electron-builder.config.js`:

```javascript
{
  publish: {
    provider: 'github',
    owner: 'your-org',
    repo: 'promptforge',
    releaseType: 'release'
  }
}
```

## Monitoring and Logging

### Application Logging

Logs are stored in:
- **Windows**: `%APPDATA%/PromptForge/logs`
- **macOS**: `~/Library/Logs/PromptForge`
- **Linux**: `~/.config/PromptForge/logs`

Log levels:
- `error`: Critical errors requiring immediate attention
- `warn`: Warning conditions
- `info`: Informational messages
- `debug`: Debug-level messages (development only)

### Error Tracking

Configure error tracking in `src/main/monitoring/errorTracking.js`:

```javascript
import log from 'electron-log';

export function setupErrorTracking() {
  // Log uncaught exceptions
  process.on('uncaughtException', (error) => {
    log.error('Uncaught Exception:', error);
    // Send to error tracking service if enabled
  });

  // Log unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    log.error('Unhandled Rejection:', reason);
  });
}
```

### Performance Monitoring

Monitor key metrics:
- Application startup time
- Memory usage
- GPU utilization
- Generation times
- API response times

### Health Checks

Implement health check endpoint:

```javascript
// src/main/server/health.js
export function setupHealthCheck(app) {
  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      version: app.getVersion(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString()
    });
  });
}
```

## Security Hardening

### Content Security Policy

Configure CSP in `src/main/main.js`:

```javascript
session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "connect-src 'self' https://api.huggingface.co https://api.openai.com"
      ].join('; ')
    }
  });
});
```

### Secure IPC Communication

```javascript
// src/main/ipc/secureHandler.js
import { ipcMain } from 'electron';
import { validateInput } from './validation';

export function setupSecureIPC() {
  ipcMain.handle('secure-action', async (event, data) => {
    // Validate input
    if (!validateInput(data)) {
      throw new Error('Invalid input');
    }

    // Verify sender
    if (!event.senderFrame.url.startsWith('file://')) {
      throw new Error('Unauthorized');
    }

    // Process request
    return processSecureAction(data);
  });
}
```

### API Key Storage

Use OS keychain for secure storage:

```javascript
// src/main/security/keychain.js
import keytar from 'keytar';

const SERVICE_NAME = 'PromptForge';

export async function storeAPIKey(service, key) {
  await keytar.setPassword(SERVICE_NAME, service, key);
}

export async function getAPIKey(service) {
  return await keytar.getPassword(SERVICE_NAME, service);
}

export async function deleteAPIKey(service) {
  await keytar.deletePassword(SERVICE_NAME, service);
}
```

### File System Permissions

Restrict file system access:

```javascript
// src/main/security/fileAccess.js
import path from 'path';
import { app } from 'electron';

const ALLOWED_PATHS = [
  app.getPath('userData'),
  app.getPath('temp'),
  path.join(app.getPath('home'), 'PromptForge')
];

export function isPathAllowed(filePath) {
  const normalized = path.normalize(filePath);
  return ALLOWED_PATHS.some(allowed => 
    normalized.startsWith(path.normalize(allowed))
  );
}
```

### Network Security

Configure secure HTTPS connections:

```javascript
// src/main/network/secure.js
import https from 'https';

export const secureAgent = new https.Agent({
  rejectUnauthorized: true,
  minVersion: 'TLSv1.2'
});
```

## Disaster Recovery

### Backup Strategy

#### Automatic Backups

```javascript
// src/main/backup/autoBackup.js
import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export class BackupManager {
  constructor() {
    this.backupPath = path.join(app.getPath('userData'), 'backups');
    this.maxBackups = 10;
  }

  async createBackup() {
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const backupName = `backup-${timestamp}`;
    const backupDir = path.join(this.backupPath, backupName);

    // Create backup directory
    fs.mkdirSync(backupDir, { recursive: true });

    // Backup database
    await this.backupDatabase(backupDir);

    // Backup workflows
    await this.backupWorkflows(backupDir);

    // Backup settings
    await this.backupSettings(backupDir);

    // Cleanup old backups
    await this.cleanupOldBackups();

    return backupDir;
  }

  async backupDatabase(backupDir) {
    const dbPath = path.join(app.getPath('userData'), 'promptforge.db');
    const backupDbPath = path.join(backupDir, 'promptforge.db');
    
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, backupDbPath);
    }
  }

  async backupWorkflows(backupDir) {
    const workflowsPath = path.join(app.getPath('userData'), 'workflows');
    const backupWorkflowsPath = path.join(backupDir, 'workflows');
    
    if (fs.existsSync(workflowsPath)) {
      fs.cpSync(workflowsPath, backupWorkflowsPath, { recursive: true });
    }
  }

  async backupSettings(backupDir) {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    const backupSettingsPath = path.join(backupDir, 'settings.json');
    
    if (fs.existsSync(settingsPath)) {
      fs.copyFileSync(settingsPath, backupSettingsPath);
    }
  }

  async cleanupOldBackups() {
    const backups = fs.readdirSync(this.backupPath)
      .filter(name => name.startsWith('backup-'))
      .sort()
      .reverse();

    // Keep only maxBackups most recent backups
    for (let i = this.maxBackups; i < backups.length; i++) {
      const oldBackup = path.join(this.backupPath, backups[i]);
      fs.rmSync(oldBackup, { recursive: true, force: true });
    }
  }

  async restoreBackup(backupName) {
    const backupDir = path.join(this.backupPath, backupName);
    
    if (!fs.existsSync(backupDir)) {
      throw new Error('Backup not found');
    }

    // Restore database
    await this.restoreDatabase(backupDir);

    // Restore workflows
    await this.restoreWorkflows(backupDir);

    // Restore settings
    await this.restoreSettings(backupDir);
  }

  async restoreDatabase(backupDir) {
    const backupDbPath = path.join(backupDir, 'promptforge.db');
    const dbPath = path.join(app.getPath('userData'), 'promptforge.db');
    
    if (fs.existsSync(backupDbPath)) {
      fs.copyFileSync(backupDbPath, dbPath);
    }
  }

  async restoreWorkflows(backupDir) {
    const backupWorkflowsPath = path.join(backupDir, 'workflows');
    const workflowsPath = path.join(app.getPath('userData'), 'workflows');
    
    if (fs.existsSync(backupWorkflowsPath)) {
      fs.cpSync(backupWorkflowsPath, workflowsPath, { recursive: true });
    }
  }

  async restoreSettings(backupDir) {
    const backupSettingsPath = path.join(backupDir, 'settings.json');
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    
    if (fs.existsSync(backupSettingsPath)) {
      fs.copyFileSync(backupSettingsPath, settingsPath);
    }
  }
}
```

#### Backup Schedule

- **Automatic**: Daily at 2 AM local time
- **Manual**: User-initiated via Settings
- **Pre-update**: Before each application update
- **Retention**: Keep last 10 backups

### Recovery Procedures

#### Application Crash Recovery

1. Application automatically restarts
2. Restore last known good state
3. Recover unsaved work from temp files
4. Log crash details for analysis

#### Data Corruption Recovery

1. Detect corruption on startup
2. Attempt automatic repair
3. If repair fails, restore from latest backup
4. Notify user of recovery actions

#### Complete System Recovery

1. Reinstall application
2. Restore from backup:
   ```bash
   # User initiates restore from Settings UI
   # Or manually copy backup files to userData directory
   ```

## Rollback Procedures

### Version Rollback

If issues are detected after deployment:

1. **Immediate Actions**
   - Pause auto-updates
   - Notify users via in-app message
   - Prepare rollback release

2. **Rollback Process**
   ```bash
   # Create rollback release
   gh release create v1.0.1-rollback \
     --title "PromptForge v1.0.0 (Rollback)" \
     --notes "Rolling back to stable version"
   
   # Users will auto-update to rollback version
   ```

3. **Post-Rollback**
   - Investigate root cause
   - Fix issues in development
   - Test thoroughly
   - Deploy fixed version

### Database Migration Rollback

If database migration fails:

```javascript
// src/main/database/migrations/rollback.js
export async function rollbackMigration(db, version) {
  const migration = migrations.find(m => m.version === version);
  
  if (migration && migration.down) {
    await migration.down(db);
    await db.run('UPDATE schema_version SET version = ?', version - 1);
  }
}
```

## Deployment Checklist

### Pre-Deployment

- [ ] Run full test suite
- [ ] Verify code coverage
- [ ] Run security audit
- [ ] Test on all platforms
- [ ] Update version numbers
- [ ] Update changelog
- [ ] Create release notes
- [ ] Build installers
- [ ] Sign binaries
- [ ] Test installers

### Deployment

- [ ] Create GitHub release
- [ ] Upload signed binaries
- [ ] Update documentation
- [ ] Notify users
- [ ] Monitor error rates
- [ ] Monitor performance metrics

### Post-Deployment

- [ ] Verify auto-updates working
- [ ] Monitor crash reports
- [ ] Check user feedback
- [ ] Monitor support requests
- [ ] Review analytics (if enabled)
- [ ] Document any issues

## Support and Maintenance

### Support Channels

- GitHub Issues: Bug reports and feature requests
- Discord: Community support
- Email: support@promptforge.ai

### Maintenance Schedule

- **Security Updates**: As needed (immediate)
- **Bug Fixes**: Weekly
- **Feature Updates**: Monthly
- **Major Releases**: Quarterly

### Monitoring Dashboard

Key metrics to monitor:
- Active users
- Crash rate
- Error rate
- Performance metrics
- Update adoption rate
- Support ticket volume

## Emergency Contacts

- **Technical Lead**: [Contact Info]
- **DevOps**: [Contact Info]
- **Security**: [Contact Info]
- **Support**: [Contact Info]

## Additional Resources

- [CI/CD Pipeline Documentation](./CI_CD_PIPELINE.md)
- [Security Guidelines](./SECURITY.md)
- [Database Management](./DATABASE_MANAGEMENT.md)
- [Logging and Monitoring](./LOGGING_AND_MONITORING.md)

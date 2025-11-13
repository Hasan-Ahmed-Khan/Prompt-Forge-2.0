# Disaster Recovery Plan

## Overview

This document outlines the disaster recovery procedures for PromptForge, including backup strategies, recovery procedures, and business continuity plans.

## Table of Contents

1. [Backup Strategy](#backup-strategy)
2. [Recovery Procedures](#recovery-procedures)
3. [Data Loss Scenarios](#data-loss-scenarios)
4. [System Failure Scenarios](#system-failure-scenarios)
5. [Testing and Validation](#testing-and-validation)

## Backup Strategy

### Automatic Backups

#### Schedule
- **Frequency**: Daily at 2 AM local time
- **Retention**: Last 10 backups
- **Location**: `%APPDATA%/PromptForge/backups` (Windows), `~/Library/Application Support/PromptForge/backups` (macOS), `~/.config/PromptForge/backups` (Linux)

#### What Gets Backed Up
- Database (`promptforge.db`)
- User workflows
- Application settings
- Custom presets
- Model configurations

#### Backup Triggers
- Daily automatic backup
- Before application updates
- Before database migrations
- Manual user-initiated backups

### Manual Backups

Users can create manual backups at any time through:
1. Settings → Backup & Restore
2. Click "Create Backup Now"
3. Backup is created with timestamp

### Backup Verification

Each backup includes a manifest file with:
- Backup timestamp
- Application version
- Platform information
- List of backed up components
- Checksums for verification

## Recovery Procedures

### Complete System Recovery

**Scenario**: User needs to restore entire application state

**Steps**:
1. Install PromptForge
2. Open Settings → Backup & Restore
3. Click "Restore from Backup"
4. Select backup to restore
5. Confirm restoration
6. Application restarts with restored state

**Time to Recovery**: 5-10 minutes

### Partial Recovery

**Scenario**: User needs to restore specific components

**Steps**:
1. Open Settings → Backup & Restore
2. Click "Advanced Restore"
3. Select components to restore:
   - [ ] Database
   - [ ] Workflows
   - [ ] Settings
   - [ ] Presets
4. Confirm restoration
5. Application restarts

**Time to Recovery**: 2-5 minutes

### Database Recovery

**Scenario**: Database corruption detected

**Automatic Recovery**:
1. Application detects corruption on startup
2. Attempts automatic repair using SQLite recovery tools
3. If repair fails, restores from latest backup
4. Notifies user of recovery actions

**Manual Recovery**:
```bash
# Backup corrupted database
cp promptforge.db promptforge.db.corrupted

# Restore from backup
# Use Settings UI or manually copy backup file
```

**Time to Recovery**: 1-3 minutes

### Workflow Recovery

**Scenario**: Workflows lost or corrupted

**Steps**:
1. Open Settings → Backup & Restore
2. Select backup containing workflows
3. Click "Restore Workflows Only"
4. Workflows are restored

**Time to Recovery**: 1 minute

## Data Loss Scenarios

### Scenario 1: Accidental Deletion

**Problem**: User accidentally deletes important workflow

**Recovery**:
1. Open Settings → Backup & Restore
2. Browse available backups
3. Select backup from before deletion
4. Restore workflows
5. Deleted workflow is recovered

**Prevention**:
- Confirmation dialogs for deletions
- Trash/recycle bin for workflows
- Automatic backups

### Scenario 2: Application Crash During Save

**Problem**: Application crashes while saving workflow

**Recovery**:
1. Application automatically recovers on restart
2. Checks for unsaved work in temp files
3. Offers to restore unsaved changes
4. User confirms restoration

**Prevention**:
- Auto-save every 30 seconds
- Temp file backups
- Transaction-based saves

### Scenario 3: Corrupted Settings

**Problem**: Settings file becomes corrupted

**Recovery**:
1. Application detects corrupted settings
2. Restores default settings
3. Offers to restore from backup
4. User selects backup to restore

**Prevention**:
- Settings validation on load
- Backup before settings changes
- Default fallback values

### Scenario 4: Failed Update

**Problem**: Application update fails or causes issues

**Recovery**:
1. Application detects update failure
2. Automatically rolls back to previous version
3. Restores data from pre-update backup
4. Notifies user of rollback

**Prevention**:
- Backup before updates
- Update validation
- Rollback mechanism

## System Failure Scenarios

### Scenario 1: Disk Full

**Problem**: Storage device runs out of space

**Detection**:
- Monitor disk space before operations
- Alert user when space is low

**Recovery**:
1. Application detects low disk space
2. Offers to clean up cache
3. Suggests moving models to external drive
4. Provides disk space management tools

**Prevention**:
- Regular cache cleanup
- Disk space monitoring
- User notifications

### Scenario 2: Power Failure

**Problem**: System loses power during operation

**Recovery**:
1. Application restarts after power restored
2. Checks for incomplete operations
3. Recovers from auto-save files
4. Offers to restore unsaved work

**Prevention**:
- Frequent auto-saves
- Transaction-based operations
- Temp file backups

### Scenario 3: Hardware Failure

**Problem**: Hard drive or SSD fails

**Recovery**:
1. Install PromptForge on new system
2. Restore from cloud backup (if enabled)
3. Or restore from external backup
4. Application state fully recovered

**Prevention**:
- Cloud backup option
- External backup recommendations
- Regular backup reminders

### Scenario 4: OS Reinstall

**Problem**: User needs to reinstall operating system

**Preparation**:
1. Create manual backup before reinstall
2. Export backup to external drive
3. Note backup location

**Recovery**:
1. Reinstall OS
2. Install PromptForge
3. Import backup from external drive
4. Restore application state

**Time to Recovery**: 15-30 minutes

## Recovery Time Objectives (RTO)

| Scenario | Target RTO | Maximum RTO |
|----------|-----------|-------------|
| Database corruption | 5 minutes | 15 minutes |
| Workflow loss | 2 minutes | 5 minutes |
| Settings corruption | 1 minute | 3 minutes |
| Complete system failure | 15 minutes | 30 minutes |
| Failed update | 10 minutes | 20 minutes |

## Recovery Point Objectives (RPO)

| Data Type | Target RPO | Maximum RPO |
|-----------|-----------|-------------|
| Workflows | 30 seconds | 5 minutes |
| Settings | 1 minute | 5 minutes |
| Database | 5 minutes | 24 hours |
| Generated content | Real-time | N/A |

## Testing and Validation

### Backup Testing Schedule

- **Weekly**: Verify backup creation
- **Monthly**: Test backup restoration
- **Quarterly**: Full disaster recovery drill

### Backup Validation Checklist

- [ ] Backup created successfully
- [ ] Manifest file present and valid
- [ ] All components included
- [ ] Checksums match
- [ ] Backup size reasonable
- [ ] Backup can be restored

### Recovery Testing Procedure

1. Create test environment
2. Simulate failure scenario
3. Execute recovery procedure
4. Verify data integrity
5. Measure recovery time
6. Document results
7. Update procedures if needed

### Validation Criteria

**Successful Recovery**:
- All data restored correctly
- Application functions normally
- No data loss
- Recovery time within RTO
- User can resume work

**Failed Recovery**:
- Data missing or corrupted
- Application errors
- Recovery time exceeds RTO
- User cannot resume work

## Emergency Contacts

### Support Escalation

1. **Level 1**: Community Support (Discord, GitHub)
2. **Level 2**: Email Support (support@promptforge.ai)
3. **Level 3**: Emergency Hotline (for critical data loss)

### Recovery Assistance

If automated recovery fails:
1. Contact support with error logs
2. Provide backup manifest
3. Describe failure scenario
4. Support will guide manual recovery

## User Responsibilities

### Regular Maintenance

- [ ] Verify backups are being created
- [ ] Periodically test restoration
- [ ] Keep sufficient disk space
- [ ] Update application regularly
- [ ] Export important workflows

### Best Practices

1. **Enable automatic backups** (default: enabled)
2. **Create manual backups** before major changes
3. **Export critical workflows** to external storage
4. **Monitor backup status** in Settings
5. **Test restoration** occasionally

### External Backup Recommendations

For additional protection:
1. Enable cloud sync (if available)
2. Periodically copy backup folder to external drive
3. Use cloud storage (Dropbox, Google Drive) for backup folder
4. Keep backups on separate physical device

## Backup Storage Requirements

### Typical Backup Sizes

- **Minimal**: 10-50 MB (database + settings)
- **Average**: 50-200 MB (+ workflows)
- **Large**: 200-500 MB (+ many workflows and presets)

### Storage Recommendations

- **Minimum**: 1 GB free space for backups
- **Recommended**: 5 GB free space
- **Optimal**: 10+ GB free space

## Monitoring and Alerts

### Backup Health Monitoring

Application monitors:
- Backup creation success/failure
- Backup age (alerts if > 7 days old)
- Backup integrity
- Available disk space

### User Notifications

Users are notified when:
- Backup fails
- Backup is overdue
- Disk space is low
- Backup restoration needed

## Continuous Improvement

### Feedback Loop

1. Collect recovery metrics
2. Analyze failure patterns
3. Identify improvement areas
4. Update procedures
5. Test improvements
6. Deploy updates

### Metrics to Track

- Backup success rate
- Recovery success rate
- Time to recovery
- Data loss incidents
- User satisfaction

## Appendix

### Backup File Structure

```
backups/
├── backup-2024-01-15T14-30-00/
│   ├── manifest.json
│   ├── promptforge.db
│   ├── settings.json
│   ├── workflows/
│   │   ├── workflow1.json
│   │   └── workflow2.json
│   └── presets/
│       ├── preset1.json
│       └── preset2.json
└── backup-2024-01-16T14-30-00/
    └── ...
```

### Manifest File Format

```json
{
  "version": "1.0.0",
  "timestamp": "2024-01-15T14:30:00.000Z",
  "platform": "win32",
  "contents": {
    "database": true,
    "workflows": true,
    "settings": true,
    "presets": true
  },
  "checksums": {
    "database": "sha256:abc123...",
    "settings": "sha256:def456..."
  }
}
```

### Recovery Scripts

For advanced users, command-line recovery tools are available:

```bash
# List available backups
promptforge-cli backup list

# Restore specific backup
promptforge-cli backup restore backup-2024-01-15T14-30-00

# Verify backup integrity
promptforge-cli backup verify backup-2024-01-15T14-30-00
```

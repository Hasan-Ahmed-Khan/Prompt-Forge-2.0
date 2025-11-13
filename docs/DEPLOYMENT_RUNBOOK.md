# Deployment Runbook

## Quick Reference

This runbook provides step-by-step procedures for common deployment scenarios.

## Table of Contents

1. [Standard Release Deployment](#standard-release-deployment)
2. [Hotfix Deployment](#hotfix-deployment)
3. [Emergency Rollback](#emergency-rollback)
4. [Database Migration](#database-migration)
5. [Troubleshooting](#troubleshooting)

## Standard Release Deployment

### Prerequisites

- [ ] All tests passing
- [ ] Code review completed
- [ ] Release notes prepared
- [ ] Version bumped in package.json
- [ ] Changelog updated

### Step-by-Step Procedure

#### 1. Prepare Release Branch

```bash
# Create release branch
git checkout -b release/v1.0.0 develop

# Update version
npm version 1.0.0 --no-git-tag-version

# Commit version bump
git add package.json package-lock.json
git commit -m "chore: bump version to 1.0.0"

# Push release branch
git push origin release/v1.0.0
```

#### 2. Run Pre-Deployment Tests

```bash
# Run comprehensive test suite
npm run test:qa

# Expected output: All tests passing
# If tests fail, fix issues before proceeding
```

#### 3. Build Release Artifacts

```bash
# Clean previous builds
rm -rf dist/

# Build for all platforms
npm run build:all

# Verify builds
ls -lh dist/
# Should see:
# - PromptForge-Setup-1.0.0.exe (Windows)
# - PromptForge-1.0.0.dmg (macOS)
# - PromptForge-1.0.0.AppImage (Linux)
```

#### 4. Sign Binaries

**Windows:**
```bash
signtool sign /f certificate.pfx /p $CERT_PASSWORD /tr http://timestamp.digicert.com /td sha256 /fd sha256 dist/PromptForge-Setup-1.0.0.exe
```

**macOS:**
```bash
codesign --deep --force --verify --verbose --sign "Developer ID Application: Your Name" dist/mac/PromptForge.app

xcrun notarytool submit dist/PromptForge-1.0.0.dmg --apple-id $APPLE_ID --password $APP_PASSWORD --team-id $TEAM_ID --wait
```

#### 5. Create GitHub Release

```bash
# Create and push tag
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0

# Create GitHub release
gh release create v1.0.0 \
  dist/PromptForge-Setup-1.0.0.exe \
  dist/PromptForge-1.0.0.dmg \
  dist/PromptForge-1.0.0.AppImage \
  --title "PromptForge v1.0.0" \
  --notes-file RELEASE_NOTES.md \
  --latest
```

#### 6. Merge to Main

```bash
# Merge release to main
git checkout main
git merge --no-ff release/v1.0.0
git push origin main

# Merge back to develop
git checkout develop
git merge --no-ff release/v1.0.0
git push origin develop

# Delete release branch
git branch -d release/v1.0.0
git push origin --delete release/v1.0.0
```

#### 7. Post-Deployment Verification

```bash
# Monitor error rates
# Check GitHub releases page
# Verify auto-update working
# Monitor user feedback
```

**Expected Timeline:** 2-3 hours

## Hotfix Deployment

### When to Use

- Critical bugs in production
- Security vulnerabilities
- Data corruption issues

### Step-by-Step Procedure

#### 1. Create Hotfix Branch

```bash
# Create hotfix branch from main
git checkout -b hotfix/v1.0.1 main

# Make fixes
# ... edit files ...

# Commit fixes
git add .
git commit -m "fix: critical bug in workflow execution"
```

#### 2. Bump Version

```bash
# Bump patch version
npm version patch --no-git-tag-version

# Commit version bump
git add package.json package-lock.json
git commit -m "chore: bump version to 1.0.1"
```

#### 3. Test Hotfix

```bash
# Run critical tests
npm run test:qa:critical

# Manual testing of fix
# Verify fix resolves issue
```

#### 4. Deploy Hotfix

```bash
# Build
npm run build:all

# Sign binaries (same as standard release)

# Create release
git tag -a v1.0.1 -m "Hotfix v1.0.1"
git push origin v1.0.1

gh release create v1.0.1 \
  dist/PromptForge-Setup-1.0.1.exe \
  dist/PromptForge-1.0.1.dmg \
  dist/PromptForge-1.0.1.AppImage \
  --title "PromptForge v1.0.1 (Hotfix)" \
  --notes "Critical bug fix for workflow execution" \
  --latest
```

#### 5. Merge Hotfix

```bash
# Merge to main
git checkout main
git merge --no-ff hotfix/v1.0.1
git push origin main

# Merge to develop
git checkout develop
git merge --no-ff hotfix/v1.0.1
git push origin develop

# Delete hotfix branch
git branch -d hotfix/v1.0.1
```

**Expected Timeline:** 1-2 hours

## Emergency Rollback

### When to Use

- Critical issues discovered after release
- High error rates
- Data loss or corruption
- Security breach

### Step-by-Step Procedure

#### 1. Assess Situation

```bash
# Check error logs
# Review crash reports
# Assess impact
# Determine if rollback necessary
```

#### 2. Pause Auto-Updates

```bash
# Update electron-builder config to pause updates
# Or delete latest release from GitHub temporarily
gh release delete v1.0.0 --yes
```

#### 3. Create Rollback Release

```bash
# Checkout previous stable version
git checkout v0.9.9

# Create rollback release
gh release create v1.0.0-rollback \
  --title "PromptForge v0.9.9 (Rollback)" \
  --notes "Rolling back to stable version due to critical issues in v1.0.0" \
  --latest
```

#### 4. Notify Users

```bash
# Post announcement on:
# - GitHub Discussions
# - Discord
# - Twitter/Social Media
# - In-app notification (if possible)
```

#### 5. Investigate and Fix

```bash
# Create investigation branch
git checkout -b investigate/v1.0.0-issues main

# Reproduce issues
# Fix problems
# Test thoroughly
```

#### 6. Deploy Fixed Version

```bash
# Follow standard release process
# Deploy as v1.0.1 with fixes
```

**Expected Timeline:** 30 minutes - 2 hours

## Database Migration

### Step-by-Step Procedure

#### 1. Backup Database

```javascript
// Automatic backup before migration
// Implemented in src/main/database/migrations/index.js
```

#### 2. Run Migration

```bash
# Migrations run automatically on app start
# Monitor logs for migration status
```

#### 3. Verify Migration

```bash
# Check database schema
# Verify data integrity
# Test application functionality
```

#### 4. Rollback if Needed

```javascript
// If migration fails, automatic rollback occurs
// Manual rollback:
await rollbackMigration(db, targetVersion);
```

## Troubleshooting

### Build Failures

**Issue:** Build fails on specific platform

**Solution:**
```bash
# Check platform-specific dependencies
npm run rebuild

# Check build logs
cat build-logs/build.log

# Try building individually
npm run build:win
npm run build:mac
npm run build:linux
```

### Code Signing Failures

**Issue:** Code signing fails

**Solution:**
```bash
# Verify certificate
# Windows:
certutil -dump certificate.pfx

# macOS:
security find-identity -v -p codesigning

# Check certificate expiration
# Renew if necessary
```

### Auto-Update Not Working

**Issue:** Users not receiving updates

**Solution:**
```bash
# Verify GitHub release is marked as "latest"
# Check electron-updater configuration
# Verify update server accessible
# Check user's auto-update settings
```

### High Error Rate After Deployment

**Issue:** Increased errors after release

**Solution:**
```bash
# Check error logs
# Identify common error patterns
# Determine if rollback necessary
# If critical, initiate emergency rollback
# If minor, prepare hotfix
```

### Database Migration Failure

**Issue:** Migration fails on user's machine

**Solution:**
```bash
# Automatic rollback should occur
# User can manually restore from backup
# Provide recovery tool if needed
```

## Monitoring Checklist

After each deployment, monitor:

- [ ] Error rate (should be < 1%)
- [ ] Crash rate (should be < 0.1%)
- [ ] Update adoption (should reach 80% in 7 days)
- [ ] Performance metrics (should be within thresholds)
- [ ] User feedback (GitHub issues, Discord)
- [ ] Support tickets (should not spike)

## Contact Information

### Escalation Path

1. **Level 1**: Development Team
2. **Level 2**: Technical Lead
3. **Level 3**: CTO/Engineering Manager

### Emergency Contacts

- **On-Call Engineer**: [Phone/Slack]
- **Technical Lead**: [Phone/Slack]
- **DevOps**: [Phone/Slack]

## Post-Deployment Tasks

- [ ] Update deployment log
- [ ] Document any issues encountered
- [ ] Update runbook if procedures changed
- [ ] Conduct post-mortem if issues occurred
- [ ] Update monitoring dashboards
- [ ] Archive build artifacts

## Deployment Log Template

```markdown
## Deployment: v1.0.0

**Date:** 2024-01-15
**Deployed By:** [Name]
**Duration:** 2 hours 15 minutes

### Pre-Deployment
- Tests: ✅ All passing
- Code Review: ✅ Approved
- Security Audit: ✅ Clean

### Deployment
- Build: ✅ Success
- Signing: ✅ Success
- Release: ✅ Published

### Post-Deployment
- Error Rate: 0.2% (within threshold)
- Crash Rate: 0.05% (within threshold)
- Update Adoption: 45% (Day 1)

### Issues
- None

### Notes
- Smooth deployment
- No rollback required
```

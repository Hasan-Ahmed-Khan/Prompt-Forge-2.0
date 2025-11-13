# Security, Privacy, and Compliance

This document describes the security, privacy, and compliance features implemented in PromptForge.

## Overview

PromptForge implements comprehensive security and privacy features to protect user data and ensure compliance with GDPR and CCPA regulations.

## Features

### 1. Secure Credential Management

**CredentialManager** provides secure storage for API keys and sensitive configuration using OS native keychains.

#### Supported Platforms
- **Windows**: Windows Credential Manager
- **macOS**: Keychain
- **Linux**: Secret Service (libsecret)

#### Features
- Secure API key storage in OS keychain
- Encrypted configuration storage using AES-256-GCM
- API key rotation with audit trail
- Automatic cleanup of old keys (30 days)
- Export/import for backup
- Model signature verification (SHA-256)

#### Usage

```javascript
const SecurityService = require('./security/SecurityService');
const security = new SecurityService();
await security.initialize();

// Store API key
await security.storeAPIKey('openai', 'sk-...');

// Retrieve API key
const apiKey = await security.getAPIKey('openai');

// Rotate API key
await security.rotateAPIKey('openai', 'sk-new-...');

// Delete API key
await security.deleteAPIKey('openai');

// List all providers
const providers = await security.listAPIKeyProviders();

// Store encrypted config
await security.storeEncryptedConfig({
  setting1: 'value1',
  setting2: 'value2'
});

// Load encrypted config
const config = await security.loadEncryptedConfig();

// Verify model signature
const verified = await security.verifyModelSignature(
  '/path/to/model.safetensors',
  'expected-sha256-hash'
);

// Calculate file hash
const hash = await security.calculateFileHash('/path/to/file');
```

#### API Endpoints

```
POST   /api/security/api-keys                 - Store API key
GET    /api/security/api-keys/:provider       - Get API key (masked)
DELETE /api/security/api-keys/:provider       - Delete API key
GET    /api/security/api-keys                 - List all providers
POST   /api/security/api-keys/:provider/rotate - Rotate API key
POST   /api/security/verify-model             - Verify model signature
POST   /api/security/calculate-hash           - Calculate file hash
POST   /api/security/cleanup-old-keys         - Cleanup old keys
POST   /api/security/config/store             - Store encrypted config
GET    /api/security/config/load              - Load encrypted config
POST   /api/security/credentials/export       - Export credentials
POST   /api/security/credentials/import       - Import credentials
```

### 2. Secure Model Downloading

**SecureModelDownloader** ensures safe model downloads with signature verification.

#### Features
- Trusted source verification
- SHA-256 signature verification
- Automatic hash fetching from HuggingFace
- Secure HTTPS downloads
- Progress tracking
- Automatic cleanup on failure

#### Trusted Sources
- huggingface.co
- civitai.com
- github.com
- githubusercontent.com

#### Usage

```javascript
// Download with verification
const result = await security.downloadModelSecurely(
  'https://huggingface.co/model.safetensors',
  '/path/to/destination',
  {
    expectedHash: 'sha256-hash',
    onProgress: (progress) => {
      console.log(`${progress.percentage}% complete`);
    }
  }
);

// Download from HuggingFace (automatic hash verification)
const result = await security.downloadFromHuggingFace(
  'stabilityai/stable-diffusion-xl-base-1.0',
  'sd_xl_base_1.0.safetensors',
  '/path/to/destination'
);

// Manage trusted sources
const sources = security.getTrustedSources();
security.addTrustedSource('example.com');
security.removeTrustedSource('example.com');
```

#### API Endpoints

```
GET    /api/security/trusted-sources          - Get trusted sources
POST   /api/security/trusted-sources          - Add trusted source
DELETE /api/security/trusted-sources/:domain  - Remove trusted source
```

### 3. Privacy-First Analytics

**PrivacyManager** implements privacy-first analytics with granular consent controls.

#### Privacy Modes

1. **Offline** (Default): No data collection
2. **Minimal**: Only error reports and crash reports
3. **Standard**: Errors, performance, usage, and features
4. **Full**: All data types including diagnostics

#### Granular Consent Types

- `errorReporting` - Error logs and stack traces
- `performanceMetrics` - Performance measurements
- `usageStatistics` - Feature usage statistics
- `featureUsage` - Which features are used
- `crashReports` - Crash dumps and diagnostics
- `diagnosticData` - Detailed diagnostic information

#### Data Anonymization

- Anonymous user IDs (no PII)
- Session-based tracking
- Path anonymization (filenames only)
- Sensitive field hashing

#### Data Retention

- Error logs: 30 days
- Performance metrics: 7 days
- Usage statistics: 90 days
- Crash reports: 90 days

#### GDPR/CCPA Compliance

- **Right to Access**: Export all collected data
- **Right to Erasure**: Delete all collected data
- **Right to Rectify**: Update consent preferences
- **Data Portability**: Export in JSON format
- **Transparency**: Full transparency report

#### Usage

```javascript
// Set privacy mode
await security.setPrivacyMode('offline'); // or 'minimal', 'standard', 'full'

// Give/revoke consent
await security.setConsent(true);

// Set granular consent
await security.setGranularConsent('errorReporting', true);
await security.setGranularConsent('performanceMetrics', false);

// Record event (only if consent given)
await security.recordEvent('error', {
  message: 'Something went wrong',
  stack: error.stack
});

// Get analytics summary
const summary = await security.getAnalyticsSummary();

// Get transparency report
const report = await security.getTransparencyReport();

// Export all data (GDPR)
const data = await security.exportAllData();

// Delete all data (GDPR)
await security.deleteAllData();

// Get privacy settings
const settings = security.getPrivacySettings();
```

#### API Endpoints

```
GET    /api/privacy/settings                  - Get privacy settings
POST   /api/privacy/mode                      - Set privacy mode
POST   /api/privacy/consent                   - Give/revoke consent
POST   /api/privacy/consent/granular          - Set granular consent
POST   /api/privacy/event                     - Record analytics event
GET    /api/privacy/analytics/summary         - Get analytics summary
GET    /api/privacy/transparency              - Get transparency report
GET    /api/privacy/data/export               - Export all data (GDPR)
DELETE /api/privacy/data                      - Delete all data (GDPR)
```

## Security Best Practices

### For Developers

1. **Never Log Sensitive Data**: Use anonymization for all logs
2. **Validate Input**: Always validate and sanitize user input
3. **Use Secure Defaults**: Default to most secure/private settings
4. **Encrypt at Rest**: Use CredentialManager for all sensitive data
5. **Verify Downloads**: Always verify model signatures
6. **Handle Errors Gracefully**: Don't expose internal details in errors

### For Users

1. **Use Strong API Keys**: Generate strong, unique API keys
2. **Review Privacy Settings**: Understand what data is collected
3. **Verify Model Sources**: Only download from trusted sources
4. **Regular Key Rotation**: Rotate API keys periodically
5. **Backup Credentials**: Export credentials for backup
6. **Review Transparency Report**: Check what data has been collected

## Configuration

### Environment Variables

```bash
# No sensitive data in environment variables!
# Use CredentialManager instead
```

### Privacy Settings File

Location: `{userData}/privacy-settings.json`

```json
{
  "privacyMode": "offline",
  "consentGiven": false,
  "granularConsent": {
    "errorReporting": false,
    "performanceMetrics": false,
    "usageStatistics": false,
    "featureUsage": false,
    "crashReports": false,
    "diagnosticData": false
  }
}
```

### Encrypted Config File

Location: `{userData}/secure-config.enc`

Encrypted using AES-256-GCM with key stored in OS keychain.

## Compliance

### GDPR Compliance

PromptForge is designed to be GDPR compliant:

- ✅ **Consent**: Explicit opt-in required for data collection
- ✅ **Right to Access**: Export all data via API
- ✅ **Right to Erasure**: Delete all data via API
- ✅ **Right to Rectify**: Update consent preferences
- ✅ **Data Minimization**: Only collect necessary data
- ✅ **Purpose Limitation**: Data used only for stated purposes
- ✅ **Storage Limitation**: Automatic data retention policies
- ✅ **Transparency**: Full transparency report available

### CCPA Compliance

PromptForge is designed to be CCPA compliant:

- ✅ **Notice**: Clear privacy policy and transparency report
- ✅ **Opt-Out**: Easy opt-out via privacy mode
- ✅ **Access**: Export all collected data
- ✅ **Deletion**: Delete all collected data
- ✅ **Non-Discrimination**: No features locked behind consent

## Audit and Monitoring

### Security Audit Log

All security-related operations are logged:

- API key storage/retrieval/deletion
- Credential rotation
- Model signature verification
- Privacy setting changes
- Data export/deletion requests

### Monitoring

Monitor security metrics:

```javascript
// Get security statistics
const stats = {
  apiKeys: await security.listAPIKeyProviders(),
  privacyMode: security.getPrivacySettings().privacyMode,
  analyticsEvents: await security.getAnalyticsSummary(),
  trustedSources: security.getTrustedSources()
};
```

## Troubleshooting

### Keychain Access Denied

**Problem**: Cannot access OS keychain

**Solution**:
- macOS: Grant keychain access in System Preferences
- Windows: Run as administrator if needed
- Linux: Install libsecret-1-dev

### Model Verification Failed

**Problem**: Model signature doesn't match

**Solution**:
- Re-download the model
- Verify the expected hash is correct
- Check if model was modified
- Report to model provider if persistent

### Privacy Settings Not Saving

**Problem**: Privacy settings reset on restart

**Solution**:
- Check file permissions on userData directory
- Verify disk space available
- Check application logs for errors

## Related Files

- `CredentialManager.js` - Secure credential storage
- `SecureModelDownloader.js` - Secure model downloading
- `PrivacyManager.js` - Privacy and analytics management
- `SecurityService.js` - Main security service
- `SECURITY_README.md` - This file

## Support

For security issues or questions:
- Review this documentation
- Check application logs
- Contact support team
- Report security vulnerabilities privately

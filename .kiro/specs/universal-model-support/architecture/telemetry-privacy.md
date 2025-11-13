# Telemetry and Privacy Policy

## Overview

This document defines the telemetry, analytics, and privacy framework for PromptForge. The design prioritizes user privacy with a "privacy-first" approach, full transparency, and granular user control over data collection.

---

## Core Privacy Principles

1. **Privacy by Default**: No data collection without explicit opt-in
2. **Data Minimization**: Collect only essential data for functionality
3. **Transparency**: Clear disclosure of what data is collected and why
4. **User Control**: Granular controls for all data collection
5. **Security**: Encrypted transmission and storage of any collected data
6. **Compliance**: Full GDPR and CCPA compliance

---

## Analytics Collection

### Privacy-First Design

**Default State**: All analytics **DISABLED** by default

**Opt-In Flow**:
```typescript
class AnalyticsManager {
  async showFirstRunDialog(): Promise<void> {
    const response = await this.showDialog({
      title: 'Help Improve PromptForge',
      message: `
        PromptForge can collect anonymous usage data to help us improve
        the application. This is completely optional and can be changed
        at any time in Settings.
        
        We collect:
        • Feature usage (which features you use)
        • Performance metrics (app speed, crashes)
        • Error reports (to fix bugs)
        
        We DO NOT collect:
        • Your prompts or generated content
        • Personal information
        • File paths or model names
        • API keys or credentials
        
        All data is anonymous and encrypted.
      `,
      options: [
        { id: 'full', label: 'Enable All Analytics', recommended: true },
        { id: 'minimal', label: 'Enable Crash Reports Only' },
        { id: 'none', label: 'Disable All Analytics' }
      ],
      links: [
        { label: 'Privacy Policy', url: 'https://promptforge.ai/privacy' },
        { label: 'What We Collect', url: 'https://promptforge.ai/telemetry' }
      ]
    });
    
    await this.setAnalyticsLevel(response.selected);
  }
}
```

### What We Collect (When Enabled)

**Minimal Analytics** (Crash Reports Only):
```typescript
interface CrashReport {
  // Application info
  appVersion: string;
  platform: string;  // 'win32', 'darwin', 'linux'
  arch: string;      // 'x64', 'arm64'
  
  // Error info
  errorType: string;
  errorMessage: string;  // Sanitized, no user data
  stackTrace: string;    // Sanitized
  
  // Context (no user data)
  timestamp: string;
  sessionDuration: number;
  
  // Anonymous ID (generated locally, not tied to user)
  anonymousId: string;
}
```

**Standard Analytics** (Feature Usage):
```typescript
interface UsageEvent {
  // Event info
  eventType: string;  // 'feature_used', 'workflow_executed', etc.
  eventName: string;  // 'simple_mode_generation', 'workflow_saved', etc.
  
  // Metadata (no user data)
  timestamp: string;
  sessionId: string;  // Session-specific, not persistent
  
  // Aggregated metrics only
  duration?: number;
  success: boolean;
  
  // Anonymous ID
  anonymousId: string;
}
```

**Performance Metrics**:
```typescript
interface PerformanceMetric {
  // Metric type
  metricType: string;  // 'app_startup', 'workflow_execution', etc.
  
  // Timing
  duration: number;
  timestamp: string;
  
  // Context (aggregated only)
  platform: string;
  appVersion: string;
  
  // Anonymous ID
  anonymousId: string;
}
```

### What We DO NOT Collect

**Never Collected**:
- ❌ User prompts or generated content
- ❌ Personal information (name, email, etc.)
- ❌ File paths or directory structures
- ❌ Model names or file names
- ❌ API keys or credentials
- ❌ IP addresses (stripped before storage)
- ❌ Unique device identifiers
- ❌ Browsing history or external activity

### Data Sanitization

```typescript
class DataSanitizer {
  sanitizeErrorMessage(error: Error): string {
    let message = error.message;
    
    // Remove file paths
    message = message.replace(/[A-Z]:\\[^:\n]+/g, '[PATH]');
    message = message.replace(/\/[^\s:]+/g, '[PATH]');
    
    // Remove potential user data
    message = message.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]');
    message = message.replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '[IP]');
    
    // Remove API keys
    message = message.replace(/[a-zA-Z0-9]{32,}/g, '[KEY]');
    
    return message;
  }
  
  sanitizeStackTrace(stack: string): string {
    // Remove file paths but keep function names and line numbers
    return stack
      .split('\n')
      .map(line => {
        // Keep function name and line number, remove path
        return line.replace(/\(.*[\/\\]([^\/\\]+:\d+:\d+)\)/, '($1)');
      })
      .join('\n');
  }
}
```

---

## Full Opt-Out / Offline Privacy Mode

### Offline Mode

**Features**:
- ✅ Complete offline operation
- ✅ No network requests (except user-initiated)
- ✅ No telemetry or analytics
- ✅ No update checks
- ✅ No cloud features

**Implementation**:
```typescript
class PrivacyMode {
  private offlineMode: boolean = false;
  
  async enableOfflineMode(): Promise<void> {
    this.offlineMode = true;
    
    // Disable all network features
    await this.disableAnalytics();
    await this.disableUpdateChecks();
    await this.disableCloudSync();
    await this.disableTelemetry();
    
    // Block all non-essential network requests
    this.installNetworkFilter();
    
    // Show confirmation
    await this.showNotification({
      title: 'Offline Mode Enabled',
      message: 'All network features have been disabled. You can re-enable them in Settings.'
    });
  }
  
  private installNetworkFilter(): void {
    const { session } = require('electron');
    
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      // Allow only user-initiated requests
      if (this.isUserInitiated(details.url)) {
        callback({});
      } else {
        callback({ cancel: true });
      }
    });
  }
  
  private isUserInitiated(url: string): boolean {
    // Allow model downloads, API calls, etc. that user explicitly requested
    const allowedPatterns = [
      /huggingface\.co/,
      /civitai\.com/,
      // User's configured API endpoints
      ...this.getUserConfiguredEndpoints()
    ];
    
    return allowedPatterns.some(pattern => pattern.test(url));
  }
}
```

---

## Cloud GPU Metadata

### What is Transmitted

**Workflow Metadata** (Minimal):
```typescript
interface CloudJobMetadata {
  // Job identification
  jobId: string;
  userId: string;  // Hashed, not reversible
  
  // Resource requirements
  requiredVRAM: number;
  estimatedDuration: number;
  gpuType: string;
  
  // Workflow structure (no content)
  nodeCount: number;
  nodeTypes: string[];  // e.g., ['CheckpointLoader', 'KSampler']
  
  // Billing
  creditCost: number;
  
  // NO user content, prompts, or generated images
}
```

**What is NOT Transmitted**:
- ❌ Prompts or text inputs
- ❌ Generated images/videos
- ❌ Model files (user provides model IDs)
- ❌ Personal information
- ❌ File paths or names

### Encryption

```typescript
class CloudJobSubmission {
  async submitJob(workflow: Workflow): Promise<CloudJob> {
    // Extract only necessary metadata
    const metadata = this.extractMetadata(workflow);
    
    // Encrypt workflow
    const encryptedWorkflow = await this.encryptWorkflow(workflow);
    
    // Submit with encrypted payload
    const response = await fetch(this.cloudEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${await this.getAuthToken()}`,
        'Content-Type': 'application/octet-stream'
      },
      body: JSON.stringify({
        metadata: metadata,
        workflow: encryptedWorkflow  // Encrypted, server cannot read
      })
    });
    
    return response.json();
  }
  
  private async encryptWorkflow(workflow: Workflow): Promise<string> {
    // End-to-end encryption
    // Server cannot decrypt workflow content
    const key = await this.getUserEncryptionKey();
    return await this.encrypt(JSON.stringify(workflow), key);
  }
}
```

---

## Data Minimization

### Collection Principles

1. **Purpose Limitation**: Collect only data needed for specific purpose
2. **Storage Limitation**: Delete data when no longer needed
3. **Accuracy**: Ensure data is accurate and up-to-date
4. **Integrity**: Protect data from unauthorized access

### Data Retention

```typescript
interface DataRetentionPolicy {
  // Analytics data
  usageEvents: {
    retention: '90 days',
    aggregation: 'After 30 days, aggregate to daily summaries'
  };
  
  // Crash reports
  crashReports: {
    retention: '180 days',
    purpose: 'Bug fixing and stability improvements'
  };
  
  // Performance metrics
  performanceMetrics: {
    retention: '30 days',
    aggregation: 'Aggregate to hourly averages'
  };
  
  // User preferences
  userPreferences: {
    retention: 'Until user deletes account or requests deletion',
    purpose: 'Application functionality'
  };
}

class DataRetentionManager {
  async cleanupOldData(): Promise<void> {
    const now = Date.now();
    
    // Delete old usage events
    await this.deleteOlderThan('usage_events', 90 * 24 * 60 * 60 * 1000);
    
    // Delete old crash reports
    await this.deleteOlderThan('crash_reports', 180 * 24 * 60 * 60 * 1000);
    
    // Delete old performance metrics
    await this.deleteOlderThan('performance_metrics', 30 * 24 * 60 * 60 * 1000);
    
    // Aggregate old data
    await this.aggregateOldData();
  }
}
```

---

## GDPR Compliance

### User Rights Implementation

**Right to Access**:
```typescript
class GDPRCompliance {
  async exportUserData(userId: string): Promise<UserDataExport> {
    return {
      personalData: await this.getPersonalData(userId),
      usageData: await this.getUsageData(userId),
      preferences: await this.getPreferences(userId),
      exportDate: new Date().toISOString(),
      format: 'JSON'
    };
  }
}
```

**Right to Rectification**:
```typescript
async updateUserData(userId: string, updates: Partial<UserData>): Promise<void> {
  await this.validateUpdates(updates);
  await this.applyUpdates(userId, updates);
  await this.notifyUser(userId, 'Data updated successfully');
}
```

**Right to Erasure** ("Right to be Forgotten"):
```typescript
async deleteUserData(userId: string): Promise<void> {
  // Delete all user data
  await this.deletePersonalData(userId);
  await this.deleteUsageData(userId);
  await this.deletePreferences(userId);
  await this.anonymizeHistoricalData(userId);
  
  // Confirm deletion
  await this.sendDeletionConfirmation(userId);
}
```

**Right to Data Portability**:
```typescript
async exportDataPortable(userId: string, format: 'json' | 'csv'): Promise<Buffer> {
  const data = await this.exportUserData(userId);
  
  if (format === 'json') {
    return Buffer.from(JSON.stringify(data, null, 2));
  } else {
    return this.convertToCSV(data);
  }
}
```

**Right to Object**:
```typescript
async disableProcessing(userId: string, processingType: string): Promise<void> {
  await this.updatePreferences(userId, {
    [`disable_${processingType}`]: true
  });
}
```

---

## CCPA Compliance

### California Consumer Privacy Act Requirements

**Do Not Sell My Personal Information**:
```typescript
class CCPACompliance {
  async optOutOfSale(userId: string): Promise<void> {
    await this.updatePreferences(userId, {
      doNotSell: true
    });
    
    // We don't sell data, but this ensures compliance
    await this.disableThirdPartySharing(userId);
  }
}
```

**Disclosure Requirements**:
```markdown
## Data Collection Disclosure

### Categories of Personal Information Collected:
- Identifiers (anonymous user ID only)
- Usage data (feature usage, performance metrics)
- Device information (OS, app version)

### Purpose of Collection:
- Product improvement
- Bug fixing
- Performance optimization

### Third Parties We Share With:
- Analytics provider (if analytics enabled)
- Crash reporting service (if crash reports enabled)
- None for offline mode

### Your Rights:
- Right to know what data we collect
- Right to delete your data
- Right to opt-out of data collection
- Right to non-discrimination
```

---

## Third-Party Integrations

### Data Handling Documentation

```typescript
interface ThirdPartyIntegration {
  name: string;
  purpose: string;
  dataShared: string[];
  privacyPolicy: string;
  optOut: boolean;
}

const integrations: ThirdPartyIntegration[] = [
  {
    name: 'Sentry (Crash Reporting)',
    purpose: 'Error tracking and crash reporting',
    dataShared: [
      'Error messages (sanitized)',
      'Stack traces (sanitized)',
      'App version',
      'Platform'
    ],
    privacyPolicy: 'https://sentry.io/privacy/',
    optOut: true
  },
  {
    name: 'PostHog (Analytics)',
    purpose: 'Usage analytics and feature tracking',
    dataShared: [
      'Feature usage events',
      'Performance metrics',
      'Anonymous user ID'
    ],
    privacyPolicy: 'https://posthog.com/privacy',
    optOut: true
  }
];
```

### Third-Party Data Processing Agreements

**Requirements for Third-Party Services**:
- Must be GDPR and CCPA compliant
- Must have data processing agreement (DPA)
- Must support data deletion requests
- Must encrypt data in transit and at rest
- Must not use data for own purposes

---

## Consent Management

### Granular Consent Controls

```typescript
interface ConsentSettings {
  // Analytics
  analytics: {
    enabled: boolean;
    crashReports: boolean;
    usageTracking: boolean;
    performanceMetrics: boolean;
  };
  
  // Cloud features
  cloud: {
    enabled: boolean;
    workflowSync: boolean;
    modelDownloads: boolean;
  };
  
  // Updates
  updates: {
    autoCheck: boolean;
    autoDownload: boolean;
  };
  
  // Third-party
  thirdParty: {
    sentry: boolean;
    posthog: boolean;
  };
}

class ConsentManager {
  async updateConsent(userId: string, settings: Partial<ConsentSettings>): Promise<void> {
    // Validate settings
    await this.validateConsent(settings);
    
    // Apply settings
    await this.applyConsent(userId, settings);
    
    // Log consent change
    await this.logConsentChange(userId, settings);
    
    // Notify affected services
    await this.notifyServices(settings);
  }
  
  async getConsentHistory(userId: string): Promise<ConsentHistory[]> {
    return await this.db.query(`
      SELECT * FROM consent_history
      WHERE user_id = ?
      ORDER BY timestamp DESC
    `, [userId]);
  }
}
```

### Consent UI

```typescript
class ConsentUI {
  async showConsentDialog(): Promise<ConsentSettings> {
    return await this.showDialog({
      title: 'Privacy Settings',
      sections: [
        {
          title: 'Analytics',
          description: 'Help us improve PromptForge',
          options: [
            {
              id: 'crashReports',
              label: 'Crash Reports',
              description: 'Send anonymous crash reports to help us fix bugs',
              default: false
            },
            {
              id: 'usageTracking',
              label: 'Usage Tracking',
              description: 'Track which features you use to prioritize development',
              default: false
            },
            {
              id: 'performanceMetrics',
              label: 'Performance Metrics',
              description: 'Send performance data to help us optimize the app',
              default: false
            }
          ]
        },
        {
          title: 'Cloud Features',
          description: 'Enable cloud-based features',
          options: [
            {
              id: 'workflowSync',
              label: 'Workflow Sync',
              description: 'Sync your workflows across devices',
              default: false
            }
          ]
        }
      ],
      buttons: [
        { id: 'accept', label: 'Save Settings' },
        { id: 'reject', label: 'Disable All' }
      ]
    });
  }
}
```

---

## Transparency Reports

### Regular Reporting

**Quarterly Transparency Report**:
```markdown
# PromptForge Transparency Report Q1 2024

## Data Collection Summary
- Total active users: 10,000
- Users with analytics enabled: 3,500 (35%)
- Users in offline mode: 2,000 (20%)

## Data Requests
- GDPR data access requests: 15
- GDPR deletion requests: 8
- CCPA opt-out requests: 5
- All requests fulfilled within 30 days

## Security Incidents
- No security breaches reported
- No unauthorized data access
- No data leaks

## Third-Party Sharing
- Analytics provider: PostHog (3,500 users)
- Crash reporting: Sentry (3,500 users)
- No data sold to third parties

## Changes to Privacy Policy
- No changes this quarter

## Contact
- Privacy questions: privacy@promptforge.ai
- Data requests: gdpr@promptforge.ai
```

---

## Implementation Checklist

### Phase 1: Core Privacy
- [ ] Implement offline mode
- [ ] Create consent management system
- [ ] Build data sanitization
- [ ] Add privacy settings UI

### Phase 2: Analytics
- [ ] Implement opt-in analytics
- [ ] Create anonymous ID system
- [ ] Build event tracking
- [ ] Add crash reporting

### Phase 3: Compliance
- [ ] Implement GDPR rights
- [ ] Create data export
- [ ] Build deletion system
- [ ] Add consent logging

### Phase 4: Cloud Privacy
- [ ] Implement end-to-end encryption
- [ ] Create metadata minimization
- [ ] Build secure transmission
- [ ] Add cloud opt-out

### Phase 5: Transparency
- [ ] Create privacy dashboard
- [ ] Build transparency reports
- [ ] Add data usage visualization
- [ ] Implement audit logging

---

## Conclusion

This telemetry and privacy framework provides:

1. ✅ **Privacy by Default**: No data collection without opt-in
2. ✅ **User Control**: Granular controls for all data collection
3. ✅ **Transparency**: Clear disclosure of all data practices
4. ✅ **Compliance**: Full GDPR and CCPA compliance
5. ✅ **Security**: Encrypted transmission and storage
6. ✅ **Offline Mode**: Complete offline operation option

The system prioritizes user privacy while enabling optional analytics for product improvement, with full transparency and user control at every step.

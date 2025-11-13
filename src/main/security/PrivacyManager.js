/**
 * PrivacyManager - Privacy-first analytics and telemetry system
 * 
 * Features:
 * - Opt-in analytics with granular consent controls
 * - Offline privacy mode as default
 * - GDPR/CCPA compliant data handling
 * - Transparency reporting and data usage dashboard
 */

const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');
const crypto = require('crypto');

class PrivacyManager {
  constructor() {
    this.configPath = path.join(app.getPath('userData'), 'privacy-settings.json');
    this.dataPath = path.join(app.getPath('userData'), 'analytics-data');
    this.settings = {
      privacyMode: 'offline', // 'offline', 'minimal', 'standard', 'full'
      consentGiven: false,
      consentTimestamp: null,
      consentVersion: '1.0',
      granularConsent: {
        errorReporting: false,
        performanceMetrics: false,
        usageStatistics: false,
        featureUsage: false,
        crashReports: false,
        diagnosticData: false
      },
      dataRetention: {
        errorLogs: 30, // days
        performanceMetrics: 7,
        usageStatistics: 90,
        crashReports: 90
      },
      anonymization: {
        enabled: true,
        userId: null, // Anonymous user ID
        sessionId: null
      }
    };
    this.initialized = false;
    this.analyticsBuffer = [];
    this.maxBufferSize = 1000;
  }

  /**
   * Initialize privacy manager
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Load existing settings
      await this.loadSettings();

      // Generate anonymous IDs if needed
      if (this.settings.anonymization.enabled && !this.settings.anonymization.userId) {
        this.settings.anonymization.userId = this.generateAnonymousId();
        await this.saveSettings();
      }

      // Generate new session ID
      this.settings.anonymization.sessionId = this.generateSessionId();

      // Ensure data directory exists
      await fs.mkdir(this.dataPath, { recursive: true });

      // Clean up old data based on retention policy
      await this.cleanupOldData();

      this.initialized = true;
      console.log('[PrivacyManager] Initialized successfully');
      console.log(`[PrivacyManager] Privacy mode: ${this.settings.privacyMode}`);
      console.log(`[PrivacyManager] Consent given: ${this.settings.consentGiven}`);
    } catch (error) {
      console.error('[PrivacyManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Load privacy settings from disk
   */
  async loadSettings() {
    try {
      const data = await fs.readFile(this.configPath, 'utf8');
      const loaded = JSON.parse(data);
      
      // Merge with defaults to handle new settings
      this.settings = {
        ...this.settings,
        ...loaded,
        granularConsent: {
          ...this.settings.granularConsent,
          ...(loaded.granularConsent || {})
        },
        dataRetention: {
          ...this.settings.dataRetention,
          ...(loaded.dataRetention || {})
        },
        anonymization: {
          ...this.settings.anonymization,
          ...(loaded.anonymization || {})
        }
      };

      console.log('[PrivacyManager] Settings loaded');
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('[PrivacyManager] No existing settings, using defaults');
        await this.saveSettings();
      } else {
        console.error('[PrivacyManager] Failed to load settings:', error);
      }
    }
  }

  /**
   * Save privacy settings to disk
   */
  async saveSettings() {
    try {
      await fs.writeFile(this.configPath, JSON.stringify(this.settings, null, 2), 'utf8');
      console.log('[PrivacyManager] Settings saved');
    } catch (error) {
      console.error('[PrivacyManager] Failed to save settings:', error);
      throw error;
    }
  }

  /**
   * Generate anonymous user ID
   */
  generateAnonymousId() {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Generate session ID
   */
  generateSessionId() {
    return `session_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Set privacy mode
   * @param {string} mode - 'offline', 'minimal', 'standard', 'full'
   */
  async setPrivacyMode(mode) {
    if (!['offline', 'minimal', 'standard', 'full'].includes(mode)) {
      throw new Error('Invalid privacy mode');
    }

    this.settings.privacyMode = mode;

    // Update consent based on mode
    if (mode === 'offline') {
      this.settings.consentGiven = false;
      this.settings.granularConsent = {
        errorReporting: false,
        performanceMetrics: false,
        usageStatistics: false,
        featureUsage: false,
        crashReports: false,
        diagnosticData: false
      };
    } else if (mode === 'minimal') {
      this.settings.granularConsent = {
        errorReporting: true,
        performanceMetrics: false,
        usageStatistics: false,
        featureUsage: false,
        crashReports: true,
        diagnosticData: false
      };
    } else if (mode === 'standard') {
      this.settings.granularConsent = {
        errorReporting: true,
        performanceMetrics: true,
        usageStatistics: true,
        featureUsage: true,
        crashReports: true,
        diagnosticData: false
      };
    } else if (mode === 'full') {
      this.settings.granularConsent = {
        errorReporting: true,
        performanceMetrics: true,
        usageStatistics: true,
        featureUsage: true,
        crashReports: true,
        diagnosticData: true
      };
    }

    await this.saveSettings();
    console.log(`[PrivacyManager] Privacy mode set to: ${mode}`);
  }

  /**
   * Give or revoke consent
   * @param {boolean} consent - Consent status
   */
  async setConsent(consent) {
    this.settings.consentGiven = consent;
    this.settings.consentTimestamp = consent ? Date.now() : null;

    if (!consent) {
      // Revoke all granular consents
      Object.keys(this.settings.granularConsent).forEach(key => {
        this.settings.granularConsent[key] = false;
      });
    }

    await this.saveSettings();
    console.log(`[PrivacyManager] Consent ${consent ? 'given' : 'revoked'}`);
  }

  /**
   * Set granular consent for specific data type
   * @param {string} dataType - Type of data
   * @param {boolean} consent - Consent status
   */
  async setGranularConsent(dataType, consent) {
    if (!this.settings.granularConsent.hasOwnProperty(dataType)) {
      throw new Error(`Invalid data type: ${dataType}`);
    }

    this.settings.granularConsent[dataType] = consent;
    await this.saveSettings();
    console.log(`[PrivacyManager] Granular consent for ${dataType}: ${consent}`);
  }

  /**
   * Check if data collection is allowed for a specific type
   * @param {string} dataType - Type of data
   * @returns {boolean} True if allowed
   */
  isDataCollectionAllowed(dataType) {
    if (this.settings.privacyMode === 'offline') {
      return false;
    }

    if (!this.settings.consentGiven) {
      return false;
    }

    return this.settings.granularConsent[dataType] === true;
  }

  /**
   * Record analytics event
   * @param {string} eventType - Type of event
   * @param {object} data - Event data
   */
  async recordEvent(eventType, data = {}) {
    // Check if collection is allowed
    const allowedTypes = {
      error: 'errorReporting',
      performance: 'performanceMetrics',
      usage: 'usageStatistics',
      feature: 'featureUsage',
      crash: 'crashReports',
      diagnostic: 'diagnosticData'
    };

    const consentType = allowedTypes[eventType];
    if (!consentType || !this.isDataCollectionAllowed(consentType)) {
      return; // Silently skip if not allowed
    }

    // Anonymize data
    const event = {
      id: crypto.randomBytes(8).toString('hex'),
      type: eventType,
      timestamp: Date.now(),
      sessionId: this.settings.anonymization.sessionId,
      userId: this.settings.anonymization.enabled ? this.settings.anonymization.userId : null,
      data: this.anonymizeData(data)
    };

    // Add to buffer
    this.analyticsBuffer.push(event);

    // Flush if buffer is full
    if (this.analyticsBuffer.length >= this.maxBufferSize) {
      await this.flushAnalytics();
    }
  }

  /**
   * Anonymize sensitive data
   * @param {object} data - Data to anonymize
   * @returns {object} Anonymized data
   */
  anonymizeData(data) {
    const anonymized = { ...data };

    // Remove or hash sensitive fields
    const sensitiveFields = ['email', 'username', 'ip', 'hostname', 'path', 'filePath'];
    
    for (const field of sensitiveFields) {
      if (anonymized[field]) {
        if (field === 'path' || field === 'filePath') {
          // Keep only filename, remove full path
          anonymized[field] = path.basename(anonymized[field]);
        } else {
          // Hash other sensitive data
          anonymized[field] = crypto
            .createHash('sha256')
            .update(anonymized[field])
            .digest('hex')
            .substring(0, 16);
        }
      }
    }

    return anonymized;
  }

  /**
   * Flush analytics buffer to disk
   */
  async flushAnalytics() {
    if (this.analyticsBuffer.length === 0) return;

    try {
      const filename = `analytics_${Date.now()}.json`;
      const filePath = path.join(this.dataPath, filename);
      
      await fs.writeFile(filePath, JSON.stringify(this.analyticsBuffer, null, 2), 'utf8');
      
      console.log(`[PrivacyManager] Flushed ${this.analyticsBuffer.length} events to ${filename}`);
      this.analyticsBuffer = [];
    } catch (error) {
      console.error('[PrivacyManager] Failed to flush analytics:', error);
    }
  }

  /**
   * Get analytics summary
   * @returns {object} Analytics summary
   */
  async getAnalyticsSummary() {
    try {
      const files = await fs.readdir(this.dataPath);
      const analyticsFiles = files.filter(f => f.startsWith('analytics_'));

      let totalEvents = 0;
      const eventsByType = {};

      for (const file of analyticsFiles) {
        const filePath = path.join(this.dataPath, file);
        const data = await fs.readFile(filePath, 'utf8');
        const events = JSON.parse(data);

        totalEvents += events.length;

        for (const event of events) {
          eventsByType[event.type] = (eventsByType[event.type] || 0) + 1;
        }
      }

      return {
        totalEvents,
        eventsByType,
        filesCount: analyticsFiles.length,
        bufferSize: this.analyticsBuffer.length
      };
    } catch (error) {
      console.error('[PrivacyManager] Failed to get analytics summary:', error);
      return { totalEvents: 0, eventsByType: {}, filesCount: 0, bufferSize: 0 };
    }
  }

  /**
   * Export all collected data (GDPR right to access)
   * @returns {object} All collected data
   */
  async exportAllData() {
    try {
      const files = await fs.readdir(this.dataPath);
      const analyticsFiles = files.filter(f => f.startsWith('analytics_'));

      const allData = {
        settings: this.settings,
        events: []
      };

      for (const file of analyticsFiles) {
        const filePath = path.join(this.dataPath, file);
        const data = await fs.readFile(filePath, 'utf8');
        const events = JSON.parse(data);
        allData.events.push(...events);
      }

      return allData;
    } catch (error) {
      console.error('[PrivacyManager] Failed to export data:', error);
      throw error;
    }
  }

  /**
   * Delete all collected data (GDPR right to erasure)
   */
  async deleteAllData() {
    try {
      const files = await fs.readdir(this.dataPath);
      const analyticsFiles = files.filter(f => f.startsWith('analytics_'));

      for (const file of analyticsFiles) {
        const filePath = path.join(this.dataPath, file);
        await fs.unlink(filePath);
      }

      this.analyticsBuffer = [];

      console.log(`[PrivacyManager] Deleted ${analyticsFiles.length} analytics files`);
      return { deleted: analyticsFiles.length };
    } catch (error) {
      console.error('[PrivacyManager] Failed to delete data:', error);
      throw error;
    }
  }

  /**
   * Clean up old data based on retention policy
   */
  async cleanupOldData() {
    try {
      const files = await fs.readdir(this.dataPath);
      const analyticsFiles = files.filter(f => f.startsWith('analytics_'));

      let deleted = 0;

      for (const file of analyticsFiles) {
        const filePath = path.join(this.dataPath, file);
        const data = await fs.readFile(filePath, 'utf8');
        const events = JSON.parse(data);

        // Check if any events are within retention period
        const now = Date.now();
        const validEvents = events.filter(event => {
          const eventType = event.type;
          const retentionDays = this.settings.dataRetention[eventType] || 30;
          const retentionMs = retentionDays * 24 * 60 * 60 * 1000;
          return (now - event.timestamp) < retentionMs;
        });

        if (validEvents.length === 0) {
          // Delete file if all events are expired
          await fs.unlink(filePath);
          deleted++;
        } else if (validEvents.length < events.length) {
          // Update file with only valid events
          await fs.writeFile(filePath, JSON.stringify(validEvents, null, 2), 'utf8');
        }
      }

      if (deleted > 0) {
        console.log(`[PrivacyManager] Cleaned up ${deleted} expired analytics files`);
      }
    } catch (error) {
      console.error('[PrivacyManager] Failed to cleanup old data:', error);
    }
  }

  /**
   * Get privacy settings
   * @returns {object} Current privacy settings
   */
  getSettings() {
    return { ...this.settings };
  }

  /**
   * Get transparency report
   * @returns {object} Transparency report
   */
  async getTransparencyReport() {
    const summary = await this.getAnalyticsSummary();

    return {
      privacyMode: this.settings.privacyMode,
      consentGiven: this.settings.consentGiven,
      consentTimestamp: this.settings.consentTimestamp,
      granularConsent: { ...this.settings.granularConsent },
      dataRetention: { ...this.settings.dataRetention },
      analytics: summary,
      anonymization: {
        enabled: this.settings.anonymization.enabled,
        hasUserId: !!this.settings.anonymization.userId
      }
    };
  }
}

module.exports = PrivacyManager;

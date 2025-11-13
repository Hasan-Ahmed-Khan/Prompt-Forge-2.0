/**
 * SecurityService - Main security service integrating all security features
 */

const CredentialManager = require('./CredentialManager');
const SecureModelDownloader = require('./SecureModelDownloader');
const PrivacyManager = require('./PrivacyManager');

class SecurityService {
  constructor() {
    this.credentialManager = new CredentialManager();
    this.secureModelDownloader = new SecureModelDownloader(this.credentialManager);
    this.privacyManager = new PrivacyManager();
    this.initialized = false;
  }

  /**
   * Initialize security service
   */
  async initialize() {
    if (this.initialized) return;

    try {
      await this.credentialManager.initialize();
      await this.privacyManager.initialize();
      this.initialized = true;
      console.log('[SecurityService] Initialized successfully');
    } catch (error) {
      console.error('[SecurityService] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Get credential manager instance
   */
  getCredentialManager() {
    return this.credentialManager;
  }

  /**
   * Get secure model downloader instance
   */
  getSecureModelDownloader() {
    return this.secureModelDownloader;
  }

  /**
   * Store API key
   */
  async storeAPIKey(provider, apiKey) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.storeAPIKey(provider, apiKey);
  }

  /**
   * Get API key
   */
  async getAPIKey(provider) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.getAPIKey(provider);
  }

  /**
   * Delete API key
   */
  async deleteAPIKey(provider) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.deleteAPIKey(provider);
  }

  /**
   * List API key providers
   */
  async listAPIKeyProviders() {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.listAPIKeyProviders();
  }

  /**
   * Rotate API key
   */
  async rotateAPIKey(provider, newApiKey) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.rotateAPIKey(provider, newApiKey);
  }

  /**
   * Store encrypted configuration
   */
  async storeEncryptedConfig(config) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.storeEncryptedConfig(config);
  }

  /**
   * Load encrypted configuration
   */
  async loadEncryptedConfig() {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.loadEncryptedConfig();
  }

  /**
   * Download model with verification
   */
  async downloadModelSecurely(url, destination, options = {}) {
    if (!this.initialized) await this.initialize();
    return await this.secureModelDownloader.downloadWithVerification(url, destination, options);
  }

  /**
   * Download from HuggingFace with automatic verification
   */
  async downloadFromHuggingFace(repoId, filename, destination, options = {}) {
    if (!this.initialized) await this.initialize();
    return await this.secureModelDownloader.downloadFromHuggingFace(repoId, filename, destination, options);
  }

  /**
   * Verify model signature
   */
  async verifyModelSignature(filePath, expectedHash) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.verifyModelSignature(filePath, expectedHash);
  }

  /**
   * Calculate file hash
   */
  async calculateFileHash(filePath) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.calculateFileHash(filePath);
  }

  /**
   * Cleanup old keys
   */
  async cleanupOldKeys() {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.cleanupOldKeys();
  }

  /**
   * Export credentials
   */
  async exportCredentials() {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.exportCredentials();
  }

  /**
   * Import credentials
   */
  async importCredentials(encryptedBackup) {
    if (!this.initialized) await this.initialize();
    return await this.credentialManager.importCredentials(encryptedBackup);
  }

  /**
   * Get trusted sources
   */
  getTrustedSources() {
    return this.secureModelDownloader.getTrustedSources();
  }

  /**
   * Add trusted source
   */
  addTrustedSource(domain) {
    return this.secureModelDownloader.addTrustedSource(domain);
  }

  /**
   * Remove trusted source
   */
  removeTrustedSource(domain) {
    return this.secureModelDownloader.removeTrustedSource(domain);
  }

  // Privacy Manager methods

  /**
   * Get privacy manager instance
   */
  getPrivacyManager() {
    return this.privacyManager;
  }

  /**
   * Set privacy mode
   */
  async setPrivacyMode(mode) {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.setPrivacyMode(mode);
  }

  /**
   * Set consent
   */
  async setConsent(consent) {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.setConsent(consent);
  }

  /**
   * Set granular consent
   */
  async setGranularConsent(dataType, consent) {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.setGranularConsent(dataType, consent);
  }

  /**
   * Check if data collection is allowed
   */
  isDataCollectionAllowed(dataType) {
    return this.privacyManager.isDataCollectionAllowed(dataType);
  }

  /**
   * Record analytics event
   */
  async recordEvent(eventType, data) {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.recordEvent(eventType, data);
  }

  /**
   * Get analytics summary
   */
  async getAnalyticsSummary() {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.getAnalyticsSummary();
  }

  /**
   * Export all data (GDPR)
   */
  async exportAllData() {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.exportAllData();
  }

  /**
   * Delete all data (GDPR)
   */
  async deleteAllData() {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.deleteAllData();
  }

  /**
   * Get privacy settings
   */
  getPrivacySettings() {
    return this.privacyManager.getSettings();
  }

  /**
   * Get transparency report
   */
  async getTransparencyReport() {
    if (!this.initialized) await this.initialize();
    return await this.privacyManager.getTransparencyReport();
  }
}

module.exports = SecurityService;

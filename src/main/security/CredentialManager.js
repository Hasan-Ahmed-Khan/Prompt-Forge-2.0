/**
 * CredentialManager - Secure credential storage using OS native keychain
 * 
 * Integrates with:
 * - Windows Credential Manager
 * - macOS Keychain
 * - Linux Secret Service (libsecret)
 */

const keytar = require('keytar');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const fsPromises = require('fs').promises;
const { app } = require('electron');

class CredentialManager {
  constructor() {
    this.serviceName = 'PromptForge';
    this.encryptionKey = null;
    this.configPath = path.join(app.getPath('userData'), 'secure-config.enc');
    this.initialized = false;
  }

  /**
   * Initialize the credential manager
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Generate or retrieve encryption key for local encrypted storage
      this.encryptionKey = await this.getOrCreateEncryptionKey();
      this.initialized = true;
      console.log('[CredentialManager] Initialized successfully');
    } catch (error) {
      console.error('[CredentialManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Get or create master encryption key stored in OS keychain
   */
  async getOrCreateEncryptionKey() {
    try {
      // Try to retrieve existing key from OS keychain
      let key = await keytar.getPassword(this.serviceName, 'master-encryption-key');
      
      if (!key) {
        // Generate new 256-bit key
        key = crypto.randomBytes(32).toString('hex');
        await keytar.setPassword(this.serviceName, 'master-encryption-key', key);
        console.log('[CredentialManager] Generated new master encryption key');
      }
      
      return Buffer.from(key, 'hex');
    } catch (error) {
      console.error('[CredentialManager] Failed to get/create encryption key:', error);
      throw new Error('Failed to initialize secure storage');
    }
  }

  /**
   * Store API key securely in OS keychain
   * @param {string} provider - Provider name (e.g., 'openai', 'runpod', 'huggingface')
   * @param {string} apiKey - API key to store
   */
  async storeAPIKey(provider, apiKey) {
    if (!this.initialized) await this.initialize();

    try {
      // Try keytar first
      if (keytar) {
        await keytar.setPassword(this.serviceName, `api-key-${provider}`, apiKey);
        console.log(`[CredentialManager] Stored API key for ${provider} in keychain`);
      } else {
        // Fallback to file storage
        const configPath = path.join(app.getPath('userData'), 'api-keys.json');
        let keys = {};
        try {
          if (fs.existsSync(configPath)) {
            keys = JSON.parse(fs.readFileSync(configPath, 'utf8'));
          }
        } catch (err) {
          console.warn('[CredentialManager] Could not read existing keys:', err.message);
        }
        keys[provider] = apiKey;
        fs.writeFileSync(configPath, JSON.stringify(keys, null, 2));
        console.log(`[CredentialManager] Stored API key for ${provider} in file`);
      }
      return { success: true };
    } catch (error) {
      console.error(`[CredentialManager] Failed to store API key for ${provider}:`, error);
      throw new Error(`Failed to store API key: ${error.message}`);
    }
  }

  /**
   * Retrieve API key from OS keychain
   * @param {string} provider - Provider name
   * @returns {string|null} API key or null if not found
   */
  async getAPIKey(provider) {
    if (!this.initialized) await this.initialize();

    try {
      // Try keytar first
      if (keytar) {
        const apiKey = await keytar.getPassword(this.serviceName, `api-key-${provider}`);
        if (apiKey) return apiKey;
      }
      
      // Fallback to file storage
      const configPath = path.join(app.getPath('userData'), 'api-keys.json');
      if (fs.existsSync(configPath)) {
        const keys = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        return keys[provider] || null;
      }
      
      return null;
    } catch (error) {
      console.error(`[CredentialManager] Failed to retrieve API key for ${provider}:`, error);
      return null;
    }
  }

  /**
   * Delete API key from OS keychain
   * @param {string} provider - Provider name
   */
  async deleteAPIKey(provider) {
    if (!this.initialized) await this.initialize();

    try {
      const deleted = await keytar.deletePassword(this.serviceName, `api-key-${provider}`);
      console.log(`[CredentialManager] Deleted API key for ${provider}: ${deleted}`);
      return { success: deleted };
    } catch (error) {
      console.error(`[CredentialManager] Failed to delete API key for ${provider}:`, error);
      throw new Error(`Failed to delete API key: ${error.message}`);
    }
  }

  /**
   * List all stored API key providers
   * @returns {string[]} Array of provider names
   */
  async listAPIKeyProviders() {
    if (!this.initialized) await this.initialize();

    try {
      const credentials = await keytar.findCredentials(this.serviceName);
      const providers = credentials
        .filter(cred => cred.account.startsWith('api-key-'))
        .map(cred => cred.account.replace('api-key-', ''));
      
      return providers;
    } catch (error) {
      console.error('[CredentialManager] Failed to list API key providers:', error);
      return [];
    }
  }

  /**
   * Rotate API key for a provider
   * @param {string} provider - Provider name
   * @param {string} newApiKey - New API key
   */
  async rotateAPIKey(provider, newApiKey) {
    if (!this.initialized) await this.initialize();

    try {
      // Store old key with timestamp for audit
      const oldKey = await this.getAPIKey(provider);
      if (oldKey) {
        const timestamp = Date.now();
        await keytar.setPassword(
          this.serviceName,
          `api-key-${provider}-old-${timestamp}`,
          oldKey
        );
      }

      // Store new key
      await this.storeAPIKey(provider, newApiKey);
      
      console.log(`[CredentialManager] Rotated API key for ${provider}`);
      return { success: true, rotatedAt: Date.now() };
    } catch (error) {
      console.error(`[CredentialManager] Failed to rotate API key for ${provider}:`, error);
      throw new Error(`Failed to rotate API key: ${error.message}`);
    }
  }

  /**
   * Encrypt sensitive configuration data
   * @param {object} data - Data to encrypt
   * @returns {string} Encrypted data as base64
   */
  encrypt(data) {
    if (!this.initialized || !this.encryptionKey) {
      throw new Error('CredentialManager not initialized');
    }

    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv);
      
      const jsonData = JSON.stringify(data);
      let encrypted = cipher.update(jsonData, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      // Combine iv, authTag, and encrypted data
      const result = {
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
        data: encrypted
      };
      
      return Buffer.from(JSON.stringify(result)).toString('base64');
    } catch (error) {
      console.error('[CredentialManager] Encryption failed:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt sensitive configuration data
   * @param {string} encryptedData - Encrypted data as base64
   * @returns {object} Decrypted data
   */
  decrypt(encryptedData) {
    if (!this.initialized || !this.encryptionKey) {
      throw new Error('CredentialManager not initialized');
    }

    try {
      const parsed = JSON.parse(Buffer.from(encryptedData, 'base64').toString('utf8'));
      const iv = Buffer.from(parsed.iv, 'hex');
      const authTag = Buffer.from(parsed.authTag, 'hex');
      
      const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(parsed.data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('[CredentialManager] Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Store encrypted configuration
   * @param {object} config - Configuration object to store
   */
  async storeEncryptedConfig(config) {
    if (!this.initialized) await this.initialize();

    try {
      const encrypted = this.encrypt(config);
      await fsPromises.writeFile(this.configPath, encrypted, 'utf8');
      console.log('[CredentialManager] Stored encrypted configuration');
      return { success: true };
    } catch (error) {
      console.error('[CredentialManager] Failed to store encrypted config:', error);
      throw new Error(`Failed to store encrypted config: ${error.message}`);
    }
  }

  /**
   * Load encrypted configuration
   * @returns {object|null} Configuration object or null if not found
   */
  async loadEncryptedConfig() {
    if (!this.initialized) await this.initialize();

    try {
      const encrypted = await fsPromises.readFile(this.configPath, 'utf8');
      const config = this.decrypt(encrypted);
      console.log('[CredentialManager] Loaded encrypted configuration');
      return config;
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('[CredentialManager] No encrypted config found');
        return null;
      }
      console.error('[CredentialManager] Failed to load encrypted config:', error);
      throw new Error(`Failed to load encrypted config: ${error.message}`);
    }
  }

  /**
   * Verify model file signature (SHA-256 hash)
   * @param {string} filePath - Path to model file
   * @param {string} expectedHash - Expected SHA-256 hash
   * @returns {boolean} True if signature matches
   */
  async verifyModelSignature(filePath, expectedHash) {
    try {
      const fileBuffer = await fsPromises.readFile(filePath);
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      
      const isValid = hash === expectedHash.toLowerCase();
      
      if (isValid) {
        console.log(`[CredentialManager] Model signature verified: ${path.basename(filePath)}`);
      } else {
        console.warn(`[CredentialManager] Model signature mismatch: ${path.basename(filePath)}`);
        console.warn(`Expected: ${expectedHash}`);
        console.warn(`Got: ${hash}`);
      }
      
      return isValid;
    } catch (error) {
      console.error('[CredentialManager] Failed to verify model signature:', error);
      return false;
    }
  }

  /**
   * Calculate SHA-256 hash of a file
   * @param {string} filePath - Path to file
   * @returns {string} SHA-256 hash
   */
  async calculateFileHash(filePath) {
    try {
      const fileBuffer = await fsPromises.readFile(filePath);
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      return hash;
    } catch (error) {
      console.error('[CredentialManager] Failed to calculate file hash:', error);
      throw error;
    }
  }

  /**
   * Clean up old rotated keys (older than 30 days)
   */
  async cleanupOldKeys() {
    if (!this.initialized) await this.initialize();

    try {
      const credentials = await keytar.findCredentials(this.serviceName);
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      let cleaned = 0;

      for (const cred of credentials) {
        const match = cred.account.match(/^api-key-.*-old-(\d+)$/);
        if (match) {
          const timestamp = parseInt(match[1]);
          if (timestamp < thirtyDaysAgo) {
            await keytar.deletePassword(this.serviceName, cred.account);
            cleaned++;
          }
        }
      }

      console.log(`[CredentialManager] Cleaned up ${cleaned} old API keys`);
      return { success: true, cleaned };
    } catch (error) {
      console.error('[CredentialManager] Failed to cleanup old keys:', error);
      return { success: false, cleaned: 0 };
    }
  }

  /**
   * Export credentials for backup (encrypted)
   * @returns {string} Encrypted backup data
   */
  async exportCredentials() {
    if (!this.initialized) await this.initialize();

    try {
      const credentials = await keytar.findCredentials(this.serviceName);
      const exportData = {
        version: '1.0',
        timestamp: Date.now(),
        credentials: credentials
          .filter(cred => cred.account.startsWith('api-key-') && !cred.account.includes('-old-'))
          .map(cred => ({
            provider: cred.account.replace('api-key-', ''),
            key: cred.password
          }))
      };

      return this.encrypt(exportData);
    } catch (error) {
      console.error('[CredentialManager] Failed to export credentials:', error);
      throw new Error('Failed to export credentials');
    }
  }

  /**
   * Import credentials from backup (encrypted)
   * @param {string} encryptedBackup - Encrypted backup data
   */
  async importCredentials(encryptedBackup) {
    if (!this.initialized) await this.initialize();

    try {
      const exportData = this.decrypt(encryptedBackup);
      
      if (exportData.version !== '1.0') {
        throw new Error('Unsupported backup version');
      }

      let imported = 0;
      for (const cred of exportData.credentials) {
        await this.storeAPIKey(cred.provider, cred.key);
        imported++;
      }

      console.log(`[CredentialManager] Imported ${imported} credentials`);
      return { success: true, imported };
    } catch (error) {
      console.error('[CredentialManager] Failed to import credentials:', error);
      throw new Error('Failed to import credentials');
    }
  }
}

module.exports = CredentialManager;

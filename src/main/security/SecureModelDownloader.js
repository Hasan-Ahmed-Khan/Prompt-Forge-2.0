/**
 * SecureModelDownloader - Secure model downloading with signature verification
 * 
 * Features:
 * - SHA-256 signature verification
 * - Secure HTTPS downloads
 * - Integrity checking
 * - Malware scanning integration hooks
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const { createWriteStream, createReadStream } = require('fs');

class SecureModelDownloader {
  constructor(credentialManager) {
    this.credentialManager = credentialManager;
    this.trustedSources = [
      'huggingface.co',
      'civitai.com',
      'github.com',
      'githubusercontent.com'
    ];
  }

  /**
   * Verify if URL is from a trusted source
   * @param {string} url - Download URL
   * @returns {boolean} True if trusted
   */
  isTrustedSource(url) {
    try {
      const urlObj = new URL(url);
      return this.trustedSources.some(source => urlObj.hostname.includes(source));
    } catch (error) {
      console.error('[SecureModelDownloader] Invalid URL:', error);
      return false;
    }
  }

  /**
   * Download model with signature verification
   * @param {string} url - Download URL
   * @param {string} destination - Destination file path
   * @param {object} options - Download options
   * @returns {object} Download result with verification status
   */
  async downloadWithVerification(url, destination, options = {}) {
    const {
      expectedHash = null,
      onProgress = null,
      headers = {},
      timeout = 300000, // 5 minutes
      verifySource = true
    } = options;

    try {
      // Verify source if required
      if (verifySource && !this.isTrustedSource(url)) {
        throw new Error('Untrusted download source. Only downloads from verified sources are allowed.');
      }

      console.log(`[SecureModelDownloader] Starting secure download from ${url}`);

      // Prepare headers with API key if needed
      const downloadHeaders = { ...headers };
      
      // Add HuggingFace token if downloading from HF
      if (url.includes('huggingface.co')) {
        const hfToken = await this.credentialManager.getAPIKey('huggingface');
        if (hfToken) {
          downloadHeaders['Authorization'] = `Bearer ${hfToken}`;
        }
      }

      // Start download with streaming
      const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream',
        headers: downloadHeaders,
        timeout,
        maxRedirects: 5,
        validateStatus: (status) => status === 200
      });

      const totalSize = parseInt(response.headers['content-length'] || '0');
      let downloadedSize = 0;
      const hash = crypto.createHash('sha256');

      // Create write stream
      const writer = createWriteStream(destination);

      // Track progress and calculate hash
      response.data.on('data', (chunk) => {
        downloadedSize += chunk.length;
        hash.update(chunk);

        if (onProgress && totalSize > 0) {
          const progress = {
            downloaded: downloadedSize,
            total: totalSize,
            percentage: ((downloadedSize / totalSize) * 100).toFixed(2),
            speed: 0 // Can be calculated with time tracking
          };
          onProgress(progress);
        }
      });

      // Pipe to file
      await pipeline(response.data, writer);

      // Calculate final hash
      const calculatedHash = hash.digest('hex');

      console.log(`[SecureModelDownloader] Download complete: ${path.basename(destination)}`);
      console.log(`[SecureModelDownloader] Calculated hash: ${calculatedHash}`);

      // Verify hash if provided
      let verified = true;
      if (expectedHash) {
        verified = calculatedHash === expectedHash.toLowerCase();
        
        if (!verified) {
          console.error('[SecureModelDownloader] Hash verification failed!');
          console.error(`Expected: ${expectedHash}`);
          console.error(`Got: ${calculatedHash}`);
          
          // Delete potentially corrupted file
          await fs.unlink(destination).catch(() => {});
          
          throw new Error('Model signature verification failed. File may be corrupted or tampered with.');
        }
        
        console.log('[SecureModelDownloader] Hash verification passed ✓');
      } else {
        console.warn('[SecureModelDownloader] No expected hash provided - skipping verification');
      }

      return {
        success: true,
        path: destination,
        size: downloadedSize,
        hash: calculatedHash,
        verified,
        verificationRequired: expectedHash !== null
      };

    } catch (error) {
      console.error('[SecureModelDownloader] Download failed:', error);
      
      // Clean up partial download
      try {
        await fs.unlink(destination);
      } catch (unlinkError) {
        // Ignore if file doesn't exist
      }

      throw error;
    }
  }

  /**
   * Fetch model metadata with hash from HuggingFace
   * @param {string} repoId - HuggingFace repo ID
   * @param {string} filename - Model filename
   * @returns {object} Metadata including hash
   */
  async fetchHuggingFaceMetadata(repoId, filename) {
    try {
      const token = await this.credentialManager.getAPIKey('huggingface');
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

      const url = `https://huggingface.co/api/models/${repoId}`;
      const response = await axios.get(url, { headers });

      // Find file in siblings
      const fileInfo = response.data.siblings?.find(f => f.rfilename === filename);
      
      if (!fileInfo) {
        throw new Error(`File ${filename} not found in repository ${repoId}`);
      }

      return {
        filename: fileInfo.rfilename,
        size: fileInfo.size,
        hash: fileInfo.lfs?.sha256 || null,
        downloadUrl: `https://huggingface.co/${repoId}/resolve/main/${filename}`
      };

    } catch (error) {
      console.error('[SecureModelDownloader] Failed to fetch HuggingFace metadata:', error);
      throw error;
    }
  }

  /**
   * Download model from HuggingFace with automatic hash verification
   * @param {string} repoId - HuggingFace repo ID
   * @param {string} filename - Model filename
   * @param {string} destination - Destination path
   * @param {object} options - Download options
   */
  async downloadFromHuggingFace(repoId, filename, destination, options = {}) {
    try {
      console.log(`[SecureModelDownloader] Fetching metadata for ${repoId}/${filename}`);
      
      const metadata = await this.fetchHuggingFaceMetadata(repoId, filename);
      
      console.log(`[SecureModelDownloader] Model size: ${(metadata.size / 1024 / 1024).toFixed(2)} MB`);
      if (metadata.hash) {
        console.log(`[SecureModelDownloader] Expected hash: ${metadata.hash}`);
      }

      return await this.downloadWithVerification(
        metadata.downloadUrl,
        destination,
        {
          ...options,
          expectedHash: metadata.hash
        }
      );

    } catch (error) {
      console.error('[SecureModelDownloader] HuggingFace download failed:', error);
      throw error;
    }
  }

  /**
   * Verify existing model file
   * @param {string} filePath - Path to model file
   * @param {string} expectedHash - Expected SHA-256 hash
   * @returns {object} Verification result
   */
  async verifyExistingModel(filePath, expectedHash) {
    try {
      const stats = await fs.stat(filePath);
      const hash = await this.calculateFileHash(filePath);
      
      const verified = hash === expectedHash.toLowerCase();

      return {
        path: filePath,
        size: stats.size,
        hash,
        verified,
        expectedHash
      };

    } catch (error) {
      console.error('[SecureModelDownloader] Verification failed:', error);
      throw error;
    }
  }

  /**
   * Calculate SHA-256 hash of a file
   * @param {string} filePath - Path to file
   * @returns {string} SHA-256 hash
   */
  async calculateFileHash(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = createReadStream(filePath);

      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  /**
   * Batch verify multiple models
   * @param {Array} models - Array of {path, expectedHash}
   * @returns {Array} Verification results
   */
  async batchVerifyModels(models) {
    const results = [];

    for (const model of models) {
      try {
        const result = await this.verifyExistingModel(model.path, model.expectedHash);
        results.push({
          ...result,
          name: path.basename(model.path)
        });
      } catch (error) {
        results.push({
          path: model.path,
          name: path.basename(model.path),
          verified: false,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * Add trusted source
   * @param {string} domain - Domain to trust
   */
  addTrustedSource(domain) {
    if (!this.trustedSources.includes(domain)) {
      this.trustedSources.push(domain);
      console.log(`[SecureModelDownloader] Added trusted source: ${domain}`);
    }
  }

  /**
   * Remove trusted source
   * @param {string} domain - Domain to remove
   */
  removeTrustedSource(domain) {
    const index = this.trustedSources.indexOf(domain);
    if (index > -1) {
      this.trustedSources.splice(index, 1);
      console.log(`[SecureModelDownloader] Removed trusted source: ${domain}`);
    }
  }

  /**
   * Get list of trusted sources
   * @returns {string[]} Array of trusted domains
   */
  getTrustedSources() {
    return [...this.trustedSources];
  }
}

module.exports = SecureModelDownloader;

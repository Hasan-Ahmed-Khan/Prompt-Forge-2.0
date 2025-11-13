const fs = require('fs').promises;
const path = require('path');
const os = require('os');

/**
 * Setup Manager
 * Manages first-run setup status and onboarding data
 */
class SetupManager {
  constructor() {
    this.setupFilePath = path.join(os.homedir(), 'PromptForge', 'setup.json');
    this.setupData = null;
  }

  /**
   * Initialize setup manager
   */
  async initialize() {
    try {
      await this.ensureSetupDirectory();
      await this.loadSetupData();
    } catch (error) {
      console.error('Failed to initialize setup manager:', error);
    }
  }

  /**
   * Ensure setup directory exists
   */
  async ensureSetupDirectory() {
    const dir = path.dirname(this.setupFilePath);
    try {
      await fs.access(dir);
    } catch {
      await fs.mkdir(dir, { recursive: true });
    }
  }

  /**
   * Load setup data from file
   */
  async loadSetupData() {
    try {
      const data = await fs.readFile(this.setupFilePath, 'utf8');
      this.setupData = JSON.parse(data);
      return this.setupData;
    } catch (error) {
      // File doesn't exist or is invalid - first run
      this.setupData = null;
      return null;
    }
  }

  /**
   * Get setup status
   */
  async getSetupStatus() {
    if (!this.setupData) {
      await this.loadSetupData();
    }
    return this.setupData;
  }

  /**
   * Save setup status
   */
  async saveSetupStatus(data) {
    try {
      await this.ensureSetupDirectory();
      
      // Merge with existing data if available
      const existingData = await this.loadSetupData();
      this.setupData = {
        ...existingData,
        ...data,
        lastUpdated: new Date().toISOString()
      };

      await fs.writeFile(
        this.setupFilePath,
        JSON.stringify(this.setupData, null, 2),
        'utf8'
      );

      return this.setupData;
    } catch (error) {
      console.error('Failed to save setup status:', error);
      throw error;
    }
  }

  /**
   * Update setup status (partial update)
   */
  async updateSetupStatus(updates) {
    try {
      const currentData = await this.getSetupStatus();
      const updatedData = {
        ...currentData,
        ...updates,
        lastUpdated: new Date().toISOString()
      };

      await fs.writeFile(
        this.setupFilePath,
        JSON.stringify(updatedData, null, 2),
        'utf8'
      );

      this.setupData = updatedData;
      return this.setupData;
    } catch (error) {
      console.error('Failed to update setup status:', error);
      throw error;
    }
  }

  /**
   * Reset setup (for testing or re-onboarding)
   */
  async resetSetup() {
    try {
      await fs.unlink(this.setupFilePath);
      this.setupData = null;
      return true;
    } catch (error) {
      console.error('Failed to reset setup:', error);
      return false;
    }
  }

  /**
   * Check if setup is complete
   */
  async isSetupComplete() {
    const status = await this.getSetupStatus();
    return status && status.completed === true;
  }

  /**
   * Mark tutorial as completed
   */
  async markTutorialComplete(tutorialId) {
    const status = await this.getSetupStatus();
    const completedTutorials = status?.completedTutorials || [];
    
    if (!completedTutorials.includes(tutorialId)) {
      completedTutorials.push(tutorialId);
      await this.updateSetupStatus({ completedTutorials });
    }

    return completedTutorials;
  }

  /**
   * Get completed tutorials
   */
  async getCompletedTutorials() {
    const status = await this.getSetupStatus();
    return status?.completedTutorials || [];
  }

  /**
   * Update user preferences
   */
  async updatePreferences(preferences) {
    const status = await this.getSetupStatus();
    const currentPreferences = status?.preferences || {};
    
    const updatedPreferences = {
      ...currentPreferences,
      ...preferences
    };

    await this.updateSetupStatus({ preferences: updatedPreferences });
    return updatedPreferences;
  }

  /**
   * Get user preferences
   */
  async getPreferences() {
    const status = await this.getSetupStatus();
    return status?.preferences || {
      autoSave: true,
      showTutorials: true,
      enableTelemetry: false,
      theme: 'dark'
    };
  }
}

// Export singleton instance
const setupManager = new SetupManager();
module.exports = setupManager;

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

/**
 * User feedback collection and bug reporting system
 */
class FeedbackCollector {
  constructor(logger, options = {}) {
    this.logger = logger;
    this.feedbackDir = options.feedbackDir || path.join(app.getPath('userData'), 'feedback');
    this.enabled = options.enabled !== false;
    this.maxFeedbackItems = options.maxFeedbackItems || 100;
    
    this.ensureFeedbackDirectory();
  }

  /**
   * Ensure feedback directory exists
   */
  ensureFeedbackDirectory() {
    if (!fs.existsSync(this.feedbackDir)) {
      fs.mkdirSync(this.feedbackDir, { recursive: true });
    }
  }

  /**
   * Submit feedback
   */
  submitFeedback(feedback) {
    if (!this.enabled) {
      return { success: false, error: 'Feedback collection is disabled' };
    }

    try {
      const feedbackItem = {
        id: this.generateId(),
        timestamp: Date.now(),
        type: feedback.type || 'general',
        category: feedback.category || 'other',
        subject: feedback.subject || '',
        message: feedback.message || '',
        rating: feedback.rating || null,
        email: feedback.email || null,
        attachments: feedback.attachments || [],
        systemInfo: this.getSystemInfo(),
        appInfo: this.getAppInfo(),
        metadata: feedback.metadata || {}
      };

      // Validate feedback
      const validation = this.validateFeedback(feedbackItem);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Save feedback
      this.saveFeedback(feedbackItem);

      this.logger.info('Feedback submitted', {
        id: feedbackItem.id,
        type: feedbackItem.type,
        category: feedbackItem.category
      });

      return {
        success: true,
        id: feedbackItem.id,
        message: 'Thank you for your feedback!'
      };
    } catch (error) {
      this.logger.error('Failed to submit feedback', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Submit bug report
   */
  submitBugReport(bugReport) {
    const feedback = {
      type: 'bug',
      category: bugReport.category || 'bug',
      subject: bugReport.title || 'Bug Report',
      message: bugReport.description || '',
      metadata: {
        severity: bugReport.severity || 'medium',
        reproducible: bugReport.reproducible || false,
        stepsToReproduce: bugReport.stepsToReproduce || [],
        expectedBehavior: bugReport.expectedBehavior || '',
        actualBehavior: bugReport.actualBehavior || '',
        logs: bugReport.logs || null,
        screenshots: bugReport.screenshots || []
      },
      ...bugReport
    };

    return this.submitFeedback(feedback);
  }

  /**
   * Submit feature request
   */
  submitFeatureRequest(featureRequest) {
    const feedback = {
      type: 'feature',
      category: 'feature-request',
      subject: featureRequest.title || 'Feature Request',
      message: featureRequest.description || '',
      metadata: {
        priority: featureRequest.priority || 'medium',
        useCase: featureRequest.useCase || '',
        alternatives: featureRequest.alternatives || ''
      },
      ...featureRequest
    };

    return this.submitFeedback(feedback);
  }

  /**
   * Validate feedback
   */
  validateFeedback(feedback) {
    if (!feedback.message || feedback.message.trim().length === 0) {
      return { valid: false, error: 'Message is required' };
    }

    if (feedback.message.length > 5000) {
      return { valid: false, error: 'Message is too long (max 5000 characters)' };
    }

    if (feedback.email && !this.isValidEmail(feedback.email)) {
      return { valid: false, error: 'Invalid email address' };
    }

    if (feedback.rating && (feedback.rating < 1 || feedback.rating > 5)) {
      return { valid: false, error: 'Rating must be between 1 and 5' };
    }

    return { valid: true };
  }

  /**
   * Validate email address
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Generate unique ID
   */
  generateId() {
    return `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get system information
   */
  getSystemInfo() {
    const os = require('os');
    return {
      platform: process.platform,
      arch: process.arch,
      version: os.release(),
      cpus: os.cpus().length,
      memory: os.totalmem(),
      nodeVersion: process.version,
      electronVersion: process.versions.electron
    };
  }

  /**
   * Get app information
   */
  getAppInfo() {
    return {
      name: app.getName(),
      version: app.getVersion(),
      locale: app.getLocale()
    };
  }

  /**
   * Save feedback
   */
  saveFeedback(feedback) {
    const filename = `${feedback.id}.json`;
    const filepath = path.join(this.feedbackDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(feedback, null, 2));
    this.cleanOldFeedback();
  }

  /**
   * Clean old feedback
   */
  cleanOldFeedback() {
    try {
      const files = fs.readdirSync(this.feedbackDir)
        .filter(f => f.startsWith('feedback-') && f.endsWith('.json'))
        .map(f => ({
          name: f,
          path: path.join(this.feedbackDir, f),
          time: fs.statSync(path.join(this.feedbackDir, f)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      if (files.length > this.maxFeedbackItems) {
        const toDelete = files.slice(this.maxFeedbackItems);
        toDelete.forEach(file => {
          try {
            fs.unlinkSync(file.path);
          } catch (error) {
            this.logger.error(`Failed to delete old feedback: ${file.name}`, error);
          }
        });
      }
    } catch (error) {
      this.logger.error('Failed to clean old feedback', error);
    }
  }

  /**
   * Get all feedback
   */
  getAllFeedback() {
    try {
      return fs.readdirSync(this.feedbackDir)
        .filter(f => f.startsWith('feedback-') && f.endsWith('.json'))
        .map(f => {
          const filepath = path.join(this.feedbackDir, f);
          const content = fs.readFileSync(filepath, 'utf8');
          return JSON.parse(content);
        })
        .sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      this.logger.error('Failed to get feedback', error);
      return [];
    }
  }

  /**
   * Get feedback by ID
   */
  getFeedbackById(id) {
    try {
      const filename = `${id}.json`;
      const filepath = path.join(this.feedbackDir, filename);
      
      if (!fs.existsSync(filepath)) {
        return null;
      }

      const content = fs.readFileSync(filepath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      this.logger.error('Failed to get feedback by ID', error);
      return null;
    }
  }

  /**
   * Get feedback statistics
   */
  getStatistics() {
    const allFeedback = this.getAllFeedback();

    const stats = {
      total: allFeedback.length,
      byType: {},
      byCategory: {},
      averageRating: 0,
      recentFeedback: allFeedback.slice(0, 5)
    };

    let ratingSum = 0;
    let ratingCount = 0;

    allFeedback.forEach(feedback => {
      // Count by type
      stats.byType[feedback.type] = (stats.byType[feedback.type] || 0) + 1;

      // Count by category
      stats.byCategory[feedback.category] = (stats.byCategory[feedback.category] || 0) + 1;

      // Calculate average rating
      if (feedback.rating) {
        ratingSum += feedback.rating;
        ratingCount++;
      }
    });

    if (ratingCount > 0) {
      stats.averageRating = ratingSum / ratingCount;
    }

    return stats;
  }

  /**
   * Export feedback
   */
  exportFeedback(outputPath) {
    try {
      const allFeedback = this.getAllFeedback();
      const exportData = {
        exported_at: Date.now(),
        total: allFeedback.length,
        feedback: allFeedback
      };

      fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));

      this.logger.info('Feedback exported', { path: outputPath, count: allFeedback.length });
      return { success: true, path: outputPath, count: allFeedback.length };
    } catch (error) {
      this.logger.error('Failed to export feedback', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete feedback
   */
  deleteFeedback(id) {
    try {
      const filename = `${id}.json`;
      const filepath = path.join(this.feedbackDir, filename);

      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        this.logger.info('Feedback deleted', { id });
        return { success: true };
      }

      return { success: false, error: 'Feedback not found' };
    } catch (error) {
      this.logger.error('Failed to delete feedback', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear all feedback
   */
  clearAllFeedback() {
    try {
      const files = fs.readdirSync(this.feedbackDir)
        .filter(f => f.startsWith('feedback-') && f.endsWith('.json'));

      files.forEach(f => {
        fs.unlinkSync(path.join(this.feedbackDir, f));
      });

      this.logger.info('All feedback cleared', { count: files.length });
      return { success: true, cleared: files.length };
    } catch (error) {
      this.logger.error('Failed to clear feedback', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = FeedbackCollector;

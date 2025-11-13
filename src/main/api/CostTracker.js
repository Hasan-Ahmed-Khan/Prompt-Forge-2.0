/**
 * CostTracker - Track and manage API costs
 * Provides real-time cost estimation, usage tracking, and spending limits
 */

const { EventEmitter } = require('events');
const path = require('path');
const fs = require('fs').promises;
const os = require('os');

// Try to load Electron app, fallback to temp directory if not available
let app;
try {
  app = require('electron').app;
} catch (error) {
  // Not in Electron context, use temp directory
  app = {
    getPath: (name) => {
      if (name === 'userData') {
        return path.join(os.tmpdir(), 'promptforge-data');
      }
      return os.tmpdir();
    }
  };
}

class CostTracker extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.dataPath = options.dataPath || path.join(app.getPath('userData'), 'api-usage.json');
    this.limits = {
      daily: options.dailyLimit || null,
      monthly: options.monthlyLimit || null,
      perRequest: options.perRequestLimit || null
    };
    
    this.usage = {
      providers: {},
      daily: {},
      monthly: {},
      total: 0
    };
    
    this.alerts = {
      enabled: options.alertsEnabled !== false,
      thresholds: {
        daily: options.dailyAlertThreshold || 0.8,
        monthly: options.monthlyAlertThreshold || 0.8
      }
    };
    
    this.initialized = false;
  }

  /**
   * Initialize the cost tracker
   */
  async initialize() {
    if (this.initialized) return;

    try {
      await this.loadUsageData();
      this.initialized = true;
      console.log('[CostTracker] Initialized successfully');
    } catch (error) {
      console.error('[CostTracker] Initialization failed:', error);
      // Continue with empty usage data
      this.initialized = true;
    }
  }

  /**
   * Load usage data from disk
   */
  async loadUsageData() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      const parsed = JSON.parse(data);
      
      this.usage = parsed.usage || this.usage;
      this.limits = parsed.limits || this.limits;
      
      console.log('[CostTracker] Loaded usage data');
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error('[CostTracker] Failed to load usage data:', error);
      }
    }
  }

  /**
   * Save usage data to disk
   */
  async saveUsageData() {
    try {
      const data = {
        usage: this.usage,
        limits: this.limits,
        lastUpdated: new Date().toISOString()
      };
      
      await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      console.error('[CostTracker] Failed to save usage data:', error);
    }
  }

  /**
   * Track a request
   */
  async trackRequest(provider, type, model, cost, metadata = {}) {
    if (!this.initialized) await this.initialize();

    const now = new Date();
    const dateKey = this.getDateKey(now);
    const monthKey = this.getMonthKey(now);

    // Initialize provider tracking
    if (!this.usage.providers[provider]) {
      this.usage.providers[provider] = {
        total: 0,
        requests: 0,
        byType: {},
        byModel: {}
      };
    }

    // Initialize daily tracking
    if (!this.usage.daily[dateKey]) {
      this.usage.daily[dateKey] = {
        total: 0,
        byProvider: {}
      };
    }

    // Initialize monthly tracking
    if (!this.usage.monthly[monthKey]) {
      this.usage.monthly[monthKey] = {
        total: 0,
        byProvider: {}
      };
    }

    // Update provider stats
    this.usage.providers[provider].total += cost;
    this.usage.providers[provider].requests++;
    
    if (!this.usage.providers[provider].byType[type]) {
      this.usage.providers[provider].byType[type] = { total: 0, requests: 0 };
    }
    this.usage.providers[provider].byType[type].total += cost;
    this.usage.providers[provider].byType[type].requests++;
    
    if (!this.usage.providers[provider].byModel[model]) {
      this.usage.providers[provider].byModel[model] = { total: 0, requests: 0 };
    }
    this.usage.providers[provider].byModel[model].total += cost;
    this.usage.providers[provider].byModel[model].requests++;

    // Update daily stats
    this.usage.daily[dateKey].total += cost;
    if (!this.usage.daily[dateKey].byProvider[provider]) {
      this.usage.daily[dateKey].byProvider[provider] = 0;
    }
    this.usage.daily[dateKey].byProvider[provider] += cost;

    // Update monthly stats
    this.usage.monthly[monthKey].total += cost;
    if (!this.usage.monthly[monthKey].byProvider[provider]) {
      this.usage.monthly[monthKey].byProvider[provider] = 0;
    }
    this.usage.monthly[monthKey].byProvider[provider] += cost;

    // Update total
    this.usage.total += cost;

    // Check limits and emit alerts
    await this.checkLimits(cost);

    // Emit tracking event
    this.emit('request-tracked', {
      provider,
      type,
      model,
      cost,
      metadata,
      timestamp: now.toISOString()
    });

    // Save periodically
    await this.saveUsageData();

    return {
      cost,
      dailyTotal: this.usage.daily[dateKey].total,
      monthlyTotal: this.usage.monthly[monthKey].total,
      totalCost: this.usage.total
    };
  }

  /**
   * Check spending limits
   */
  async checkLimits(requestCost) {
    const now = new Date();
    const dateKey = this.getDateKey(now);
    const monthKey = this.getMonthKey(now);

    // Check per-request limit
    if (this.limits.perRequest && requestCost > this.limits.perRequest) {
      this.emit('limit-exceeded', {
        type: 'per-request',
        limit: this.limits.perRequest,
        actual: requestCost
      });
    }

    // Check daily limit
    if (this.limits.daily) {
      const dailyTotal = this.usage.daily[dateKey]?.total || 0;
      const dailyPercentage = dailyTotal / this.limits.daily;

      if (dailyTotal > this.limits.daily) {
        this.emit('limit-exceeded', {
          type: 'daily',
          limit: this.limits.daily,
          actual: dailyTotal
        });
      } else if (this.alerts.enabled && dailyPercentage >= this.alerts.thresholds.daily) {
        this.emit('limit-warning', {
          type: 'daily',
          limit: this.limits.daily,
          actual: dailyTotal,
          percentage: dailyPercentage
        });
      }
    }

    // Check monthly limit
    if (this.limits.monthly) {
      const monthlyTotal = this.usage.monthly[monthKey]?.total || 0;
      const monthlyPercentage = monthlyTotal / this.limits.monthly;

      if (monthlyTotal > this.limits.monthly) {
        this.emit('limit-exceeded', {
          type: 'monthly',
          limit: this.limits.monthly,
          actual: monthlyTotal
        });
      } else if (this.alerts.enabled && monthlyPercentage >= this.alerts.thresholds.monthly) {
        this.emit('limit-warning', {
          type: 'monthly',
          limit: this.limits.monthly,
          actual: monthlyTotal,
          percentage: monthlyPercentage
        });
      }
    }
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(provider, type, model, params) {
    // This would use the pricing information from the API clients
    // For now, return a placeholder
    return {
      estimated: 0,
      currency: 'USD'
    };
  }

  /**
   * Get usage statistics
   */
  getUsageStats(options = {}) {
    const { provider, period, startDate, endDate } = options;

    if (provider) {
      return this.usage.providers[provider] || null;
    }

    if (period === 'daily') {
      const dateKey = this.getDateKey(startDate || new Date());
      return this.usage.daily[dateKey] || null;
    }

    if (period === 'monthly') {
      const monthKey = this.getMonthKey(startDate || new Date());
      return this.usage.monthly[monthKey] || null;
    }

    if (period === 'range' && startDate && endDate) {
      return this.getUsageRange(startDate, endDate);
    }

    return {
      total: this.usage.total,
      providers: this.usage.providers,
      daily: this.usage.daily,
      monthly: this.usage.monthly
    };
  }

  /**
   * Get usage for a date range
   */
  getUsageRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    let total = 0;
    const byProvider = {};
    const byDate = {};

    // Iterate through daily usage
    for (const [dateKey, data] of Object.entries(this.usage.daily)) {
      const date = new Date(dateKey);
      
      if (date >= start && date <= end) {
        total += data.total;
        byDate[dateKey] = data.total;
        
        for (const [provider, cost] of Object.entries(data.byProvider)) {
          if (!byProvider[provider]) {
            byProvider[provider] = 0;
          }
          byProvider[provider] += cost;
        }
      }
    }

    return {
      total,
      byProvider,
      byDate,
      startDate: start.toISOString(),
      endDate: end.toISOString()
    };
  }

  /**
   * Get current month usage
   */
  getCurrentMonthUsage() {
    const monthKey = this.getMonthKey(new Date());
    return this.usage.monthly[monthKey] || { total: 0, byProvider: {} };
  }

  /**
   * Get today's usage
   */
  getTodayUsage() {
    const dateKey = this.getDateKey(new Date());
    return this.usage.daily[dateKey] || { total: 0, byProvider: {} };
  }

  /**
   * Set spending limits
   */
  async setLimits(limits) {
    if (limits.daily !== undefined) {
      this.limits.daily = limits.daily;
    }
    
    if (limits.monthly !== undefined) {
      this.limits.monthly = limits.monthly;
    }
    
    if (limits.perRequest !== undefined) {
      this.limits.perRequest = limits.perRequest;
    }

    await this.saveUsageData();
    
    this.emit('limits-updated', this.limits);
  }

  /**
   * Get spending limits
   */
  getLimits() {
    return { ...this.limits };
  }

  /**
   * Configure alerts
   */
  async configureAlerts(config) {
    if (config.enabled !== undefined) {
      this.alerts.enabled = config.enabled;
    }
    
    if (config.thresholds) {
      if (config.thresholds.daily !== undefined) {
        this.alerts.thresholds.daily = config.thresholds.daily;
      }
      
      if (config.thresholds.monthly !== undefined) {
        this.alerts.thresholds.monthly = config.thresholds.monthly;
      }
    }

    await this.saveUsageData();
    
    this.emit('alerts-configured', this.alerts);
  }

  /**
   * Get alert configuration
   */
  getAlertConfig() {
    return { ...this.alerts };
  }

  /**
   * Export usage data
   */
  async exportUsageData(format = 'json') {
    const data = {
      usage: this.usage,
      limits: this.limits,
      exportDate: new Date().toISOString()
    };

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    } else if (format === 'csv') {
      return this.convertToCSV(data);
    }

    throw new Error(`Unsupported export format: ${format}`);
  }

  /**
   * Convert usage data to CSV
   */
  convertToCSV(data) {
    const rows = [
      ['Date', 'Provider', 'Type', 'Model', 'Cost', 'Requests']
    ];

    // Add provider data
    for (const [provider, providerData] of Object.entries(data.usage.providers)) {
      for (const [type, typeData] of Object.entries(providerData.byType)) {
        rows.push([
          '',
          provider,
          type,
          '',
          typeData.total.toFixed(4),
          typeData.requests
        ]);
      }
    }

    return rows.map(row => row.join(',')).join('\n');
  }

  /**
   * Reset usage statistics
   */
  async resetUsageStats(options = {}) {
    if (options.provider) {
      delete this.usage.providers[options.provider];
    } else if (options.all) {
      this.usage = {
        providers: {},
        daily: {},
        monthly: {},
        total: 0
      };
    }

    await this.saveUsageData();
    
    this.emit('usage-reset', options);
  }

  /**
   * Get date key for daily tracking
   */
  getDateKey(date) {
    return date.toISOString().split('T')[0];
  }

  /**
   * Get month key for monthly tracking
   */
  getMonthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Compare costs between providers
   */
  compareProviders(type, model, params) {
    // This would compare costs across different providers
    // For the same type of request
    const comparisons = [];

    // Placeholder implementation
    return comparisons;
  }

  /**
   * Get monthly report
   */
  getMonthlyReport(year, month) {
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    const monthData = this.usage.monthly[monthKey];

    if (!monthData) {
      return null;
    }

    return {
      month: monthKey,
      total: monthData.total,
      byProvider: monthData.byProvider,
      averageDaily: monthData.total / new Date(year, month, 0).getDate(),
      limit: this.limits.monthly,
      percentageOfLimit: this.limits.monthly ? (monthData.total / this.limits.monthly) * 100 : null
    };
  }

  /**
   * Get cost trends
   */
  getCostTrends(days = 30) {
    const trends = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateKey = this.getDateKey(date);
      
      const dayData = this.usage.daily[dateKey] || { total: 0, byProvider: {} };
      
      trends.push({
        date: dateKey,
        total: dayData.total,
        byProvider: dayData.byProvider
      });
    }

    return trends;
  }
}

module.exports = CostTracker;

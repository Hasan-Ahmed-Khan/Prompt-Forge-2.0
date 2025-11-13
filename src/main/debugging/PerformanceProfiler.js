/**
 * Performance Profiler
 * Tracks and analyzes performance metrics for workflow execution
 */

class PerformanceProfiler {
  constructor(options = {}) {
    this.enabled = options.enabled !== false;
    this.profiles = new Map();
    this.maxProfiles = options.maxProfiles || 100;
    this.aggregateStats = {
      totalExecutions: 0,
      totalDuration: 0,
      nodeStats: new Map(),
      modelStats: new Map(),
    };
  }

  /**
   * Start profiling an execution
   */
  startExecution(promptId) {
    if (!this.enabled) return;

    this.profiles.set(promptId, {
      promptId,
      startTime: Date.now(),
      startMemory: process.memoryUsage(),
      nodes: new Map(),
      models: new Map(),
      cacheHits: 0,
      cacheMisses: 0,
      events: [],
    });
  }

  /**
   * Start profiling a node
   */
  startNode(promptId, nodeId, nodeType) {
    if (!this.enabled) return;

    const profile = this.profiles.get(promptId);
    if (!profile) return;

    profile.nodes.set(nodeId, {
      nodeId,
      nodeType,
      startTime: Date.now(),
      startMemory: process.memoryUsage(),
    });
  }

  /**
   * End profiling a node
   */
  endNode(promptId, nodeId, success = true, error = null) {
    if (!this.enabled) return;

    const profile = this.profiles.get(promptId);
    if (!profile) return;

    const nodeProfile = profile.nodes.get(nodeId);
    if (!nodeProfile) return;

    const endTime = Date.now();
    const endMemory = process.memoryUsage();

    nodeProfile.endTime = endTime;
    nodeProfile.duration = endTime - nodeProfile.startTime;
    nodeProfile.memoryDelta = {
      heapUsed: endMemory.heapUsed - nodeProfile.startMemory.heapUsed,
      external: endMemory.external - nodeProfile.startMemory.external,
    };
    nodeProfile.success = success;
    nodeProfile.error = error;

    // Update aggregate stats
    const nodeType = nodeProfile.nodeType;
    if (!this.aggregateStats.nodeStats.has(nodeType)) {
      this.aggregateStats.nodeStats.set(nodeType, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        minDuration: Infinity,
        maxDuration: 0,
        errors: 0,
      });
    }

    const stats = this.aggregateStats.nodeStats.get(nodeType);
    stats.count++;
    stats.totalDuration += nodeProfile.duration;
    stats.avgDuration = stats.totalDuration / stats.count;
    stats.minDuration = Math.min(stats.minDuration, nodeProfile.duration);
    stats.maxDuration = Math.max(stats.maxDuration, nodeProfile.duration);
    if (!success) stats.errors++;
  }

  /**
   * Record model loading
   */
  recordModelLoading(promptId, modelId, duration, size) {
    if (!this.enabled) return;

    const profile = this.profiles.get(promptId);
    if (!profile) return;

    profile.models.set(modelId, {
      modelId,
      duration,
      size,
      timestamp: Date.now(),
    });

    // Update aggregate stats
    if (!this.aggregateStats.modelStats.has(modelId)) {
      this.aggregateStats.modelStats.set(modelId, {
        loadCount: 0,
        totalLoadTime: 0,
        avgLoadTime: 0,
      });
    }

    const stats = this.aggregateStats.modelStats.get(modelId);
    stats.loadCount++;
    stats.totalLoadTime += duration;
    stats.avgLoadTime = stats.totalLoadTime / stats.loadCount;
  }

  /**
   * Record cache event
   */
  recordCacheEvent(promptId, hit) {
    if (!this.enabled) return;

    const profile = this.profiles.get(promptId);
    if (!profile) return;

    if (hit) {
      profile.cacheHits++;
    } else {
      profile.cacheMisses++;
    }
  }

  /**
   * Record custom event
   */
  recordEvent(promptId, eventType, data) {
    if (!this.enabled) return;

    const profile = this.profiles.get(promptId);
    if (!profile) return;

    profile.events.push({
      type: eventType,
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * End profiling an execution
   */
  endExecution(promptId, success = true, error = null) {
    if (!this.enabled) return null;

    const profile = this.profiles.get(promptId);
    if (!profile) return null;

    const endTime = Date.now();
    const endMemory = process.memoryUsage();

    profile.endTime = endTime;
    profile.duration = endTime - profile.startTime;
    profile.memoryDelta = {
      heapUsed: endMemory.heapUsed - profile.startMemory.heapUsed,
      external: endMemory.external - profile.startMemory.external,
    };
    profile.success = success;
    profile.error = error;

    // Calculate cache hit rate
    const totalCacheAccess = profile.cacheHits + profile.cacheMisses;
    profile.cacheHitRate = totalCacheAccess > 0 
      ? profile.cacheHits / totalCacheAccess 
      : 0;

    // Update aggregate stats
    this.aggregateStats.totalExecutions++;
    this.aggregateStats.totalDuration += profile.duration;

    // Cleanup old profiles
    if (this.profiles.size > this.maxProfiles) {
      const oldestKey = this.profiles.keys().next().value;
      this.profiles.delete(oldestKey);
    }

    return this.getExecutionProfile(promptId);
  }

  /**
   * Get execution profile
   */
  getExecutionProfile(promptId) {
    const profile = this.profiles.get(promptId);
    if (!profile) return null;

    return {
      promptId: profile.promptId,
      duration: profile.duration,
      startTime: profile.startTime,
      endTime: profile.endTime,
      memoryDelta: profile.memoryDelta,
      success: profile.success,
      error: profile.error,
      nodes: Array.from(profile.nodes.values()),
      models: Array.from(profile.models.values()),
      cacheHits: profile.cacheHits,
      cacheMisses: profile.cacheMisses,
      cacheHitRate: profile.cacheHitRate,
      events: profile.events,
    };
  }

  /**
   * Get node statistics
   */
  getNodeStatistics(nodeType = null) {
    if (nodeType) {
      return this.aggregateStats.nodeStats.get(nodeType) || null;
    }

    const stats = {};
    for (const [type, data] of this.aggregateStats.nodeStats.entries()) {
      stats[type] = data;
    }
    return stats;
  }

  /**
   * Get model statistics
   */
  getModelStatistics(modelId = null) {
    if (modelId) {
      return this.aggregateStats.modelStats.get(modelId) || null;
    }

    const stats = {};
    for (const [id, data] of this.aggregateStats.modelStats.entries()) {
      stats[id] = data;
    }
    return stats;
  }

  /**
   * Get aggregate statistics
   */
  getAggregateStatistics() {
    return {
      totalExecutions: this.aggregateStats.totalExecutions,
      totalDuration: this.aggregateStats.totalDuration,
      avgDuration: this.aggregateStats.totalExecutions > 0
        ? this.aggregateStats.totalDuration / this.aggregateStats.totalExecutions
        : 0,
      nodeStats: this.getNodeStatistics(),
      modelStats: this.getModelStatistics(),
    };
  }

  /**
   * Get performance bottlenecks
   */
  getBottlenecks(limit = 10) {
    const bottlenecks = [];

    // Find slowest node types
    for (const [nodeType, stats] of this.aggregateStats.nodeStats.entries()) {
      bottlenecks.push({
        type: 'node',
        name: nodeType,
        avgDuration: stats.avgDuration,
        maxDuration: stats.maxDuration,
        count: stats.count,
        impact: stats.avgDuration * stats.count,
      });
    }

    // Find slowest models
    for (const [modelId, stats] of this.aggregateStats.modelStats.entries()) {
      bottlenecks.push({
        type: 'model',
        name: modelId,
        avgDuration: stats.avgLoadTime,
        count: stats.loadCount,
        impact: stats.avgLoadTime * stats.loadCount,
      });
    }

    // Sort by impact
    bottlenecks.sort((a, b) => b.impact - a.impact);

    return bottlenecks.slice(0, limit);
  }

  /**
   * Get performance recommendations
   */
  getRecommendations() {
    const recommendations = [];
    const bottlenecks = this.getBottlenecks(5);

    for (const bottleneck of bottlenecks) {
      if (bottleneck.type === 'node') {
        if (bottleneck.avgDuration > 5000) {
          recommendations.push({
            type: 'performance',
            severity: 'high',
            message: `Node type "${bottleneck.name}" is slow (avg ${Math.round(bottleneck.avgDuration)}ms)`,
            suggestion: 'Consider optimizing this node or using caching',
          });
        }
      } else if (bottleneck.type === 'model') {
        if (bottleneck.avgDuration > 10000) {
          recommendations.push({
            type: 'performance',
            severity: 'high',
            message: `Model "${bottleneck.name}" takes long to load (avg ${Math.round(bottleneck.avgDuration)}ms)`,
            suggestion: 'Consider keeping this model loaded or using a smaller variant',
          });
        }
      }
    }

    // Check cache hit rate
    const profiles = Array.from(this.profiles.values());
    if (profiles.length > 0) {
      const avgCacheHitRate = profiles.reduce((sum, p) => sum + (p.cacheHitRate || 0), 0) / profiles.length;
      if (avgCacheHitRate < 0.3) {
        recommendations.push({
          type: 'caching',
          severity: 'medium',
          message: `Low cache hit rate (${Math.round(avgCacheHitRate * 100)}%)`,
          suggestion: 'Enable caching for frequently used nodes',
        });
      }
    }

    return recommendations;
  }

  /**
   * Export profile data
   */
  exportProfiles() {
    const profiles = [];
    for (const profile of this.profiles.values()) {
      profiles.push(this.getExecutionProfile(profile.promptId));
    }
    return {
      profiles,
      aggregateStats: this.getAggregateStatistics(),
      bottlenecks: this.getBottlenecks(),
      recommendations: this.getRecommendations(),
    };
  }

  /**
   * Clear all profiles
   */
  clearProfiles() {
    this.profiles.clear();
  }

  /**
   * Reset aggregate statistics
   */
  resetStatistics() {
    this.aggregateStats = {
      totalExecutions: 0,
      totalDuration: 0,
      nodeStats: new Map(),
      modelStats: new Map(),
    };
  }

  /**
   * Enable/disable profiling
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

module.exports = PerformanceProfiler;

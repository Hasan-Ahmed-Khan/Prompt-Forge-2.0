/**
 * PerformanceProfiler - Tracks performance metrics for workflow execution
 * Monitors execution time, memory usage, and resource utilization per node
 */

const EventEmitter = require('events');

class PerformanceProfiler extends EventEmitter {
  constructor(hardwareUtils) {
    super();
    this.hardwareUtils = hardwareUtils;
    this.profiles = new Map();
    this.currentProfile = null;
    this.memorySnapshots = [];
    this.maxSnapshots = 1000;
  }

  /**
   * Start profiling a workflow execution
   * @param {string} promptId - Prompt ID
   * @returns {Object} Profile object
   */
  startProfiling(promptId) {
    const profile = {
      promptId,
      startTime: Date.now(),
      startMemory: this.getMemoryUsage(),
      nodes: new Map(),
      totalDuration: 0,
      peakMemory: 0,
      memorySnapshots: [],
    };

    this.profiles.set(promptId, profile);
    this.currentProfile = profile;

    this.emit('profiling-started', { promptId });

    return profile;
  }

  /**
   * Stop profiling
   * @param {string} promptId - Prompt ID
   * @returns {Object} Profile results
   */
  stopProfiling(promptId) {
    const profile = this.profiles.get(promptId);
    if (!profile) return null;

    profile.endTime = Date.now();
    profile.endMemory = this.getMemoryUsage();
    profile.totalDuration = profile.endTime - profile.startTime;
    profile.memoryDelta = profile.endMemory.heapUsed - profile.startMemory.heapUsed;

    this.emit('profiling-stopped', {
      promptId,
      duration: profile.totalDuration,
      memoryDelta: profile.memoryDelta,
    });

    if (this.currentProfile?.promptId === promptId) {
      this.currentProfile = null;
    }

    return this.getProfileSummary(promptId);
  }

  /**
   * Record node execution start
   * @param {string} nodeId - Node ID
   * @param {string} nodeType - Node type
   */
  startNode(nodeId, nodeType) {
    if (!this.currentProfile) return;

    const nodeProfile = {
      nodeId,
      nodeType,
      startTime: Date.now(),
      startMemory: this.getMemoryUsage(),
      cpuStart: process.cpuUsage(),
    };

    this.currentProfile.nodes.set(nodeId, nodeProfile);

    // Take memory snapshot
    this.takeMemorySnapshot(nodeId, 'start');
  }

  /**
   * Record node execution completion
   * @param {string} nodeId - Node ID
   * @param {Object} metadata - Additional metadata
   */
  endNode(nodeId, metadata = {}) {
    if (!this.currentProfile) return;

    const nodeProfile = this.currentProfile.nodes.get(nodeId);
    if (!nodeProfile) return;

    nodeProfile.endTime = Date.now();
    nodeProfile.endMemory = this.getMemoryUsage();
    nodeProfile.cpuEnd = process.cpuUsage(nodeProfile.cpuStart);
    nodeProfile.duration = nodeProfile.endTime - nodeProfile.startTime;
    nodeProfile.memoryDelta = nodeProfile.endMemory.heapUsed - nodeProfile.startMemory.heapUsed;
    nodeProfile.cpuUsage = {
      user: nodeProfile.cpuEnd.user / 1000, // Convert to ms
      system: nodeProfile.cpuEnd.system / 1000,
    };
    nodeProfile.metadata = metadata;

    // Update peak memory
    if (nodeProfile.endMemory.heapUsed > this.currentProfile.peakMemory) {
      this.currentProfile.peakMemory = nodeProfile.endMemory.heapUsed;
    }

    // Take memory snapshot
    this.takeMemorySnapshot(nodeId, 'end');

    this.emit('node-profiled', {
      nodeId,
      duration: nodeProfile.duration,
      memoryDelta: nodeProfile.memoryDelta,
      cpuUsage: nodeProfile.cpuUsage,
    });
  }

  /**
   * Take a memory snapshot
   * @param {string} nodeId - Node ID
   * @param {string} phase - Execution phase
   */
  takeMemorySnapshot(nodeId, phase) {
    if (!this.currentProfile) return;

    const snapshot = {
      timestamp: Date.now(),
      nodeId,
      phase,
      memory: this.getMemoryUsage(),
    };

    this.currentProfile.memorySnapshots.push(snapshot);

    // Limit snapshots
    if (this.currentProfile.memorySnapshots.length > this.maxSnapshots) {
      this.currentProfile.memorySnapshots.shift();
    }
  }

  /**
   * Get current memory usage
   * @returns {Object} Memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    
    return {
      heapUsed: usage.heapUsed,
      heapTotal: usage.heapTotal,
      external: usage.external,
      rss: usage.rss,
      arrayBuffers: usage.arrayBuffers || 0,
    };
  }

  /**
   * Get profile summary
   * @param {string} promptId - Prompt ID
   * @returns {Object} Profile summary
   */
  getProfileSummary(promptId) {
    const profile = this.profiles.get(promptId);
    if (!profile) return null;

    const nodes = Array.from(profile.nodes.values());
    const completedNodes = nodes.filter(n => n.duration !== undefined);

    const summary = {
      promptId: profile.promptId,
      totalDuration: profile.totalDuration || (Date.now() - profile.startTime),
      nodeCount: nodes.length,
      completedNodes: completedNodes.length,
      memoryDelta: profile.memoryDelta,
      peakMemory: profile.peakMemory,
      nodes: completedNodes.map(n => ({
        nodeId: n.nodeId,
        nodeType: n.nodeType,
        duration: n.duration,
        memoryDelta: n.memoryDelta,
        cpuUsage: n.cpuUsage,
        metadata: n.metadata,
      })),
    };

    // Calculate statistics
    if (completedNodes.length > 0) {
      const durations = completedNodes.map(n => n.duration);
      const memoryDeltas = completedNodes.map(n => n.memoryDelta);

      summary.avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
      summary.maxDuration = Math.max(...durations);
      summary.minDuration = Math.min(...durations);
      summary.avgMemoryDelta = memoryDeltas.reduce((a, b) => a + b, 0) / memoryDeltas.length;

      // Find bottlenecks (nodes taking > 2x average time)
      summary.bottlenecks = completedNodes
        .filter(n => n.duration > summary.avgDuration * 2)
        .map(n => ({
          nodeId: n.nodeId,
          nodeType: n.nodeType,
          duration: n.duration,
          percentOfTotal: (n.duration / summary.totalDuration) * 100,
        }))
        .sort((a, b) => b.duration - a.duration);

      // Find memory hogs
      summary.memoryHogs = completedNodes
        .filter(n => n.memoryDelta > 0)
        .map(n => ({
          nodeId: n.nodeId,
          nodeType: n.nodeType,
          memoryDelta: n.memoryDelta,
        }))
        .sort((a, b) => b.memoryDelta - a.memoryDelta)
        .slice(0, 10);
    }

    return summary;
  }

  /**
   * Get optimization suggestions based on profile
   * @param {string} promptId - Prompt ID
   * @returns {Array} List of suggestions
   */
  getOptimizationSuggestions(promptId) {
    const summary = this.getProfileSummary(promptId);
    if (!summary) return [];

    const suggestions = [];

    // Check for bottlenecks
    if (summary.bottlenecks && summary.bottlenecks.length > 0) {
      for (const bottleneck of summary.bottlenecks) {
        suggestions.push({
          type: 'performance',
          severity: 'high',
          nodeId: bottleneck.nodeId,
          message: `Node ${bottleneck.nodeId} (${bottleneck.nodeType}) is taking ${bottleneck.duration}ms (${bottleneck.percentOfTotal.toFixed(1)}% of total time)`,
          suggestion: 'Consider optimizing this node or using a faster alternative',
        });
      }
    }

    // Check for memory issues
    if (summary.memoryDelta > 500 * 1024 * 1024) { // > 500MB
      suggestions.push({
        type: 'memory',
        severity: 'high',
        message: `Workflow consumed ${(summary.memoryDelta / 1024 / 1024).toFixed(2)}MB of memory`,
        suggestion: 'Consider reducing batch size or using model offloading',
      });
    }

    // Check for memory hogs
    if (summary.memoryHogs && summary.memoryHogs.length > 0) {
      const topHog = summary.memoryHogs[0];
      if (topHog.memoryDelta > 200 * 1024 * 1024) { // > 200MB
        suggestions.push({
          type: 'memory',
          severity: 'medium',
          nodeId: topHog.nodeId,
          message: `Node ${topHog.nodeId} (${topHog.nodeType}) allocated ${(topHog.memoryDelta / 1024 / 1024).toFixed(2)}MB`,
          suggestion: 'This node is memory-intensive. Consider using lower precision or smaller models',
        });
      }
    }

    // Check for long execution time
    if (summary.totalDuration > 60000) { // > 1 minute
      suggestions.push({
        type: 'performance',
        severity: 'medium',
        message: `Total execution time: ${(summary.totalDuration / 1000).toFixed(2)}s`,
        suggestion: 'Consider using GPU acceleration or cloud GPU services',
      });
    }

    // Check for many nodes
    if (summary.nodeCount > 50) {
      suggestions.push({
        type: 'workflow',
        severity: 'low',
        message: `Workflow has ${summary.nodeCount} nodes`,
        suggestion: 'Consider simplifying the workflow or using group nodes',
      });
    }

    return suggestions;
  }

  /**
   * Compare two profiles
   * @param {string} promptId1 - First prompt ID
   * @param {string} promptId2 - Second prompt ID
   * @returns {Object} Comparison results
   */
  compareProfiles(promptId1, promptId2) {
    const profile1 = this.getProfileSummary(promptId1);
    const profile2 = this.getProfileSummary(promptId2);

    if (!profile1 || !profile2) return null;

    return {
      durationDiff: profile2.totalDuration - profile1.totalDuration,
      durationPercent: ((profile2.totalDuration - profile1.totalDuration) / profile1.totalDuration) * 100,
      memoryDiff: profile2.memoryDelta - profile1.memoryDelta,
      memoryPercent: ((profile2.memoryDelta - profile1.memoryDelta) / profile1.memoryDelta) * 100,
      nodeCountDiff: profile2.nodeCount - profile1.nodeCount,
    };
  }

  /**
   * Export profile data
   * @param {string} promptId - Prompt ID
   * @returns {Object} Exportable profile data
   */
  exportProfile(promptId) {
    const profile = this.profiles.get(promptId);
    if (!profile) return null;

    return {
      promptId: profile.promptId,
      startTime: profile.startTime,
      endTime: profile.endTime,
      totalDuration: profile.totalDuration,
      memoryDelta: profile.memoryDelta,
      peakMemory: profile.peakMemory,
      nodes: Array.from(profile.nodes.values()),
      memorySnapshots: profile.memorySnapshots,
      summary: this.getProfileSummary(promptId),
      suggestions: this.getOptimizationSuggestions(promptId),
    };
  }

  /**
   * Clear old profiles
   * @param {number} maxAge - Maximum age in milliseconds
   */
  cleanup(maxAge = 3600000) { // Default 1 hour
    const now = Date.now();
    const toDelete = [];

    for (const [promptId, profile] of this.profiles) {
      if (now - profile.startTime > maxAge) {
        toDelete.push(promptId);
      }
    }

    for (const promptId of toDelete) {
      this.profiles.delete(promptId);
    }

    return toDelete.length;
  }

  /**
   * Get all profiles
   * @returns {Array} List of profile summaries
   */
  getAllProfiles() {
    return Array.from(this.profiles.keys()).map(promptId =>
      this.getProfileSummary(promptId)
    );
  }
}

module.exports = PerformanceProfiler;

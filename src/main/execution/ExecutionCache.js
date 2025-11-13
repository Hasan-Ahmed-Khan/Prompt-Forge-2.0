/**
 * Execution Cache
 * Caches node execution results to avoid redundant computations
 */

const crypto = require('crypto');

/**
 * BasicCache - Simple cache implementation with statistics tracking
 * Requirements: 19.1, 19.6
 */
class BasicCache {
  constructor(maxSize = 1000) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.createdAt = Date.now();
  }

  /**
   * Get a cached result
   * @param {string} key - Cache key
   * @returns {*} Cached value or null if not found
   */
  get(key) {
    if (this.cache.has(key)) {
      this.hits++;
      const entry = this.cache.get(key);
      entry.lastAccessed = Date.now();
      entry.accessCount++;
      return entry.value;
    }
    this.misses++;
    return null;
  }

  /**
   * Set a cached result
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    // Evict if at max size and key doesn't exist
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evict();
    }

    this.cache.set(key, {
      value,
      createdAt: Date.now(),
      lastAccessed: Date.now(),
      accessCount: 0,
      size: this.estimateSize(value)
    });
  }

  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Remove a cached result
   * @param {string} key - Cache key
   * @returns {boolean} True if key was deleted
   */
  delete(key) {
    return this.cache.delete(key);
  }

  /**
   * Clear all cached results
   */
  clear() {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }

  /**
   * Evict an entry (default: oldest entry)
   * Override in subclasses for different eviction policies
   */
  evict() {
    // Default: evict oldest entry by creation time
    let oldestKey = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.createdAt < oldestTime) {
        oldestTime = entry.createdAt;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.evictions++;
    }
  }

  /**
   * Generate cache key from node inputs
   * @param {string} nodeId - Node ID
   * @param {Object} inputs - Node inputs
   * @returns {string} Cache key
   */
  generateKey(nodeId, inputs) {
    // Create a deterministic key from node ID and inputs
    const keyData = {
      nodeId,
      inputs: this.serializeInputs(inputs)
    };
    
    const keyString = JSON.stringify(keyData);
    
    // Use hash for shorter keys, but prefix with nodeId for dependency tracking
    const hash = crypto.createHash('sha256').update(keyString).digest('hex');
    return `${nodeId}:${hash}`;
  }

  /**
   * Serialize inputs for cache key generation
   * @param {Object} inputs - Node inputs
   * @returns {Object} Serialized inputs
   */
  serializeInputs(inputs) {
    const serialized = {};
    
    for (const [key, value] of Object.entries(inputs)) {
      if (value === null || value === undefined) {
        serialized[key] = null;
      } else if (Buffer.isBuffer(value)) {
        // Hash buffers instead of storing them
        serialized[key] = crypto.createHash('md5').update(value).digest('hex');
      } else if (typeof value === 'object') {
        // For objects, create a hash or simplified representation
        try {
          serialized[key] = JSON.stringify(value);
        } catch (e) {
          // If can't stringify, use a placeholder
          serialized[key] = '[object]';
        }
      } else {
        serialized[key] = value;
      }
    }
    
    return serialized;
  }

  /**
   * Estimate size of a value in bytes
   * @param {*} value - Value to estimate
   * @returns {number} Estimated size in bytes
   */
  estimateSize(value) {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'string') return value.length * 2;
    if (typeof value === 'number') return 8;
    if (typeof value === 'boolean') return 4;
    if (Buffer.isBuffer(value)) return value.length;
    if (Array.isArray(value)) {
      return value.reduce((sum, item) => sum + this.estimateSize(item), 0);
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value).length * 2;
      } catch (e) {
        return 1024; // Default estimate
      }
    }
    return 0;
  }

  /**
   * Get cache statistics
   * Requirements: 19.6
   * @returns {Object} Cache statistics
   */
  getStats() {
    const total = this.hits + this.misses;
    const totalSize = Array.from(this.cache.values())
      .reduce((sum, entry) => sum + entry.size, 0);
    
    const uptime = Date.now() - this.createdAt;
    
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: total > 0 ? this.hits / total : 0,
      missRate: total > 0 ? this.misses / total : 0,
      totalRequests: total,
      totalSizeBytes: totalSize,
      averageEntrySize: this.cache.size > 0 ? totalSize / this.cache.size : 0,
      uptimeMs: uptime,
      requestsPerSecond: uptime > 0 ? (total / uptime) * 1000 : 0
    };
  }

  /**
   * Get cache entries sorted by access count
   * @param {number} limit - Maximum number of entries to return
   * @returns {Array} Top entries
   */
  getTopEntries(limit = 10) {
    const entries = Array.from(this.cache.entries())
      .map(([key, entry]) => ({
        key,
        accessCount: entry.accessCount,
        lastAccessed: entry.lastAccessed,
        createdAt: entry.createdAt,
        size: entry.size
      }))
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, limit);

    return entries;
  }

  /**
   * Get all cache keys
   * @returns {Array} Array of cache keys
   */
  getKeys() {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache size
   * @returns {number} Number of entries in cache
   */
  getSize() {
    return this.cache.size;
  }
}

/**
 * LRUCache - Least Recently Used cache with eviction policy
 * Requirements: 19.4
 */
class LRUCache extends BasicCache {
  constructor(maxSize = 1000, maxMemoryBytes = null) {
    super(maxSize);
    this.maxMemoryBytes = maxMemoryBytes;
    this.currentMemoryBytes = 0;
    this.accessOrder = []; // Track access order for LRU
  }

  /**
   * Get a cached result with LRU tracking
   * @param {string} key - Cache key
   * @returns {*} Cached value or null if not found
   */
  get(key) {
    if (this.cache.has(key)) {
      this.hits++;
      const entry = this.cache.get(key);
      entry.lastAccessed = Date.now();
      entry.accessCount++;
      
      // Update access order (move to end = most recently used)
      this.updateAccessOrder(key);
      
      return entry.value;
    }
    this.misses++;
    return null;
  }

  /**
   * Set a cached result with LRU tracking
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    const size = this.estimateSize(value);
    
    // Check if we need to evict based on count or memory
    const needsEviction = 
      (this.cache.size >= this.maxSize && !this.cache.has(key)) ||
      (this.maxMemoryBytes && this.currentMemoryBytes + size > this.maxMemoryBytes);
    
    if (needsEviction) {
      // Evict until we have space
      while (
        (this.cache.size >= this.maxSize && !this.cache.has(key)) ||
        (this.maxMemoryBytes && this.currentMemoryBytes + size > this.maxMemoryBytes && this.cache.size > 0)
      ) {
        this.evict();
      }
    }

    // Remove old entry if updating
    if (this.cache.has(key)) {
      const oldEntry = this.cache.get(key);
      this.currentMemoryBytes -= oldEntry.size;
    }

    // Add new entry
    this.cache.set(key, {
      value,
      createdAt: Date.now(),
      lastAccessed: Date.now(),
      accessCount: 0,
      size
    });
    
    this.currentMemoryBytes += size;
    this.updateAccessOrder(key);
  }

  /**
   * Delete a cached entry
   * @param {string} key - Cache key
   * @returns {boolean} True if key was deleted
   */
  delete(key) {
    if (this.cache.has(key)) {
      const entry = this.cache.get(key);
      this.currentMemoryBytes -= entry.size;
      
      // Remove from access order
      const index = this.accessOrder.indexOf(key);
      if (index > -1) {
        this.accessOrder.splice(index, 1);
      }
      
      return this.cache.delete(key);
    }
    return false;
  }

  /**
   * Clear all cached results
   */
  clear() {
    super.clear();
    this.currentMemoryBytes = 0;
    this.accessOrder = [];
  }

  /**
   * Evict least recently used entry
   * Requirements: 19.4
   */
  evict() {
    if (this.accessOrder.length === 0) {
      // Fallback to first entry if access order is empty
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.delete(firstKey);
        this.evictions++;
      }
      return;
    }

    // Remove least recently used (first in access order)
    const lruKey = this.accessOrder[0];
    if (lruKey && this.cache.has(lruKey)) {
      this.delete(lruKey);
      this.evictions++;
    } else {
      // Key not found, clean up access order
      this.accessOrder.shift();
    }
  }

  /**
   * Update access order for LRU tracking
   * @param {string} key - Cache key
   */
  updateAccessOrder(key) {
    // Remove key from current position
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    
    // Add to end (most recently used)
    this.accessOrder.push(key);
  }

  /**
   * Touch a key to update its access time without retrieving value
   * @param {string} key - Cache key
   */
  touch(key) {
    if (this.cache.has(key)) {
      const entry = this.cache.get(key);
      entry.lastAccessed = Date.now();
      this.updateAccessOrder(key);
    }
  }

  /**
   * Get cache statistics with memory information
   * @returns {Object} Cache statistics
   */
  getStats() {
    const baseStats = super.getStats();
    
    return {
      ...baseStats,
      currentMemoryBytes: this.currentMemoryBytes,
      maxMemoryBytes: this.maxMemoryBytes,
      memoryUsagePercent: this.maxMemoryBytes 
        ? (this.currentMemoryBytes / this.maxMemoryBytes) * 100 
        : null,
      accessOrderLength: this.accessOrder.length
    };
  }

  /**
   * Get least recently used entries
   * @param {number} limit - Maximum number of entries to return
   * @returns {Array} LRU entries
   */
  getLRUEntries(limit = 10) {
    return this.accessOrder
      .slice(0, limit)
      .map(key => {
        const entry = this.cache.get(key);
        return entry ? {
          key,
          lastAccessed: entry.lastAccessed,
          accessCount: entry.accessCount,
          size: entry.size
        } : null;
      })
      .filter(entry => entry !== null);
  }

  /**
   * Get most recently used entries
   * @param {number} limit - Maximum number of entries to return
   * @returns {Array} MRU entries
   */
  getMRUEntries(limit = 10) {
    return this.accessOrder
      .slice(-limit)
      .reverse()
      .map(key => {
        const entry = this.cache.get(key);
        return entry ? {
          key,
          lastAccessed: entry.lastAccessed,
          accessCount: entry.accessCount,
          size: entry.size
        } : null;
      })
      .filter(entry => entry !== null);
  }
}

/**
 * DependencyAwareCache - Cache with dependency tracking and invalidation
 * Requirements: 19.2, 19.3
 */
class DependencyAwareCache extends LRUCache {
  constructor(maxSize = 1000, maxMemoryBytes = null) {
    super(maxSize, maxMemoryBytes);
    this.dependencies = new Map(); // nodeId -> Set of dependent nodeIds
    this.nodeCacheKeys = new Map(); // nodeId -> cache key
    this.invalidations = 0;
  }

  /**
   * Set a cached result with dependency tracking
   * Requirements: 19.2
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {Array} dependencies - Array of node IDs this result depends on
   */
  set(key, value, dependencies = []) {
    super.set(key, value);

    // Extract node ID from key (assuming key format includes nodeId)
    const nodeId = this.extractNodeIdFromKey(key);
    if (nodeId) {
      this.nodeCacheKeys.set(nodeId, key);
    }

    // Track dependencies
    for (const depNodeId of dependencies) {
      if (!this.dependencies.has(depNodeId)) {
        this.dependencies.set(depNodeId, new Set());
      }
      
      // Add this node as dependent of the dependency
      if (nodeId) {
        this.dependencies.get(depNodeId).add(nodeId);
      }
    }
  }

  /**
   * Delete a cached entry and clean up dependencies
   * @param {string} key - Cache key
   * @returns {boolean} True if key was deleted
   */
  delete(key) {
    const nodeId = this.extractNodeIdFromKey(key);
    
    // Clean up dependency tracking
    if (nodeId) {
      this.nodeCacheKeys.delete(nodeId);
      
      // Remove this node from all dependency sets
      for (const [depNodeId, dependents] of this.dependencies.entries()) {
        dependents.delete(nodeId);
        if (dependents.size === 0) {
          this.dependencies.delete(depNodeId);
        }
      }
    }
    
    return super.delete(key);
  }

  /**
   * Invalidate a node and all dependent nodes
   * Requirements: 19.3
   * @param {string} nodeId - Node ID to invalidate
   * @param {Set} visited - Set of already visited nodes (for cycle detection)
   */
  invalidate(nodeId, visited = new Set()) {
    // Prevent infinite loops
    if (visited.has(nodeId)) {
      return;
    }
    visited.add(nodeId);

    // Delete the cache entry for this node
    const cacheKey = this.nodeCacheKeys.get(nodeId);
    if (cacheKey) {
      super.delete(cacheKey);
      this.invalidations++;
    }

    // Recursively invalidate all dependent nodes
    const dependents = this.dependencies.get(nodeId);
    if (dependents) {
      for (const dependentNodeId of Array.from(dependents)) {
        this.invalidate(dependentNodeId, visited);
      }
      this.dependencies.delete(nodeId);
    }
  }

  /**
   * Invalidate multiple nodes
   * @param {Array} nodeIds - Array of node IDs to invalidate
   */
  invalidateMultiple(nodeIds) {
    const visited = new Set();
    for (const nodeId of nodeIds) {
      this.invalidate(nodeId, visited);
    }
  }

  /**
   * Get nodes that would be affected by invalidating a node
   * Requirements: 19.3
   * @param {string} nodeId - Node ID
   * @param {boolean} recursive - If true, get all transitive dependents
   * @returns {Array} Array of affected node IDs
   */
  getAffectedNodes(nodeId, recursive = true) {
    const affected = new Set();
    const visited = new Set();
    
    const collectDependents = (id) => {
      if (visited.has(id)) return;
      visited.add(id);
      
      const dependents = this.dependencies.get(id);
      if (dependents) {
        for (const depId of dependents) {
          affected.add(depId);
          if (recursive) {
            collectDependents(depId);
          }
        }
      }
    };
    
    collectDependents(nodeId);
    return Array.from(affected);
  }

  /**
   * Get dependencies for a node
   * @param {string} nodeId - Node ID
   * @returns {Array} Array of node IDs that this node depends on
   */
  getDependencies(nodeId) {
    const deps = [];
    for (const [depNodeId, dependents] of this.dependencies.entries()) {
      if (dependents.has(nodeId)) {
        deps.push(depNodeId);
      }
    }
    return deps;
  }

  /**
   * Get dependents for a node
   * @param {string} nodeId - Node ID
   * @returns {Array} Array of node IDs that depend on this node
   */
  getDependents(nodeId) {
    const dependents = this.dependencies.get(nodeId);
    return dependents ? Array.from(dependents) : [];
  }

  /**
   * Check if a node has cached result
   * @param {string} nodeId - Node ID
   * @returns {boolean} True if node has cached result
   */
  hasNodeCache(nodeId) {
    const cacheKey = this.nodeCacheKeys.get(nodeId);
    return cacheKey ? this.has(cacheKey) : false;
  }

  /**
   * Get cached result for a node
   * @param {string} nodeId - Node ID
   * @returns {*} Cached value or null if not found
   */
  getNodeCache(nodeId) {
    const cacheKey = this.nodeCacheKeys.get(nodeId);
    return cacheKey ? this.get(cacheKey) : null;
  }

  /**
   * Extract node ID from cache key
   * @param {string} key - Cache key
   * @returns {string|null} Node ID or null
   */
  extractNodeIdFromKey(key) {
    try {
      // Try to parse as JSON (if key is JSON string)
      const parsed = JSON.parse(key);
      return parsed.nodeId || null;
    } catch (e) {
      // Try to extract from prefixed format: "nodeId:hash"
      if (key && typeof key === 'string' && key.includes(':')) {
        const parts = key.split(':');
        if (parts.length >= 2) {
          return parts[0];
        }
      }
      return null;
    }
  }

  /**
   * Clear all cached results and dependencies
   */
  clear() {
    super.clear();
    this.dependencies.clear();
    this.nodeCacheKeys.clear();
    this.invalidations = 0;
  }

  /**
   * Get cache statistics with dependency information
   * @returns {Object} Cache statistics
   */
  getStats() {
    const baseStats = super.getStats();
    
    const dependencyCount = Array.from(this.dependencies.values())
      .reduce((sum, deps) => sum + deps.size, 0);
    
    return {
      ...baseStats,
      invalidations: this.invalidations,
      dependencyMappings: this.dependencies.size,
      totalDependencies: dependencyCount,
      averageDependentsPerNode: this.dependencies.size > 0 
        ? dependencyCount / this.dependencies.size 
        : 0,
      nodesWithCache: this.nodeCacheKeys.size
    };
  }

  /**
   * Get dependency graph information
   * @returns {Object} Dependency graph data
   */
  getDependencyGraph() {
    const graph = {};
    
    for (const [nodeId, dependents] of this.dependencies.entries()) {
      graph[nodeId] = {
        dependents: Array.from(dependents),
        hasCachedResult: this.hasNodeCache(nodeId)
      };
    }
    
    return graph;
  }

  /**
   * Validate dependency graph (check for cycles)
   * @returns {Object} { valid: boolean, cycles: Array }
   */
  validateDependencyGraph() {
    const cycles = [];
    const visited = new Set();
    const recursionStack = new Set();
    
    const detectCycle = (nodeId, path = []) => {
      if (recursionStack.has(nodeId)) {
        // Found a cycle
        const cycleStart = path.indexOf(nodeId);
        cycles.push(path.slice(cycleStart).concat(nodeId));
        return true;
      }
      
      if (visited.has(nodeId)) {
        return false;
      }
      
      visited.add(nodeId);
      recursionStack.add(nodeId);
      path.push(nodeId);
      
      const dependents = this.dependencies.get(nodeId);
      if (dependents) {
        for (const depId of dependents) {
          detectCycle(depId, [...path]);
        }
      }
      
      recursionStack.delete(nodeId);
      return false;
    };
    
    for (const nodeId of this.dependencies.keys()) {
      if (!visited.has(nodeId)) {
        detectCycle(nodeId);
      }
    }
    
    return {
      valid: cycles.length === 0,
      cycles
    };
  }
}

// Export all cache classes
module.exports = {
  BasicCache,
  LRUCache,
  DependencyAwareCache,
  // Backward compatibility
  ExecutionCache: BasicCache
};

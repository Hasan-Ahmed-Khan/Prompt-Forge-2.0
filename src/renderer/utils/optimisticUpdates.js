/**
 * Optimistic UI Updates with Rollback
 * Provides instant UI feedback with automatic rollback on failure
 */

export class OptimisticUpdateManager {
  constructor() {
    this.pendingUpdates = new Map();
    this.rollbackStack = [];
  }

  /**
   * Apply optimistic update
   * @param {string} id - Unique update ID
   * @param {Function} optimisticUpdate - Function to apply optimistic update
   * @param {Function} serverUpdate - Async function to perform server update
   * @param {Function} rollback - Function to rollback on failure
   * @returns {Promise}
   */
  async apply(id, optimisticUpdate, serverUpdate, rollback) {
    // Check if update is already pending
    if (this.pendingUpdates.has(id)) {
      console.warn(`Update ${id} is already pending`);
      return;
    }

    // Store original state for rollback
    const rollbackData = {
      id,
      rollback,
      timestamp: Date.now(),
    };

    this.rollbackStack.push(rollbackData);
    this.pendingUpdates.set(id, rollbackData);

    // Apply optimistic update immediately
    try {
      optimisticUpdate();
    } catch (error) {
      console.error('Failed to apply optimistic update:', error);
      this.rollback(id);
      throw error;
    }

    // Perform server update
    try {
      const result = await serverUpdate();
      this.commit(id);
      return result;
    } catch (error) {
      console.error('Server update failed, rolling back:', error);
      this.rollback(id);
      throw error;
    }
  }

  /**
   * Commit successful update
   * @param {string} id
   */
  commit(id) {
    this.pendingUpdates.delete(id);
    this.rollbackStack = this.rollbackStack.filter(item => item.id !== id);
  }

  /**
   * Rollback failed update
   * @param {string} id
   */
  rollback(id) {
    const rollbackData = this.pendingUpdates.get(id);
    if (!rollbackData) {
      console.warn(`No rollback data found for ${id}`);
      return;
    }

    try {
      rollbackData.rollback();
      this.pendingUpdates.delete(id);
      this.rollbackStack = this.rollbackStack.filter(item => item.id !== id);
    } catch (error) {
      console.error('Failed to rollback update:', error);
    }
  }

  /**
   * Rollback all pending updates
   */
  rollbackAll() {
    const updates = Array.from(this.pendingUpdates.keys());
    updates.forEach(id => this.rollback(id));
  }

  /**
   * Check if update is pending
   * @param {string} id
   * @returns {boolean}
   */
  isPending(id) {
    return this.pendingUpdates.has(id);
  }

  /**
   * Get pending updates count
   * @returns {number}
   */
  getPendingCount() {
    return this.pendingUpdates.size;
  }

  /**
   * Clear all pending updates
   */
  clear() {
    this.pendingUpdates.clear();
    this.rollbackStack = [];
  }
}

/**
 * React hook for optimistic updates
 */
export function useOptimisticUpdates() {
  const [manager] = React.useState(() => new OptimisticUpdateManager());
  const [pendingCount, setPendingCount] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setPendingCount(manager.getPendingCount());
    }, 100);

    return () => clearInterval(interval);
  }, [manager]);

  const apply = React.useCallback(
    async (id, optimisticUpdate, serverUpdate, rollback) => {
      return manager.apply(id, optimisticUpdate, serverUpdate, rollback);
    },
    [manager]
  );

  const rollback = React.useCallback(
    (id) => {
      manager.rollback(id);
    },
    [manager]
  );

  const rollbackAll = React.useCallback(() => {
    manager.rollbackAll();
  }, [manager]);

  return {
    apply,
    rollback,
    rollbackAll,
    isPending: (id) => manager.isPending(id),
    pendingCount,
  };
}

/**
 * Optimistic update helpers for common operations
 */
export const optimisticHelpers = {
  /**
   * Optimistic node addition
   */
  addNode: (store, node, serverAddNode) => {
    const manager = new OptimisticUpdateManager();
    
    return manager.apply(
      `add-node-${node.id}`,
      () => store.addNode(node),
      () => serverAddNode(node),
      () => store.removeNode(node.id)
    );
  },

  /**
   * Optimistic node update
   */
  updateNode: (store, nodeId, updates, serverUpdateNode) => {
    const manager = new OptimisticUpdateManager();
    const originalNode = store.nodes.find(n => n.id === nodeId);
    
    return manager.apply(
      `update-node-${nodeId}`,
      () => store.updateNode(nodeId, updates),
      () => serverUpdateNode(nodeId, updates),
      () => store.updateNode(nodeId, originalNode)
    );
  },

  /**
   * Optimistic node deletion
   */
  deleteNode: (store, nodeId, serverDeleteNode) => {
    const manager = new OptimisticUpdateManager();
    const originalNode = store.nodes.find(n => n.id === nodeId);
    const originalEdges = store.edges.filter(
      e => e.source === nodeId || e.target === nodeId
    );
    
    return manager.apply(
      `delete-node-${nodeId}`,
      () => store.removeNode(nodeId),
      () => serverDeleteNode(nodeId),
      () => {
        store.addNode(originalNode);
        originalEdges.forEach(edge => store.addEdge(edge));
      }
    );
  },

  /**
   * Optimistic edge addition
   */
  addEdge: (store, edge, serverAddEdge) => {
    const manager = new OptimisticUpdateManager();
    
    return manager.apply(
      `add-edge-${edge.id}`,
      () => store.addEdge(edge),
      () => serverAddEdge(edge),
      () => store.removeEdge(edge.id)
    );
  },

  /**
   * Optimistic edge deletion
   */
  deleteEdge: (store, edgeId, serverDeleteEdge) => {
    const manager = new OptimisticUpdateManager();
    const originalEdge = store.edges.find(e => e.id === edgeId);
    
    return manager.apply(
      `delete-edge-${edgeId}`,
      () => store.removeEdge(edgeId),
      () => serverDeleteEdge(edgeId),
      () => store.addEdge(originalEdge)
    );
  },
};

/**
 * Batch optimistic updates
 */
export class BatchOptimisticUpdates {
  constructor() {
    this.updates = [];
    this.manager = new OptimisticUpdateManager();
  }

  /**
   * Add update to batch
   */
  add(id, optimisticUpdate, serverUpdate, rollback) {
    this.updates.push({ id, optimisticUpdate, serverUpdate, rollback });
  }

  /**
   * Execute all updates in batch
   */
  async execute() {
    // Apply all optimistic updates
    this.updates.forEach(update => {
      try {
        update.optimisticUpdate();
      } catch (error) {
        console.error('Failed to apply optimistic update:', error);
      }
    });

    // Execute server updates in parallel
    const results = await Promise.allSettled(
      this.updates.map(update => update.serverUpdate())
    );

    // Rollback failed updates
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        const update = this.updates[index];
        try {
          update.rollback();
        } catch (error) {
          console.error('Failed to rollback update:', error);
        }
      }
    });

    return results;
  }

  /**
   * Clear batch
   */
  clear() {
    this.updates = [];
  }
}

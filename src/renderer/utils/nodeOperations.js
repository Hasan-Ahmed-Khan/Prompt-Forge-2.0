/**
 * Advanced Node Operations
 * Provides utilities for node grouping, cloning, alignment, search, bookmarks, and performance monitoring
 */

/**
 * Clone a node with all its properties
 * @param {Object} node - Node to clone
 * @param {Object} offset - Position offset for the cloned node
 * @returns {Object} Cloned node
 */
export function cloneNode(node, offset = { x: 50, y: 50 }) {
  const clonedNode = {
    ...node,
    id: `${node.id}-clone-${Date.now()}`,
    position: {
      x: node.position.x + offset.x,
      y: node.position.y + offset.y,
    },
    data: {
      ...node.data,
      properties: node.data.properties.map(prop => ({ ...prop })),
      inputs: node.data.inputs?.map(input => ({ ...input })),
      outputs: node.data.outputs?.map(output => ({ ...output })),
    },
    selected: false,
  };

  return clonedNode;
}

/**
 * Clone multiple nodes with their connections
 * @param {Array} nodes - Nodes to clone
 * @param {Array} edges - All edges in the workflow
 * @param {Object} offset - Position offset for cloned nodes
 * @returns {Object} { clonedNodes, clonedEdges }
 */
export function cloneNodesWithConnections(nodes, edges, offset = { x: 50, y: 50 }) {
  const nodeIdMap = new Map();
  const clonedNodes = nodes.map(node => {
    const cloned = cloneNode(node, offset);
    nodeIdMap.set(node.id, cloned.id);
    return cloned;
  });

  // Clone edges that connect cloned nodes
  const nodeIds = new Set(nodes.map(n => n.id));
  const clonedEdges = edges
    .filter(edge => nodeIds.has(edge.source) && nodeIds.has(edge.target))
    .map(edge => ({
      ...edge,
      id: `${edge.id}-clone-${Date.now()}`,
      source: nodeIdMap.get(edge.source),
      target: nodeIdMap.get(edge.target),
    }));

  return { clonedNodes, clonedEdges };
}

/**
 * Create a group node from selected nodes
 * @param {Array} nodes - Nodes to group
 * @param {Array} edges - All edges in the workflow
 * @param {String} groupName - Name for the group
 * @returns {Object} Group node definition
 */
export function createGroupNode(nodes, edges, groupName = 'Group') {
  if (nodes.length === 0) return null;

  // Calculate bounding box
  const bounds = calculateBoundingBox(nodes);

  // Find external inputs and outputs
  const nodeIds = new Set(nodes.map(n => n.id));
  const externalInputs = [];
  const externalOutputs = [];

  edges.forEach(edge => {
    if (!nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
      // External input
      const targetNode = nodes.find(n => n.id === edge.target);
      const input = targetNode?.data.inputs?.find(i => i.id === edge.targetHandle);
      if (input && !externalInputs.some(ei => ei.id === edge.targetHandle)) {
        externalInputs.push({
          id: edge.targetHandle,
          name: input.name,
          type: input.type,
          targetNodeId: edge.target,
        });
      }
    }
    if (nodeIds.has(edge.source) && !nodeIds.has(edge.target)) {
      // External output
      const sourceNode = nodes.find(n => n.id === edge.source);
      const output = sourceNode?.data.outputs?.find(o => o.id === edge.sourceHandle);
      if (output && !externalOutputs.some(eo => eo.id === edge.sourceHandle)) {
        externalOutputs.push({
          id: edge.sourceHandle,
          name: output.name,
          type: output.type,
          sourceNodeId: edge.source,
        });
      }
    }
  });

  const groupNode = {
    id: `group-${Date.now()}`,
    type: 'custom',
    position: {
      x: bounds.x,
      y: bounds.y,
    },
    data: {
      label: groupName,
      category: 'group',
      color: '#9c27b0',
      isGroup: true,
      groupedNodes: nodes.map(n => n.id),
      inputs: externalInputs,
      outputs: externalOutputs,
      properties: [
        {
          id: 'group_name',
          name: 'Group Name',
          type: 'string',
          value: groupName,
        },
      ],
    },
  };

  return groupNode;
}

/**
 * Expand a group node back to individual nodes
 * @param {Object} groupNode - Group node to expand
 * @param {Array} allNodes - All nodes in the workflow (including grouped ones)
 * @returns {Array} Expanded nodes
 */
export function expandGroupNode(groupNode, allNodes) {
  if (!groupNode.data.isGroup) return [];

  const groupedNodeIds = groupNode.data.groupedNodes || [];
  return allNodes.filter(node => groupedNodeIds.includes(node.id));
}

/**
 * Calculate bounding box for a set of nodes
 * @param {Array} nodes - Nodes to calculate bounds for
 * @returns {Object} { x, y, width, height }
 */
export function calculateBoundingBox(nodes) {
  if (nodes.length === 0) return { x: 0, y: 0, width: 0, height: 0 };

  const positions = nodes.map(n => ({
    x: n.position.x,
    y: n.position.y,
    width: n.width || 200,
    height: n.height || 100,
  }));

  const minX = Math.min(...positions.map(p => p.x));
  const minY = Math.min(...positions.map(p => p.y));
  const maxX = Math.max(...positions.map(p => p.x + p.width));
  const maxY = Math.max(...positions.map(p => p.y + p.height));

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Align nodes horizontally or vertically
 * @param {Array} nodes - Nodes to align
 * @param {String} alignment - 'left', 'center', 'right', 'top', 'middle', 'bottom'
 * @returns {Array} Aligned nodes
 */
export function alignNodes(nodes, alignment) {
  if (nodes.length < 2) return nodes;

  const bounds = calculateBoundingBox(nodes);

  return nodes.map(node => {
    const newPosition = { ...node.position };

    switch (alignment) {
      case 'left':
        newPosition.x = bounds.x;
        break;
      case 'center':
        newPosition.x = bounds.x + (bounds.width - (node.width || 200)) / 2;
        break;
      case 'right':
        newPosition.x = bounds.x + bounds.width - (node.width || 200);
        break;
      case 'top':
        newPosition.y = bounds.y;
        break;
      case 'middle':
        newPosition.y = bounds.y + (bounds.height - (node.height || 100)) / 2;
        break;
      case 'bottom':
        newPosition.y = bounds.y + bounds.height - (node.height || 100);
        break;
    }

    return {
      ...node,
      position: newPosition,
    };
  });
}

/**
 * Distribute nodes evenly
 * @param {Array} nodes - Nodes to distribute
 * @param {String} direction - 'horizontal' or 'vertical'
 * @returns {Array} Distributed nodes
 */
export function distributeNodes(nodes, direction = 'horizontal') {
  if (nodes.length < 3) return nodes;

  const sorted = [...nodes].sort((a, b) => {
    return direction === 'horizontal'
      ? a.position.x - b.position.x
      : a.position.y - b.position.y;
  });

  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const totalSpace = direction === 'horizontal'
    ? last.position.x - first.position.x
    : last.position.y - first.position.y;

  const spacing = totalSpace / (sorted.length - 1);

  return sorted.map((node, index) => {
    if (index === 0 || index === sorted.length - 1) return node;

    const newPosition = { ...node.position };
    if (direction === 'horizontal') {
      newPosition.x = first.position.x + spacing * index;
    } else {
      newPosition.y = first.position.y + spacing * index;
    }

    return {
      ...node,
      position: newPosition,
    };
  });
}

/**
 * Search nodes by various criteria
 * @param {Array} nodes - All nodes
 * @param {String} query - Search query
 * @param {Object} filters - Additional filters { category, type, hasConnections }
 * @returns {Array} Matching nodes
 */
export function searchNodes(nodes, query, filters = {}) {
  const lowerQuery = query.toLowerCase();

  return nodes.filter(node => {
    // Text search
    const matchesQuery = !query ||
      node.data.label?.toLowerCase().includes(lowerQuery) ||
      node.data.category?.toLowerCase().includes(lowerQuery) ||
      node.id.toLowerCase().includes(lowerQuery) ||
      node.data.properties?.some(prop =>
        String(prop.value).toLowerCase().includes(lowerQuery)
      );

    // Category filter
    const matchesCategory = !filters.category ||
      node.data.category === filters.category;

    // Type filter
    const matchesType = !filters.type ||
      node.type === filters.type;

    return matchesQuery && matchesCategory && matchesType;
  });
}

/**
 * Replace node properties across multiple nodes
 * @param {Array} nodes - Nodes to search and replace in
 * @param {String} propertyId - Property ID to replace
 * @param {*} oldValue - Old value to find
 * @param {*} newValue - New value to replace with
 * @returns {Array} Updated nodes
 */
export function replaceNodeProperty(nodes, propertyId, oldValue, newValue) {
  return nodes.map(node => {
    const updatedProperties = node.data.properties?.map(prop => {
      if (prop.id === propertyId && prop.value === oldValue) {
        return { ...prop, value: newValue };
      }
      return prop;
    });

    if (updatedProperties) {
      return {
        ...node,
        data: {
          ...node.data,
          properties: updatedProperties,
        },
      };
    }

    return node;
  });
}

/**
 * Bookmark management
 */
export class BookmarkManager {
  constructor() {
    this.bookmarks = this.loadBookmarks();
  }

  loadBookmarks() {
    try {
      const stored = localStorage.getItem('workflow-bookmarks');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load bookmarks:', error);
      return [];
    }
  }

  saveBookmarks() {
    try {
      localStorage.setItem('workflow-bookmarks', JSON.stringify(this.bookmarks));
    } catch (error) {
      console.error('Failed to save bookmarks:', error);
    }
  }

  addBookmark(nodeId, label, description = '') {
    const bookmark = {
      id: `bookmark-${Date.now()}`,
      nodeId,
      label,
      description,
      createdAt: new Date().toISOString(),
    };

    this.bookmarks.push(bookmark);
    this.saveBookmarks();
    return bookmark;
  }

  removeBookmark(bookmarkId) {
    this.bookmarks = this.bookmarks.filter(b => b.id !== bookmarkId);
    this.saveBookmarks();
  }

  getBookmarks() {
    return this.bookmarks;
  }

  isBookmarked(nodeId) {
    return this.bookmarks.some(b => b.nodeId === nodeId);
  }

  getBookmarkForNode(nodeId) {
    return this.bookmarks.find(b => b.nodeId === nodeId);
  }
}

/**
 * Performance monitoring for nodes
 */
export class NodePerformanceMonitor {
  constructor() {
    this.metrics = new Map();
  }

  startExecution(nodeId) {
    this.metrics.set(nodeId, {
      startTime: performance.now(),
      endTime: null,
      duration: null,
      memoryBefore: performance.memory?.usedJSHeapSize || 0,
      memoryAfter: null,
      memoryDelta: null,
    });
  }

  endExecution(nodeId) {
    const metric = this.metrics.get(nodeId);
    if (!metric) return;

    metric.endTime = performance.now();
    metric.duration = metric.endTime - metric.startTime;
    metric.memoryAfter = performance.memory?.usedJSHeapSize || 0;
    metric.memoryDelta = metric.memoryAfter - metric.memoryBefore;

    this.metrics.set(nodeId, metric);
  }

  getMetrics(nodeId) {
    return this.metrics.get(nodeId);
  }

  getAllMetrics() {
    return Array.from(this.metrics.entries()).map(([nodeId, metrics]) => ({
      nodeId,
      ...metrics,
    }));
  }

  getAverageExecutionTime(nodeId) {
    // This would track multiple executions in a real implementation
    const metric = this.metrics.get(nodeId);
    return metric?.duration || 0;
  }

  clearMetrics() {
    this.metrics.clear();
  }

  exportMetrics() {
    return {
      timestamp: new Date().toISOString(),
      metrics: this.getAllMetrics(),
    };
  }
}

/**
 * Favorites system for nodes
 */
export class FavoritesManager {
  constructor() {
    this.favorites = this.loadFavorites();
  }

  loadFavorites() {
    try {
      const stored = localStorage.getItem('workflow-favorites');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load favorites:', error);
      return [];
    }
  }

  saveFavorites() {
    try {
      localStorage.setItem('workflow-favorites', JSON.stringify(this.favorites));
    } catch (error) {
      console.error('Failed to save favorites:', error);
    }
  }

  addFavorite(nodeType, label) {
    if (!this.isFavorite(nodeType)) {
      this.favorites.push({
        nodeType,
        label,
        addedAt: new Date().toISOString(),
      });
      this.saveFavorites();
    }
  }

  removeFavorite(nodeType) {
    this.favorites = this.favorites.filter(f => f.nodeType !== nodeType);
    this.saveFavorites();
  }

  isFavorite(nodeType) {
    return this.favorites.some(f => f.nodeType === nodeType);
  }

  getFavorites() {
    return this.favorites;
  }

  toggleFavorite(nodeType, label) {
    if (this.isFavorite(nodeType)) {
      this.removeFavorite(nodeType);
      return false;
    } else {
      this.addFavorite(nodeType, label);
      return true;
    }
  }
}

export default {
  cloneNode,
  cloneNodesWithConnections,
  createGroupNode,
  expandGroupNode,
  calculateBoundingBox,
  alignNodes,
  distributeNodes,
  searchNodes,
  replaceNodeProperty,
  BookmarkManager,
  NodePerformanceMonitor,
  FavoritesManager,
};

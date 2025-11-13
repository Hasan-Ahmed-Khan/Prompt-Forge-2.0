import { describe, it, expect, beforeEach } from 'vitest';
import {
  cloneNode,
  cloneNodesWithConnections,
  createGroupNode,
  calculateBoundingBox,
  alignNodes,
  distributeNodes,
  searchNodes,
  replaceNodeProperty,
  BookmarkManager,
  NodePerformanceMonitor,
  FavoritesManager,
} from '../renderer/utils/nodeOperations';

describe('Node Operations', () => {
  describe('cloneNode', () => {
    it('should clone a node with offset', () => {
      const node = {
        id: 'node-1',
        position: { x: 100, y: 100 },
        data: {
          label: 'Test Node',
          properties: [{ id: 'prop1', value: 'test' }],
          inputs: [{ id: 'input1', name: 'Input' }],
          outputs: [{ id: 'output1', name: 'Output' }],
        },
      };

      const cloned = cloneNode(node, { x: 50, y: 50 });

      expect(cloned.id).not.toBe(node.id);
      expect(cloned.position.x).toBe(150);
      expect(cloned.position.y).toBe(150);
      expect(cloned.data.label).toBe('Test Node');
      expect(cloned.selected).toBe(false);
    });
  });

  describe('cloneNodesWithConnections', () => {
    it('should clone multiple nodes and their connections', () => {
      const nodes = [
        {
          id: 'node-1',
          position: { x: 100, y: 100 },
          data: { label: 'Node 1', properties: [], inputs: [], outputs: [] },
        },
        {
          id: 'node-2',
          position: { x: 200, y: 100 },
          data: { label: 'Node 2', properties: [], inputs: [], outputs: [] },
        },
      ];

      const edges = [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
          sourceHandle: 'output1',
          targetHandle: 'input1',
        },
      ];

      const { clonedNodes, clonedEdges } = cloneNodesWithConnections(nodes, edges);

      expect(clonedNodes).toHaveLength(2);
      expect(clonedEdges).toHaveLength(1);
      expect(clonedNodes[0].id).not.toBe('node-1');
      expect(clonedNodes[1].id).not.toBe('node-2');
      expect(clonedEdges[0].source).toBe(clonedNodes[0].id);
      expect(clonedEdges[0].target).toBe(clonedNodes[1].id);
    });
  });

  describe('createGroupNode', () => {
    it('should create a group node from selected nodes', () => {
      const nodes = [
        {
          id: 'node-1',
          position: { x: 100, y: 100 },
          width: 200,
          height: 100,
          data: {
            label: 'Node 1',
            inputs: [{ id: 'input1', name: 'Input', type: 'MODEL' }],
            outputs: [{ id: 'output1', name: 'Output', type: 'MODEL' }],
          },
        },
        {
          id: 'node-2',
          position: { x: 400, y: 100 },
          width: 200,
          height: 100,
          data: {
            label: 'Node 2',
            inputs: [{ id: 'input1', name: 'Input', type: 'MODEL' }],
            outputs: [{ id: 'output1', name: 'Output', type: 'MODEL' }],
          },
        },
      ];

      const edges = [];

      const groupNode = createGroupNode(nodes, edges, 'Test Group');

      expect(groupNode).toBeDefined();
      expect(groupNode.data.label).toBe('Test Group');
      expect(groupNode.data.isGroup).toBe(true);
      expect(groupNode.data.groupedNodes).toEqual(['node-1', 'node-2']);
    });
  });

  describe('calculateBoundingBox', () => {
    it('should calculate bounding box for nodes', () => {
      const nodes = [
        { position: { x: 100, y: 100 }, width: 200, height: 100 },
        { position: { x: 400, y: 200 }, width: 200, height: 100 },
      ];

      const bounds = calculateBoundingBox(nodes);

      expect(bounds.x).toBe(100);
      expect(bounds.y).toBe(100);
      expect(bounds.width).toBe(500);
      expect(bounds.height).toBe(200);
    });
  });

  describe('alignNodes', () => {
    it('should align nodes to the left', () => {
      const nodes = [
        { id: '1', position: { x: 100, y: 100 }, width: 200, height: 100 },
        { id: '2', position: { x: 400, y: 200 }, width: 200, height: 100 },
      ];

      const aligned = alignNodes(nodes, 'left');

      expect(aligned[0].position.x).toBe(100);
      expect(aligned[1].position.x).toBe(100);
    });

    it('should align nodes to the top', () => {
      const nodes = [
        { id: '1', position: { x: 100, y: 100 }, width: 200, height: 100 },
        { id: '2', position: { x: 400, y: 200 }, width: 200, height: 100 },
      ];

      const aligned = alignNodes(nodes, 'top');

      expect(aligned[0].position.y).toBe(100);
      expect(aligned[1].position.y).toBe(100);
    });
  });

  describe('distributeNodes', () => {
    it('should distribute nodes horizontally', () => {
      const nodes = [
        { id: '1', position: { x: 100, y: 100 } },
        { id: '2', position: { x: 200, y: 100 } },
        { id: '3', position: { x: 500, y: 100 } },
      ];

      const distributed = distributeNodes(nodes, 'horizontal');

      expect(distributed[0].position.x).toBe(100);
      expect(distributed[1].position.x).toBe(300);
      expect(distributed[2].position.x).toBe(500);
    });
  });

  describe('searchNodes', () => {
    it('should search nodes by label', () => {
      const nodes = [
        { id: '1', data: { label: 'Checkpoint Loader', category: 'loaders' } },
        { id: '2', data: { label: 'KSampler', category: 'sampling' } },
        { id: '3', data: { label: 'VAE Decode', category: 'image' } },
      ];

      const results = searchNodes(nodes, 'checkpoint');

      expect(results).toHaveLength(1);
      expect(results[0].data.label).toBe('Checkpoint Loader');
    });

    it('should filter nodes by category', () => {
      const nodes = [
        { id: '1', data: { label: 'Checkpoint Loader', category: 'loaders' } },
        { id: '2', data: { label: 'KSampler', category: 'sampling' } },
        { id: '3', data: { label: 'VAE Decode', category: 'image' } },
      ];

      const results = searchNodes(nodes, '', { category: 'loaders' });

      expect(results).toHaveLength(1);
      expect(results[0].data.category).toBe('loaders');
    });
  });

  describe('replaceNodeProperty', () => {
    it('should replace property values in nodes', () => {
      const nodes = [
        {
          id: '1',
          data: {
            properties: [
              { id: 'sampler_name', value: 'euler' },
              { id: 'steps', value: 20 },
            ],
          },
        },
        {
          id: '2',
          data: {
            properties: [
              { id: 'sampler_name', value: 'euler' },
              { id: 'steps', value: 30 },
            ],
          },
        },
      ];

      const updated = replaceNodeProperty(nodes, 'sampler_name', 'euler', 'dpm++_2m');

      expect(updated[0].data.properties[0].value).toBe('dpm++_2m');
      expect(updated[1].data.properties[0].value).toBe('dpm++_2m');
    });
  });

  describe('BookmarkManager', () => {
    let manager;

    beforeEach(() => {
      localStorage.clear();
      manager = new BookmarkManager();
    });

    it('should add a bookmark', () => {
      const bookmark = manager.addBookmark('node-1', 'Test Bookmark', 'Test Node');

      expect(bookmark).toBeDefined();
      expect(bookmark.nodeId).toBe('node-1');
      expect(bookmark.label).toBe('Test Bookmark');
    });

    it('should check if node is bookmarked', () => {
      manager.addBookmark('node-1', 'Test Bookmark');

      expect(manager.isBookmarked('node-1')).toBe(true);
      expect(manager.isBookmarked('node-2')).toBe(false);
    });

    it('should remove a bookmark', () => {
      const bookmark = manager.addBookmark('node-1', 'Test Bookmark');
      manager.removeBookmark(bookmark.id);

      expect(manager.isBookmarked('node-1')).toBe(false);
    });

    it('should get all bookmarks', () => {
      manager.addBookmark('node-1', 'Bookmark 1');
      manager.addBookmark('node-2', 'Bookmark 2');

      const bookmarks = manager.getBookmarks();

      expect(bookmarks).toHaveLength(2);
    });
  });

  describe('NodePerformanceMonitor', () => {
    let monitor;

    beforeEach(() => {
      monitor = new NodePerformanceMonitor();
    });

    it('should track node execution', () => {
      monitor.startExecution('node-1');
      monitor.endExecution('node-1');

      const metrics = monitor.getMetrics('node-1');

      expect(metrics).toBeDefined();
      expect(metrics.duration).toBeGreaterThan(0);
    });

    it('should get all metrics', () => {
      monitor.startExecution('node-1');
      monitor.endExecution('node-1');
      monitor.startExecution('node-2');
      monitor.endExecution('node-2');

      const allMetrics = monitor.getAllMetrics();

      expect(allMetrics).toHaveLength(2);
    });

    it('should clear metrics', () => {
      monitor.startExecution('node-1');
      monitor.endExecution('node-1');
      monitor.clearMetrics();

      const allMetrics = monitor.getAllMetrics();

      expect(allMetrics).toHaveLength(0);
    });

    it('should export metrics', () => {
      monitor.startExecution('node-1');
      monitor.endExecution('node-1');

      const exported = monitor.exportMetrics();

      expect(exported.timestamp).toBeDefined();
      expect(exported.metrics).toHaveLength(1);
    });
  });

  describe('FavoritesManager', () => {
    let manager;

    beforeEach(() => {
      localStorage.clear();
      manager = new FavoritesManager();
    });

    it('should add a favorite', () => {
      manager.addFavorite('CheckpointLoader', 'Checkpoint Loader');

      expect(manager.isFavorite('CheckpointLoader')).toBe(true);
    });

    it('should remove a favorite', () => {
      manager.addFavorite('CheckpointLoader', 'Checkpoint Loader');
      manager.removeFavorite('CheckpointLoader');

      expect(manager.isFavorite('CheckpointLoader')).toBe(false);
    });

    it('should toggle favorite', () => {
      const added = manager.toggleFavorite('CheckpointLoader', 'Checkpoint Loader');
      expect(added).toBe(true);
      expect(manager.isFavorite('CheckpointLoader')).toBe(true);

      const removed = manager.toggleFavorite('CheckpointLoader', 'Checkpoint Loader');
      expect(removed).toBe(false);
      expect(manager.isFavorite('CheckpointLoader')).toBe(false);
    });

    it('should get all favorites', () => {
      manager.addFavorite('CheckpointLoader', 'Checkpoint Loader');
      manager.addFavorite('KSampler', 'KSampler');

      const favorites = manager.getFavorites();

      expect(favorites).toHaveLength(2);
    });
  });
});

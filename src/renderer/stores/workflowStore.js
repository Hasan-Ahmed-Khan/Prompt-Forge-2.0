import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Workflow State Store
 * Centralized state management for workflow editor
 */
export const useWorkflowStore = create(
  persist(
    (set, get) => ({
      // Workflow state
      nodes: [],
      edges: [],
      selectedNodes: [],
      viewport: { x: 0, y: 0, zoom: 1 },

      // Execution state
      executionStatus: 'idle', // idle, running, paused, completed, failed
      executionProgress: 0,
      currentExecutingNode: null,
      executionResults: {},
      executionErrors: {},

      // Queue state
      queue: [],
      queueStatus: 'idle',

      // History state (for undo/redo)
      history: [],
      historyIndex: -1,

      // UI state
      showNodePalette: true,
      showPropertiesPanel: true,
      showHistoryPanel: false,
      showPerformancePanel: false,

      // Actions
      setNodes: (nodes) => set({ nodes }),
      setEdges: (edges) => set({ edges }),
      
      addNode: (node) => set((state) => ({
        nodes: [...state.nodes, node],
      })),

      removeNode: (nodeId) => set((state) => ({
        nodes: state.nodes.filter(n => n.id !== nodeId),
        edges: state.edges.filter(e => e.source !== nodeId && e.target !== nodeId),
      })),

      updateNode: (nodeId, updates) => set((state) => ({
        nodes: state.nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n),
      })),

      addEdge: (edge) => set((state) => ({
        edges: [...state.edges, edge],
      })),

      removeEdge: (edgeId) => set((state) => ({
        edges: state.edges.filter(e => e.id !== edgeId),
      })),

      setSelectedNodes: (nodeIds) => set((state) => ({
        selectedNodes: nodeIds,
        nodes: state.nodes.map(n => ({
          ...n,
          selected: nodeIds.includes(n.id),
        })),
      })),

      setViewport: (viewport) => set({ viewport }),

      // Execution actions
      startExecution: () => set({
        executionStatus: 'running',
        executionProgress: 0,
        executionResults: {},
        executionErrors: {},
      }),

      pauseExecution: () => set({ executionStatus: 'paused' }),

      resumeExecution: () => set({ executionStatus: 'running' }),

      stopExecution: () => set({
        executionStatus: 'idle',
        executionProgress: 0,
        currentExecutingNode: null,
      }),

      completeExecution: () => set({
        executionStatus: 'completed',
        executionProgress: 100,
        currentExecutingNode: null,
      }),

      failExecution: (error) => set({
        executionStatus: 'failed',
        executionErrors: { ...get().executionErrors, general: error },
      }),

      updateExecutionProgress: (nodeId, progress) => set((state) => ({
        executionProgress: progress,
        currentExecutingNode: nodeId,
      })),

      setNodeResult: (nodeId, result) => set((state) => ({
        executionResults: {
          ...state.executionResults,
          [nodeId]: result,
        },
      })),

      setNodeError: (nodeId, error) => set((state) => ({
        executionErrors: {
          ...state.executionErrors,
          [nodeId]: error,
        },
      })),

      // Queue actions
      addToQueue: (workflow) => set((state) => ({
        queue: [...state.queue, {
          id: `queue-${Date.now()}`,
          workflow,
          status: 'queued',
          addedAt: Date.now(),
        }],
      })),

      removeFromQueue: (queueId) => set((state) => ({
        queue: state.queue.filter(q => q.id !== queueId),
      })),

      updateQueueItem: (queueId, updates) => set((state) => ({
        queue: state.queue.map(q => q.id === queueId ? { ...q, ...updates } : q),
      })),

      clearQueue: () => set({ queue: [] }),

      // History actions
      pushHistory: (state, description) => {
        const currentHistory = get().history;
        const currentIndex = get().historyIndex;

        // Remove any history after current index
        const newHistory = currentHistory.slice(0, currentIndex + 1);

        // Add new state
        newHistory.push({
          nodes: state.nodes,
          edges: state.edges,
          description,
          timestamp: Date.now(),
        });

        // Limit history size
        const maxHistory = 50;
        if (newHistory.length > maxHistory) {
          newHistory.shift();
        }

        set({
          history: newHistory,
          historyIndex: newHistory.length - 1,
        });
      },

      undo: () => {
        const { history, historyIndex } = get();
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1;
          const state = history[newIndex];
          set({
            nodes: state.nodes,
            edges: state.edges,
            historyIndex: newIndex,
          });
        }
      },

      redo: () => {
        const { history, historyIndex } = get();
        if (historyIndex < history.length - 1) {
          const newIndex = historyIndex + 1;
          const state = history[newIndex];
          set({
            nodes: state.nodes,
            edges: state.edges,
            historyIndex: newIndex,
          });
        }
      },

      canUndo: () => get().historyIndex > 0,
      canRedo: () => get().historyIndex < get().history.length - 1,

      // UI actions
      toggleNodePalette: () => set((state) => ({
        showNodePalette: !state.showNodePalette,
      })),

      togglePropertiesPanel: () => set((state) => ({
        showPropertiesPanel: !state.showPropertiesPanel,
      })),

      toggleHistoryPanel: () => set((state) => ({
        showHistoryPanel: !state.showHistoryPanel,
      })),

      togglePerformancePanel: () => set((state) => ({
        showPerformancePanel: !state.showPerformancePanel,
      })),

      // Reset
      reset: () => set({
        nodes: [],
        edges: [],
        selectedNodes: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        executionStatus: 'idle',
        executionProgress: 0,
        currentExecutingNode: null,
        executionResults: {},
        executionErrors: {},
        queue: [],
      }),
    }),
    {
      name: 'workflow-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Only persist certain parts of the state
        showNodePalette: state.showNodePalette,
        showPropertiesPanel: state.showPropertiesPanel,
        viewport: state.viewport,
      }),
    }
  )
);

/**
 * Selector hooks for optimized re-renders
 */
export const useNodes = () => useWorkflowStore((state) => state.nodes);
export const useEdges = () => useWorkflowStore((state) => state.edges);
export const useSelectedNodes = () => useWorkflowStore((state) => state.selectedNodes);
export const useExecutionStatus = () => useWorkflowStore((state) => state.executionStatus);
export const useExecutionProgress = () => useWorkflowStore((state) => state.executionProgress);
export const useQueue = () => useWorkflowStore((state) => state.queue);
export const useHistory = () => useWorkflowStore((state) => ({
  history: state.history,
  historyIndex: state.historyIndex,
  canUndo: state.canUndo(),
  canRedo: state.canRedo(),
}));

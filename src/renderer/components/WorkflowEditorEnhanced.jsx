import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';

import CustomNode from './workflow/CustomNode';
import NodePalette from './workflow/NodePalette';
import PropertiesPanel from './workflow/PropertiesPanel';
import WorkflowQueue from './workflow/WorkflowQueue';
import ContextMenu from './workflow/ContextMenu';
import NodeToolbar from './workflow/NodeToolbar';
import SearchReplaceDialog from './workflow/SearchReplaceDialog';
import BookmarksPanel from './workflow/BookmarksPanel';
import PerformancePanel from './workflow/PerformancePanel';
import AccessibilityHelper from './workflow/AccessibilityHelper';
import HistoryPanel, { HistoryIndicator } from './workflow/HistoryPanel';
import KeyboardShortcutsDialog, { KeyboardShortcutsButton } from './workflow/KeyboardShortcutsDialog';

import { nodeDefinitions } from '../utils/nodeDefinitions';
import { exportWorkflow, importWorkflow } from '../utils/workflowIO';
import {
  cloneNodesWithConnections,
  createGroupNode,
  alignNodes,
  distributeNodes,
  NodePerformanceMonitor,
  FavoritesManager,
} from '../utils/nodeOperations';

import { UndoRedoManager } from '../utils/undoRedoManager';
import { ClipboardManager } from '../utils/clipboardManager';
import { KeyboardShortcutsManager, defaultWorkflowShortcuts } from '../utils/keyboardShortcuts';
import { WorkspaceManager } from '../utils/workspaceManager';
import WorkspacePanel from './workflow/WorkspacePanel';

/**
 * Enhanced Workflow Editor Component with Advanced UX Features
 * - Multi-level undo/redo with operation history
 * - Copy/paste functionality for nodes and node groups
 * - Comprehensive keyboard navigation and shortcuts
 * - Accessibility support with screen reader compatibility
 */
function WorkflowEditorEnhanced() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [queue, setQueue] = useState([]);
  const reactFlowWrapper = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  // Advanced features state
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const [showPerformancePanel, setShowPerformancePanel] = useState(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [showShortcutsDialog, setShowShortcutsDialog] = useState(false);
  const [showWorkspacePanel, setShowWorkspacePanel] = useState(false);
  
  const [performanceMonitor] = useState(() => new NodePerformanceMonitor());
  const [favoritesManager] = useState(() => new FavoritesManager());

  // Undo/Redo Manager
  const [undoRedoManager] = useState(() => new UndoRedoManager(50));
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Clipboard Manager
  const [clipboardManager] = useState(() => new ClipboardManager());

  // Keyboard Shortcuts Manager
  const [shortcutsManager] = useState(() => new KeyboardShortcutsManager());

  // Workspace Manager
  const [workspaceManager] = useState(() => new WorkspaceManager());
  const [currentWorkspace, setCurrentWorkspace] = useState(() => workspaceManager.getCurrentWorkspace());

  // Custom node types
  const nodeTypes = useMemo(() => ({ custom: CustomNode }), []);

  // Get selected nodes
  const selectedNodes = useMemo(() => {
    return nodes.filter(node => node.selected);
  }, [nodes]);

  // Save current state to undo/redo history
  const saveState = useCallback((description) => {
    undoRedoManager.pushState({ nodes, edges }, description);
  }, [nodes, edges, undoRedoManager]);

  // Load workspace on mount
  useEffect(() => {
    const workspace = workspaceManager.getCurrentWorkspace();
    if (workspace && workspace.nodes.length > 0) {
      setNodes(workspace.nodes);
      setEdges(workspace.edges);
    }
  }, []);

  // Auto-save workspace state
  useEffect(() => {
    const saveTimer = setTimeout(() => {
      workspaceManager.saveCurrentWorkspaceState(nodes, edges);
    }, 1000); // Debounce 1 second

    return () => clearTimeout(saveTimer);
  }, [nodes, edges, workspaceManager]);

  // Subscribe to undo/redo changes
  useEffect(() => {
    const unsubscribe = undoRedoManager.subscribe((info) => {
      setCanUndo(info.canUndo);
      setCanRedo(info.canRedo);
    });

    // Initialize with current state
    saveState('Initial state');

    return unsubscribe;
  }, [undoRedoManager, saveState]);

  // Undo/Redo handlers
  const handleUndo = useCallback(() => {
    const state = undoRedoManager.undo();
    if (state) {
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  }, [undoRedoManager, setNodes, setEdges]);

  const handleRedo = useCallback(() => {
    const state = undoRedoManager.redo();
    if (state) {
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  }, [undoRedoManager, setNodes, setEdges]);

  const handleJumpToState = useCallback((index) => {
    const state = undoRedoManager.jumpToState(index);
    if (state) {
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  }, [undoRedoManager, setNodes, setEdges]);

  // Clipboard handlers
  const handleCopy = useCallback(() => {
    if (selectedNodes.length > 0) {
      clipboardManager.copyNodes(selectedNodes, edges);
    }
  }, [selectedNodes, edges, clipboardManager]);

  const handleCut = useCallback(() => {
    if (selectedNodes.length > 0) {
      clipboardManager.cutNodes(selectedNodes, edges);
      // Delete selected nodes inline to avoid dependency issues
      const selectedIds = new Set(selectedNodes.map(n => n.id));
      setNodes((nds) => nds.filter(n => !selectedIds.has(n.id)));
      setEdges((eds) => eds.filter(e => !selectedIds.has(e.source) && !selectedIds.has(e.target)));
      saveState('Cut nodes');
    }
  }, [selectedNodes, edges, clipboardManager, setNodes, setEdges, saveState]);

  const handlePaste = useCallback(() => {
    const result = clipboardManager.pasteNodes();
    if (result) {
      setNodes((nds) => [...nds.map(n => ({ ...n, selected: false })), ...result.nodes]);
      setEdges((eds) => [...eds, ...result.edges]);
      saveState('Paste nodes');
    }
  }, [clipboardManager, setNodes, setEdges, saveState]);

  const handleDuplicate = useCallback(() => {
    if (selectedNodes.length > 0) {
      const result = clipboardManager.duplicateNodes(selectedNodes, edges);
      if (result) {
        setNodes((nds) => [...nds.map(n => ({ ...n, selected: false })), ...result.nodes]);
        setEdges((eds) => [...eds, ...result.edges]);
        saveState('Duplicate nodes');
      }
    }
  }, [selectedNodes, edges, clipboardManager, setNodes, setEdges, saveState]);

  // Selection handlers
  const handleSelectAll = useCallback(() => {
    setNodes((nds) => nds.map(n => ({ ...n, selected: true })));
  }, [setNodes]);

  const handleDeselectAll = useCallback(() => {
    setNodes((nds) => nds.map(n => ({ ...n, selected: false })));
    setSelectedNode(null);
  }, [setNodes]);

  // Delete selected nodes
  const handleDeleteSelectedNodes = useCallback(() => {
    if (selectedNodes.length === 0) return;

    const selectedIds = new Set(selectedNodes.map(n => n.id));
    setNodes((nds) => nds.filter(n => !selectedIds.has(n.id)));
    setEdges((eds) => eds.filter(e => !selectedIds.has(e.source) && !selectedIds.has(e.target)));
    setSelectedNode(null);
    saveState('Delete nodes');
  }, [selectedNodes, setNodes, setEdges, saveState]);

  // Setup keyboard shortcuts
  useEffect(() => {
    // Register all shortcuts
    const shortcuts = {
      // Undo/Redo
      'ctrl+z': () => handleUndo(),
      'ctrl+shift+z': () => handleRedo(),
      'ctrl+y': () => handleRedo(),

      // Clipboard
      'ctrl+c': () => handleCopy(),
      'ctrl+x': () => handleCut(),
      'ctrl+v': () => handlePaste(),
      'ctrl+d': () => handleDuplicate(),

      // Selection
      'ctrl+a': () => handleSelectAll(),
      'escape': () => handleDeselectAll(),
      'delete': () => handleDeleteSelectedNodes(),
      'backspace': () => handleDeleteSelectedNodes(),

      // View
      'ctrl+0': () => reactFlowInstance?.fitView(),
      'ctrl+=': () => reactFlowInstance?.zoomIn(),
      'ctrl+-': () => reactFlowInstance?.zoomOut(),

      // Search
      'ctrl+f': () => setShowSearchDialog(true),

      // Workflow
      'ctrl+s': () => handleSaveWorkflow(),
      'ctrl+o': () => handleLoadWorkflow(),

      // Panels
      'ctrl+shift+h': () => setShowHistoryPanel(prev => !prev),
      '?': () => setShowShortcutsDialog(prev => !prev),
    };

    Object.entries(shortcuts).forEach(([key, handler]) => {
      const config = defaultWorkflowShortcuts[key];
      shortcutsManager.register(
        key,
        handler,
        config?.description || '',
        config?.category || 'General'
      );
    });

    const handleKeyDown = (event) => {
      // Don't handle shortcuts when typing in input fields
      if (event.target.tagName === 'INPUT' || 
          event.target.tagName === 'TEXTAREA' ||
          event.target.isContentEditable) {
        return;
      }

      shortcutsManager.handleKeyDown(event);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      shortcutsManager.clear();
    };
  }, [
    shortcutsManager,
    handleUndo,
    handleRedo,
    handleCopy,
    handleCut,
    handlePaste,
    handleDuplicate,
    handleSelectAll,
    handleDeselectAll,
    handleDeleteSelectedNodes,
    reactFlowInstance,
  ]);

  // Connection validation with type checking
  const isValidConnection = useCallback((connection) => {
    const sourceNode = nodes.find(n => n.id === connection.source);
    const targetNode = nodes.find(n => n.id === connection.target);

    if (!sourceNode || !targetNode) return false;

    const sourceOutput = sourceNode.data.outputs?.find(o => o.id === connection.sourceHandle);
    const targetInput = targetNode.data.inputs?.find(i => i.id === connection.targetHandle);

    if (!sourceOutput || !targetInput) return false;

    // Allow connections if types match or if either is a wildcard (*)
    return sourceOutput.type === targetInput.type || 
           sourceOutput.type === '*' || 
           targetInput.type === '*';
  }, [nodes]);

  // Handle connection with type validation
  const onConnect = useCallback(
    (params) => {
      if (isValidConnection(params)) {
        setEdges((eds) => addEdge({
          ...params,
          type: 'default',
          animated: false,
          style: { stroke: getEdgeColor(params), strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: getEdgeColor(params),
          },
        }, eds));
        saveState('Connect nodes');
      }
    },
    [setEdges, isValidConnection, saveState]
  );

  // Get edge color based on connection type
  const getEdgeColor = (connection) => {
    const sourceNode = nodes.find(n => n.id === connection.source);
    if (!sourceNode) return '#5a5aff';

    const output = sourceNode.data.outputs?.find(o => o.id === connection.sourceHandle);
    if (!output) return '#5a5aff';

    const colors = {
      MODEL: '#b366ff',
      CLIP: '#ffd500',
      VAE: '#ff6e6e',
      LATENT: '#00d4ff',
      IMAGE: '#64b5f6',
      CONDITIONING: '#a5d6a7',
    };
    return colors[output.type] || '#5a5aff';
  };

  // Add node from palette or drag-and-drop
  const addNode = useCallback((nodeType, position) => {
    const definition = nodeDefinitions[nodeType];
    if (!definition) return;

    const newNode = {
      id: `${nodeType}-${Date.now()}`,
      type: 'custom',
      position: position || {
        x: Math.random() * 400 + 100,
        y: Math.random() * 400 + 100,
      },
      data: {
        label: definition.name,
        category: definition.category,
        color: definition.color,
        inputs: definition.inputs.map((input, idx) => ({
          ...input,
          id: input.id || `input-${idx}`,
        })),
        outputs: definition.outputs.map((output, idx) => ({
          ...output,
          id: output.id || `output-${idx}`,
        })),
        properties: definition.properties.map(prop => ({ ...prop })),
      },
    };

    setNodes((nds) => [...nds, newNode]);
    saveState(`Add ${definition.name} node`);
  }, [setNodes, saveState]);

  // Handle drag and drop from palette
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData('application/reactflow');
      if (!nodeType || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(nodeType, position);
    },
    [reactFlowInstance, addNode]
  );

  // Node selection
  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
  }, []);

  // Context menu handling
  const onNodeContextMenu = useCallback((event, node) => {
    event.preventDefault();
    setContextMenu({
      position: { x: event.clientX, y: event.clientY },
      items: [
        { label: 'Copy', icon: '📋', action: () => handleCopy() },
        { label: 'Cut', icon: '✂️', action: () => handleCut() },
        { label: 'Duplicate', icon: '📑', action: () => handleDuplicate() },
        { type: 'separator' },
        { label: 'Delete', icon: '🗑️', action: () => handleDeleteSelectedNodes() },
        { type: 'separator' },
        { label: 'Properties', icon: '⚙️', action: () => setSelectedNode(node) },
      ],
    });
  }, [handleCopy, handleCut, handleDuplicate, handleDeleteSelectedNodes]);

  const onPaneContextMenu = useCallback((event) => {
    event.preventDefault();
    setContextMenu({
      position: { x: event.clientX, y: event.clientY },
      items: [
        { label: 'Paste', icon: '📋', action: () => handlePaste(), disabled: !clipboardManager.hasContent() },
        { type: 'separator' },
        { label: 'Select All', icon: '☑️', shortcut: 'Ctrl+A', action: () => handleSelectAll() },
      ],
    });
  }, [handlePaste, handleSelectAll, clipboardManager]);

  // Property change handler
  const handlePropertyChange = useCallback((nodeId, propertyId, value) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          const updatedProperties = node.data.properties.map((prop) =>
            prop.id === propertyId ? { ...prop, value } : prop
          );
          return {
            ...node,
            data: {
              ...node.data,
              properties: updatedProperties,
              [propertyId]: value,
            },
          };
        }
        return node;
      })
    );

    if (selectedNode?.id === nodeId) {
      setSelectedNode((prev) => {
        const updatedProperties = prev.data.properties.map((prop) =>
          prop.id === propertyId ? { ...prop, value } : prop
        );
        return {
          ...prev,
          data: {
            ...prev.data,
            properties: updatedProperties,
            [propertyId]: value,
          },
        };
      });
    }

    saveState('Change property');
  }, [setNodes, selectedNode, saveState]);

  // Workflow actions
  const handleSaveWorkflow = useCallback(() => {
    const workflow = exportWorkflow(nodes, edges);
    const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges]);

  const handleLoadWorkflow = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (file) {
        const text = await file.text();
        const workflow = JSON.parse(text);
        const { nodes: loadedNodes, edges: loadedEdges } = importWorkflow(workflow);
        setNodes(loadedNodes);
        setEdges(loadedEdges);
        saveState('Load workflow');
      }
    };
    input.click();
  }, [setNodes, setEdges, saveState]);

  // Workspace actions
  const handleClearWorkspace = useCallback(() => {
    if (confirm('Clear current workspace? This will remove all nodes and edges.')) {
      setNodes([]);
      setEdges([]);
      workspaceManager.clearCurrentWorkspace();
      saveState('Clear workspace');
    }
  }, [setNodes, setEdges, workspaceManager, saveState]);

  const handleSwitchWorkspace = useCallback((workspaceId) => {
    const workspace = workspaceManager.switchWorkspace(workspaceId);
    if (workspace) {
      setCurrentWorkspace(workspace);
      setNodes(workspace.nodes || []);
      setEdges(workspace.edges || []);
      saveState(`Switch to ${workspace.name}`);
      setShowWorkspacePanel(false);
    }
  }, [workspaceManager, setNodes, setEdges, saveState]);

  return (
    <div className="workflow-editor-enhanced h-screen flex flex-col bg-gray-900">
      {/* Accessibility Helper */}
      <AccessibilityHelper
        nodes={nodes}
        edges={edges}
        selectedNode={selectedNode}
        onNodeSelect={setSelectedNode}
        onNodeAction={(action, node) => {
          if (action === 'edit') setSelectedNode(node);
        }}
      />

      {/* Top Toolbar */}
      <div className="flex items-center justify-between p-2 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-2">
          {/* Workspace Info */}
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-700 rounded">
            <span className="text-gray-400 text-sm">Workspace:</span>
            <span className="text-white font-medium">{currentWorkspace?.name || 'Default'}</span>
          </div>

          <div className="w-px h-6 bg-gray-700" />

          <HistoryIndicator
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onShowHistory={() => setShowHistoryPanel(true)}
          />
          
          <div className="w-px h-6 bg-gray-700" />
          
          <button
            onClick={handleSaveWorkflow}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
            title="Save Workflow (Ctrl+S)"
          >
            💾 Save
          </button>
          
          <button
            onClick={handleLoadWorkflow}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
            title="Load Workflow (Ctrl+O)"
          >
            📂 Load
          </button>

          <div className="w-px h-6 bg-gray-700" />

          <button
            onClick={handleClearWorkspace}
            className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded transition-colors"
            title="Clear Workspace"
          >
            🗑️ Clear
          </button>

          <button
            onClick={() => setShowWorkspacePanel(true)}
            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors"
            title="Manage Workspaces"
          >
            📁 Workspaces
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSearchDialog(true)}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
            title="Search (Ctrl+F)"
          >
            🔍
          </button>
          
          <button
            onClick={() => setShowShortcutsDialog(true)}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
            title="Keyboard Shortcuts (?)"
          >
            ⌨️
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Node Palette */}
        <NodePalette onAddNode={addNode} favoritesManager={favoritesManager} />

        {/* Canvas */}
        <div className="flex-1 relative" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onNodeClick={onNodeClick}
            onNodeContextMenu={onNodeContextMenu}
            onPaneContextMenu={onPaneContextMenu}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            isValidConnection={isValidConnection}
            fitView
            snapToGrid
            snapGrid={[15, 15]}
          >
            <Controls />
            <MiniMap
              nodeColor={(node) => node.data.color || '#4a4a4a'}
              maskColor="rgba(0, 0, 0, 0.6)"
            />
            <Background variant="dots" gap={15} size={1} color="#333" />
          </ReactFlow>
        </div>

        {/* Properties Panel */}
        {selectedNode && (
          <PropertiesPanel
            selectedNode={selectedNode}
            onPropertyChange={handlePropertyChange}
            onSlotAction={() => {}}
          />
        )}

        {/* History Panel */}
        {showHistoryPanel && (
          <HistoryPanel
            history={undoRedoManager.getHistory()}
            currentIndex={undoRedoManager.currentIndex}
            onJumpToState={handleJumpToState}
            onClose={() => setShowHistoryPanel(false)}
          />
        )}
      </div>

      {/* Dialogs */}
      {showSearchDialog && (
        <SearchReplaceDialog
          nodes={nodes}
          onClose={() => setShowSearchDialog(false)}
        />
      )}

      {showShortcutsDialog && (
        <KeyboardShortcutsDialog
          shortcuts={shortcutsManager.getAllShortcuts()}
          onClose={() => setShowShortcutsDialog(false)}
        />
      )}

      {/* Workspace Panel */}
      {showWorkspacePanel && (
        <WorkspacePanel
          workspaceManager={workspaceManager}
          currentWorkspace={currentWorkspace}
          onSwitchWorkspace={handleSwitchWorkspace}
          onClose={() => setShowWorkspacePanel(false)}
        />
      )}

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          position={contextMenu.position}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Keyboard Shortcuts Button */}
      <KeyboardShortcutsButton onClick={() => setShowShortcutsDialog(true)} />
    </div>
  );
}

export default WorkflowEditorEnhanced;

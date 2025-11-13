import React, { useState, useCallback, useRef } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import '../styles/OptimizedWorkflowLayout.css';

/**
 * Optimized Workflow Editor
 * - Maximizes canvas space
 * - Collapsible panels
 * - Compact toolbar
 * - No wasted space
 */
function WorkflowEditorOptimized() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [zenMode, setZenMode] = useState(false);
  const reactFlowWrapper = useRef(null);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
    setRightPanelCollapsed(false);
  }, []);

  const handleAddNode = useCallback((nodeType) => {
    const newNode = {
      id: `${nodeType}-${Date.now()}`,
      type: 'default',
      position: { x: 250, y: 250 },
      data: { label: nodeType },
    };
    setNodes((nds) => [...nds, newNode]);
  }, [setNodes]);

  const handleSave = () => {
    console.log('Saving workflow...', { nodes, edges });
    // Implement save logic
  };

  const handleLoad = () => {
    console.log('Loading workflow...');
    // Implement load logic
  };

  const handleExport = () => {
    const workflow = { nodes, edges };
    const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    a.click();
  };

  const handleClear = () => {
    if (confirm('Clear all nodes?')) {
      setNodes([]);
      setEdges([]);
    }
  };

  const toggleZenMode = () => {
    setZenMode(!zenMode);
  };

  return (
    <div className={`workflow-editor-optimized ${zenMode ? 'zen-mode' : ''}`}>
      {/* Compact Top Toolbar */}
      <div className="workflow-toolbar-compact">
        {/* Left Group */}
        <div className="toolbar-left">
          <div className="toolbar-btn-group">
            <button className="toolbar-btn" onClick={handleSave} title="Save Workflow (Ctrl+S)">
              <span className="toolbar-btn-icon">💾</span>
              <span>Save</span>
            </button>
            <button className="toolbar-btn" onClick={handleLoad} title="Load Workflow (Ctrl+O)">
              <span className="toolbar-btn-icon">📂</span>
              <span>Load</span>
            </button>
          </div>
        </div>

        {/* Center Group */}
        <div className="toolbar-center">
          <div className="toolbar-btn-group">
            <button 
              className="toolbar-btn toolbar-btn-icon-only" 
              onClick={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
              title="Toggle Node Palette"
            >
              <span className="toolbar-btn-icon">📋</span>
            </button>
            <button className="toolbar-btn toolbar-btn-icon-only" title="Undo (Ctrl+Z)">
              <span className="toolbar-btn-icon">↶</span>
            </button>
            <button className="toolbar-btn toolbar-btn-icon-only" title="Redo (Ctrl+Y)">
              <span className="toolbar-btn-icon">↷</span>
            </button>
            <button className="toolbar-btn toolbar-btn-icon-only" onClick={handleClear} title="Clear All">
              <span className="toolbar-btn-icon">🗑️</span>
            </button>
            <button className="toolbar-btn toolbar-btn-icon-only" onClick={toggleZenMode} title="Zen Mode (F11)">
              <span className="toolbar-btn-icon">{zenMode ? '🔲' : '⛶'}</span>
            </button>
          </div>
        </div>

        {/* Right Group */}
        <div className="toolbar-right">
          <div className="toolbar-btn-group">
            <button className="toolbar-btn" onClick={handleExport} title="Export Workflow">
              <span className="toolbar-btn-icon">📤</span>
              <span>Export</span>
            </button>
            <button 
              className="toolbar-btn" 
              onClick={() => setRightPanelCollapsed(!rightPanelCollapsed)}
              title="Toggle Properties"
            >
              <span className="toolbar-btn-icon">⚙️</span>
              <span>Properties</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="workflow-content">
        {/* Left Panel - Node Palette */}
        <div className={`workflow-left-panel ${leftPanelCollapsed ? 'collapsed' : ''}`}>
          <button 
            className="panel-toggle"
            onClick={() => setLeftPanelCollapsed(!leftPanelCollapsed)}
            title={leftPanelCollapsed ? 'Show Nodes' : 'Hide Nodes'}
          >
            {leftPanelCollapsed ? '▶' : '◀'}
          </button>
          
          {!leftPanelCollapsed && (
            <>
              <div className="panel-header">
                <div className="panel-title">
                  <span>📦</span>
                  <span>Nodes</span>
                </div>
              </div>
              <div className="panel-content">
                <NodePaletteCompact onAddNode={handleAddNode} />
              </div>
            </>
          )}
        </div>

        {/* Canvas Area - Maximum Space */}
        <div className="workflow-canvas-area">
          <ReactFlow
            ref={reactFlowWrapper}
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap 
              nodeColor={(node) => {
                return '#667eea';
              }}
              style={{
                background: '#16213e',
                border: '1px solid #0f3460',
              }}
            />
          </ReactFlow>

          {/* Floating Action Button */}
          <div className="workflow-fab-container">
            <button 
              className="workflow-fab"
              onClick={() => setShowQuickActions(!showQuickActions)}
              title="Quick Actions"
            >
              {showQuickActions ? '✕' : '+'}
            </button>
          </div>

          {/* Quick Actions Menu */}
          {showQuickActions && (
            <div className="quick-actions-menu">
              <button className="quick-action-item" onClick={() => handleAddNode('Loader')}>
                <span className="quick-action-icon">📦</span>
                <span>Add Loader</span>
              </button>
              <button className="quick-action-item" onClick={() => handleAddNode('Sampler')}>
                <span className="quick-action-icon">🎲</span>
                <span>Add Sampler</span>
              </button>
              <button className="quick-action-item" onClick={() => handleAddNode('VAE')}>
                <span className="quick-action-icon">🌊</span>
                <span>Add VAE</span>
              </button>
              <button className="quick-action-item" onClick={() => handleAddNode('Image')}>
                <span className="quick-action-icon">🖼️</span>
                <span>Add Image</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Panel - Properties */}
        <div className={`workflow-right-panel ${rightPanelCollapsed ? 'collapsed' : ''}`}>
          <button 
            className="panel-toggle"
            onClick={() => setRightPanelCollapsed(!rightPanelCollapsed)}
            title={rightPanelCollapsed ? 'Show Properties' : 'Hide Properties'}
          >
            {rightPanelCollapsed ? '◀' : '▶'}
          </button>
          
          {!rightPanelCollapsed && (
            <>
              <div className="panel-header">
                <div className="panel-title">
                  <span>⚙️</span>
                  <span>Properties</span>
                </div>
              </div>
              <div className="panel-content">
                {selectedNode ? (
                  <PropertiesPanelCompact node={selectedNode} />
                ) : (
                  <div style={{ textAlign: 'center', padding: '32px', color: '#888' }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
                    <p>Select a node to view properties</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="workflow-status-bar">
        <div className="status-left">
          <div className="status-item">
            <span className="status-indicator"></span>
            <span>Ready</span>
          </div>
          <div className="status-item">
            <span>{nodes.length} nodes</span>
          </div>
          <div className="status-item">
            <span>{edges.length} connections</span>
          </div>
        </div>
        <div className="status-center">
          {selectedNode && (
            <span>Selected: {selectedNode.data.label}</span>
          )}
        </div>
        <div className="status-right">
          <div className="status-item">
            <span>Zoom: 100%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact Node Palette Component
 */
function NodePaletteCompact({ onAddNode }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(new Set(['Loaders', 'Sampling']));

  const nodeCategories = {
    'Loaders': ['CheckpointLoader', 'LoraLoader', 'VAELoader', 'ControlNetLoader'],
    'Sampling': ['KSampler', 'KSamplerAdvanced'],
    'Conditioning': ['CLIPTextEncode', 'ConditioningCombine'],
    'Latent': ['EmptyLatentImage', 'LatentUpscale'],
    'Image': ['SaveImage', 'LoadImage', 'ImageScale'],
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  return (
    <div className="node-palette-compact">
      <div className="node-search-compact">
        <input
          type="text"
          className="node-search-input"
          placeholder="Search nodes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <div className="node-categories-compact">
        {Object.entries(nodeCategories).map(([category, nodes]) => (
          <div key={category} className="node-category-compact">
            <div 
              className="node-category-header"
              onClick={() => toggleCategory(category)}
            >
              <span>{category}</span>
              <span>{expandedCategories.has(category) ? '▼' : '▶'}</span>
            </div>
            {expandedCategories.has(category) && (
              <div className="node-list-compact">
                {nodes
                  .filter(node => node.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(node => (
                    <div
                      key={node}
                      className="node-item-compact"
                      onClick={() => onAddNode(node)}
                      draggable
                    >
                      {node}
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Compact Properties Panel Component
 */
function PropertiesPanelCompact({ node }) {
  return (
    <div style={{ color: '#e0e0e0' }}>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
          {node.data.label}
        </h3>
        <p style={{ fontSize: '12px', color: '#888' }}>
          ID: {node.id}
        </p>
      </div>
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: '#888' }}>
          Position
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="number"
            value={Math.round(node.position.x)}
            readOnly
            style={{
              flex: 1,
              padding: '6px',
              background: '#0f3460',
              border: '1px solid #1a5490',
              borderRadius: '4px',
              color: '#e0e0e0',
              fontSize: '12px',
            }}
          />
          <input
            type="number"
            value={Math.round(node.position.y)}
            readOnly
            style={{
              flex: 1,
              padding: '6px',
              background: '#0f3460',
              border: '1px solid #1a5490',
              borderRadius: '4px',
              color: '#e0e0e0',
              fontSize: '12px',
            }}
          />
        </div>
      </div>

      <div style={{ fontSize: '12px', color: '#888', marginTop: '24px' }}>
        <p>Node properties will appear here</p>
      </div>
    </div>
  );
}

export default WorkflowEditorOptimized;

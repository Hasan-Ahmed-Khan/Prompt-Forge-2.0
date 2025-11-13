import React, { useState, useEffect, useRef, useCallback } from 'react';
import '../styles/NodeGraphEditor.css';

/**
 * Node Graph Editor Component
 * ComfyUI-style visual node editor with drag-and-drop workflow creation
 */
function NodeGraphEditor({ workflow, onWorkflowChange, onExecute }) {
  const [nodes, setNodes] = useState(workflow?.nodes || []);
  const [connections, setConnections] = useState(workflow?.connections || []);
  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingNode, setDraggingNode] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [nodeLibrary, setNodeLibrary] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNodePalette, setShowNodePalette] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Load node library from backend
  useEffect(() => {
    loadNodeLibrary();
  }, []);

  const loadNodeLibrary = async () => {
    try {
      if (window.electron?.invoke) {
        const definitions = await window.electron.invoke('get-node-definitions');
        const libraryNodes = Object.entries(definitions).map(([name, def]) => ({
          id: name,
          name: def.display_name || name,
          category: def.category,
          description: def.description,
          inputs: def.input_types,
          outputs: def.output,
          outputNames: def.output_names,
        }));
        setNodeLibrary(libraryNodes);
      } else {
        // Fallback: use mock nodes for demo
        setNodeLibrary([
          {
            id: 'LoadImage',
            name: 'Load Image',
            category: 'image',
            description: 'Load an image file',
            inputs: { required: { image: ['STRING'] } },
            outputs: ['IMAGE', 'MASK'],
            outputNames: ['image', 'mask'],
          },
          {
            id: 'SaveImage',
            name: 'Save Image',
            category: 'image',
            description: 'Save an image file',
            inputs: { required: { images: ['IMAGE'] } },
            outputs: [],
            outputNames: [],
          },
        ]);
      }
    } catch (error) {
      console.error('Failed to load node library:', error);
      setNodeLibrary([]);
    }
  };

  // Add node to canvas
  const addNode = useCallback((nodeType, position) => {
    const newNode = {
      id: `node_${Date.now()}`,
      type: nodeType.id,
      name: nodeType.name,
      position: position || { x: 100, y: 100 },
      inputs: nodeType.inputs,
      outputs: nodeType.outputs,
      outputNames: nodeType.outputNames,
      properties: {},
    };

    setNodes(prev => [...prev, newNode]);
    setShowNodePalette(false);
  }, []);

  // Remove node
  const removeNode = useCallback((nodeId) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setConnections(prev => prev.filter(c => c.from !== nodeId && c.to !== nodeId));
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
  }, [selectedNode]);

  // Start connection
  const startConnection = useCallback((nodeId, outputIndex) => {
    setConnectingFrom({ nodeId, outputIndex });
  }, []);

  // Complete connection
  const completeConnection = useCallback((targetNodeId, inputName) => {
    if (!connectingFrom) return;

    const newConnection = {
      id: `conn_${Date.now()}`,
      from: connectingFrom.nodeId,
      fromOutput: connectingFrom.outputIndex,
      to: targetNodeId,
      toInput: inputName,
    };

    setConnections(prev => [...prev, newConnection]);
    setConnectingFrom(null);
  }, [connectingFrom]);

  // Handle node drag
  const handleNodeDragStart = useCallback((e, node) => {
    e.stopPropagation();
    setDraggingNode({
      node,
      startX: e.clientX - node.position.x,
      startY: e.clientY - node.position.y,
    });
  }, []);

  const handleNodeDrag = useCallback((e) => {
    if (!draggingNode) return;

    const newX = (e.clientX - draggingNode.startX) / zoom;
    const newY = (e.clientY - draggingNode.startY) / zoom;

    setNodes(prev => prev.map(n =>
      n.id === draggingNode.node.id
        ? { ...n, position: { x: newX, y: newY } }
        : n
    ));
  }, [draggingNode, zoom]);

  const handleNodeDragEnd = useCallback(() => {
    setDraggingNode(null);
  }, []);

  // Handle canvas panning
  const handleCanvasPanStart = useCallback((e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) { // Middle mouse or Alt+Left
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleCanvasPan = useCallback((e) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  }, [isPanning, panStart]);

  const handleCanvasPanEnd = useCallback(() => {
    setIsPanning(false);
  }, []);

  // Handle zoom
  const handleWheel = useCallback((e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.max(0.1, Math.min(3, prev * delta)));
    }
  }, []);

  // Execute workflow
  const handleExecute = useCallback(async () => {
    const workflowData = {
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.type,
        inputs: n.properties,
      })),
      connections: connections.map(c => ({
        from: c.from,
        fromOutput: c.fromOutput,
        to: c.to,
        toInput: c.toInput,
      })),
    };

    if (onExecute) {
      await onExecute(workflowData);
    }
  }, [nodes, connections, onExecute]);

  // Filter node library
  const filteredNodes = nodeLibrary.filter(node =>
    node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    node.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group nodes by category
  const nodesByCategory = filteredNodes.reduce((acc, node) => {
    if (!acc[node.category]) {
      acc[node.category] = [];
    }
    acc[node.category].push(node);
    return acc;
  }, {});

  return (
    <div className="node-graph-editor">
      {/* Toolbar */}
      <div className="node-graph-toolbar">
        <button
          className="toolbar-btn"
          onClick={() => setShowNodePalette(!showNodePalette)}
        >
          <span className="toolbar-btn-icon">➕</span>
          <span>Add Node</span>
        </button>
        
        <button className="toolbar-btn" onClick={handleExecute}>
          <span className="toolbar-btn-icon">▶️</span>
          <span>Execute</span>
        </button>

        <div className="toolbar-divider" />

        <button className="toolbar-btn" onClick={() => setZoom(1)}>
          <span className="toolbar-btn-icon">🔍</span>
          <span>Reset Zoom</span>
        </button>

        <div className="zoom-indicator">
          {Math.round(zoom * 100)}%
        </div>

        <div className="toolbar-spacer" />

        <button className="toolbar-btn" onClick={() => setNodes([])}>
          <span className="toolbar-btn-icon">🗑️</span>
          <span>Clear All</span>
        </button>
      </div>

      {/* Node Palette */}
      {showNodePalette && (
        <div className="node-palette">
          <div className="node-palette-header">
            <input
              type="text"
              className="node-search"
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            <button
              className="node-palette-close"
              onClick={() => setShowNodePalette(false)}
            >
              ✕
            </button>
          </div>

          <div className="node-palette-content">
            {Object.entries(nodesByCategory).map(([category, categoryNodes]) => (
              <div key={category} className="node-category">
                <div className="node-category-header">{category}</div>
                <div className="node-category-items">
                  {categoryNodes.map(node => (
                    <div
                      key={node.id}
                      className="node-palette-item"
                      onClick={() => addNode(node)}
                    >
                      <div className="node-palette-item-name">{node.name}</div>
                      {node.description && (
                        <div className="node-palette-item-desc">{node.description}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Canvas */}
      <div
        ref={canvasRef}
        className="node-graph-canvas"
        onMouseDown={handleCanvasPanStart}
        onMouseMove={(e) => {
          handleCanvasPan(e);
          handleNodeDrag(e);
        }}
        onMouseUp={() => {
          handleCanvasPanEnd();
          handleNodeDragEnd();
        }}
        onWheel={handleWheel}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {/* Render connections */}
        <svg className="node-connections">
          {connections.map(conn => {
            const fromNode = nodes.find(n => n.id === conn.from);
            const toNode = nodes.find(n => n.id === conn.to);
            if (!fromNode || !toNode) return null;

            const x1 = fromNode.position.x + 200;
            const y1 = fromNode.position.y + 50 + (conn.fromOutput * 30);
            const x2 = toNode.position.x;
            const y2 = toNode.position.y + 80;

            return (
              <path
                key={conn.id}
                d={`M ${x1} ${y1} C ${x1 + 100} ${y1}, ${x2 - 100} ${y2}, ${x2} ${y2}`}
                className="node-connection"
                stroke="var(--accent-primary)"
                strokeWidth="2"
                fill="none"
              />
            );
          })}
        </svg>

        {/* Render nodes */}
        {nodes.map(node => (
          <div
            key={node.id}
            className={`node ${selectedNode?.id === node.id ? 'selected' : ''}`}
            style={{
              left: node.position.x,
              top: node.position.y,
            }}
            onClick={() => setSelectedNode(node)}
          >
            <div
              className="node-header"
              onMouseDown={(e) => handleNodeDragStart(e, node)}
            >
              <span className="node-title">{node.name}</span>
              <button
                className="node-remove"
                onClick={(e) => {
                  e.stopPropagation();
                  removeNode(node.id);
                }}
              >
                ✕
              </button>
            </div>

            <div className="node-body">
              {/* Inputs */}
              {Object.entries(node.inputs?.required || {}).map(([name, spec]) => (
                <div key={name} className="node-input">
                  <div
                    className="node-socket input"
                    onClick={() => completeConnection(node.id, name)}
                  />
                  <span className="node-input-label">{name}</span>
                </div>
              ))}

              {/* Outputs */}
              {node.outputs?.map((output, idx) => (
                <div key={idx} className="node-output">
                  <span className="node-output-label">
                    {node.outputNames?.[idx] || output}
                  </span>
                  <div
                    className="node-socket output"
                    onClick={() => startConnection(node.id, idx)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Properties Panel */}
      {selectedNode && (
        <div className="node-properties-panel">
          <div className="properties-header">
            <h3>{selectedNode.name}</h3>
            <button onClick={() => setSelectedNode(null)}>✕</button>
          </div>
          <div className="properties-content">
            {Object.entries(selectedNode.inputs?.required || {}).map(([name, spec]) => (
              <div key={name} className="property-field">
                <label>{name}</label>
                <input
                  type="text"
                  value={selectedNode.properties[name] || ''}
                  onChange={(e) => {
                    setNodes(prev => prev.map(n =>
                      n.id === selectedNode.id
                        ? {
                            ...n,
                            properties: { ...n.properties, [name]: e.target.value }
                          }
                        : n
                    ));
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default NodeGraphEditor;

import React, { useRef, useState, useCallback, useEffect } from 'react';
import AdvancedNodeRenderer from './AdvancedNodeRenderer';
import ConnectionRenderer from './ConnectionRenderer';

/**
 * Workflow Canvas
 * Main canvas for node-based workflow editing with pan/zoom
 */
function WorkflowCanvas({
  nodes,
  connections,
  selectedNode,
  zoom,
  pan,
  onNodeSelect,
  onNodeMove,
  onNodeDelete,
  onAddConnection,
  onDeleteConnection,
  onZoomChange,
  onPanChange,
}) {
  const canvasRef = useRef(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggingNode, setDraggingNode] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [tempConnection, setTempConnection] = useState(null);

  // Handle canvas panning
  const handleMouseDown = useCallback((e) => {
    // Middle mouse or Space+Left mouse for panning
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
    // Deselect node when clicking canvas background
    else if (e.button === 0 && e.target.classList.contains('workflow-canvas')) {
      onNodeSelect(null);
    }
  }, [pan, onNodeSelect]);

  const handleMouseMove = useCallback((e) => {
    // Handle panning
    if (isPanning) {
      onPanChange({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    // Handle node dragging
    if (draggingNode) {
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const newX = (e.clientX - canvasRect.left - pan.x) / zoom - draggingNode.offsetX;
      const newY = (e.clientY - canvasRect.top - pan.y) / zoom - draggingNode.offsetY;
      onNodeMove(draggingNode.nodeId, { x: newX, y: newY });
      return;
    }

    // Handle connection dragging
    if (connectingFrom) {
      const canvasRect = canvasRef.current.getBoundingClientRect();
      setTempConnection({
        x1: connectingFrom.x,
        y1: connectingFrom.y,
        x2: (e.clientX - canvasRect.left - pan.x) / zoom,
        y2: (e.clientY - canvasRect.top - pan.y) / zoom,
        type: connectingFrom.type,
      });
    }
  }, [isPanning, panStart, draggingNode, connectingFrom, pan, zoom, onPanChange, onNodeMove]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
    setConnectingFrom(null);
    setTempConnection(null);
  }, []);

  // Handle zoom with mouse wheel
  const handleWheel = useCallback((e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(5, zoom * delta));
      onZoomChange(newZoom);
    }
  }, [zoom, onZoomChange]);

  // Node drag handlers
  const handleNodeDragStart = useCallback((nodeId, e) => {
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    setDraggingNode({
      nodeId,
      offsetX: 100, // Half of node width
      offsetY: 20,  // Approximate header height
    });
    onNodeSelect(node);
  }, [nodes, onNodeSelect]);

  // Connection handlers
  const handleConnectionStart = useCallback((nodeId, outputIndex, outputType, e) => {
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setConnectingFrom({
      nodeId,
      outputIndex,
      type: outputType,
      x: (rect.left + rect.width / 2 - pan.x) / zoom,
      y: (rect.top + rect.height / 2 - pan.y) / zoom,
    });
  }, [nodes, pan, zoom]);

  const handleConnectionEnd = useCallback((nodeId, inputName, inputType) => {
    if (!connectingFrom) return;

    // Validate connection type
    if (connectingFrom.type !== inputType && connectingFrom.type !== '*' && inputType !== '*') {
      console.warn(`Type mismatch: ${connectingFrom.type} -> ${inputType}`);
      setConnectingFrom(null);
      setTempConnection(null);
      return;
    }

    // Don't connect to same node
    if (connectingFrom.nodeId === nodeId) {
      setConnectingFrom(null);
      setTempConnection(null);
      return;
    }

    // Add connection
    onAddConnection({
      from: connectingFrom.nodeId,
      fromOutput: connectingFrom.outputIndex,
      to: nodeId,
      toInput: inputName,
      type: connectingFrom.type,
    });

    setConnectingFrom(null);
    setTempConnection(null);
  }, [connectingFrom, onAddConnection]);

  // Setup global mouse up listener
  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseUp]);

  // Get node screen position
  const getNodeScreenPosition = (node) => {
    return {
      x: node.position.x * zoom + pan.x,
      y: node.position.y * zoom + pan.y,
    };
  };

  return (
    <div className="workflow-canvas-container">
      <div
        ref={canvasRef}
        className={`workflow-canvas ${isPanning ? 'panning' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
      >
        {/* Infinite Grid Background */}
        <div 
          className="workflow-canvas-grid" 
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px)`,
            backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          }}
        />

        {/* Transformed content */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            position: 'absolute',
            top: 0,
            left: 0,
            width: '10000px',
            height: '10000px',
          }}
        >
          {/* Connections */}
          <ConnectionRenderer
            connections={connections}
            nodes={nodes}
            zoom={zoom}
            pan={pan}
            tempConnection={tempConnection}
            onDeleteConnection={onDeleteConnection}
          />

          {/* Nodes */}
          {nodes.map(node => (
            <AdvancedNodeRenderer
              key={node.id}
              node={node}
              isSelected={selectedNode?.id === node.id}
              connections={connections}
              zoom={zoom}
              onDragStart={(e) => handleNodeDragStart(node.id, e)}
              onSelect={() => onNodeSelect(node)}
              onDelete={() => onNodeDelete(node.id)}
              onConnectionStart={handleConnectionStart}
              onConnectionEnd={handleConnectionEnd}
            />
          ))}
        </div>
      </div>

      {/* Zoom Controls */}
      <div className="workflow-zoom-controls">
        <button 
          className="workflow-toolbar-btn"
          onClick={() => onZoomChange(Math.min(5, zoom * 1.2))}
          title="Zoom In (Ctrl+Wheel Up)"
        >
          +
        </button>
        <div className="workflow-zoom-display">{Math.round(zoom * 100)}%</div>
        <button 
          className="workflow-toolbar-btn"
          onClick={() => onZoomChange(Math.max(0.1, zoom * 0.8))}
          title="Zoom Out (Ctrl+Wheel Down)"
        >
          −
        </button>
        <button 
          className="workflow-toolbar-btn"
          onClick={() => { onZoomChange(1); onPanChange({ x: 0, y: 0 }); }}
          title="Reset View"
        >
          ⊙
        </button>
      </div>

      {/* Minimap */}
      <div className="workflow-minimap">
        <svg width="100%" height="100%" viewBox="-1000 -1000 2000 2000">
          {nodes.map(node => (
            <rect
              key={node.id}
              x={node.position.x / 5}
              y={node.position.y / 5}
              width={40}
              height={30}
              fill={selectedNode?.id === node.id ? 'var(--wf-node-selected)' : 'var(--wf-node-border)'}
              opacity={0.7}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

export default WorkflowCanvas;

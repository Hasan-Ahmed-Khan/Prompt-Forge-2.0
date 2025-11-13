import React, { useMemo } from 'react';

/**
 * Connection Renderer
 * Renders connections between nodes with bezier curves
 */
function ConnectionRenderer({
  connections,
  nodes,
  zoom,
  pan,
  tempConnection,
  onDeleteConnection,
}) {
  // Get type color
  const getTypeColor = (type) => {
    const typeMap = {
      MODEL: 'model',
      CLIP: 'clip',
      VAE: 'vae',
      LATENT: 'latent',
      IMAGE: 'image',
      CONDITIONING: 'conditioning',
      MASK: 'mask',
      CONTROL_NET: 'controlnet',
      STRING: 'string',
      INT: 'int',
      FLOAT: 'float',
      BOOLEAN: 'boolean',
    };
    return `var(--wf-type-${typeMap[type] || 'string'})`;
  };

  // Calculate connection path
  const getConnectionPath = (fromNode, toNode, fromOutput, toInput) => {
    if (!fromNode || !toNode) return '';

    // Calculate socket positions
    const fromInputCount = Object.keys(fromNode.inputs?.required || {}).length +
                          Object.keys(fromNode.inputs?.optional || {}).length;
    const fromY = fromNode.position.y + 40 + (fromInputCount * 28) + 12 + (fromOutput * 28) + 14;
    const fromX = fromNode.position.x + 200;

    const toInputs = [
      ...Object.keys(toNode.inputs?.required || {}),
      ...Object.keys(toNode.inputs?.optional || {}),
    ];
    const toInputIndex = toInputs.indexOf(toInput);
    const toY = toNode.position.y + 40 + (toInputIndex * 28) + 14;
    const toX = toNode.position.x;

    // Create bezier curve
    const dx = toX - fromX;
    const controlPointOffset = Math.min(Math.abs(dx) / 2, 100);

    return `M ${fromX} ${fromY} C ${fromX + controlPointOffset} ${fromY}, ${toX - controlPointOffset} ${toY}, ${toX} ${toY}`;
  };

  // Render connections
  const connectionPaths = useMemo(() => {
    return connections.map(conn => {
      const fromNode = nodes.find(n => n.id === conn.from);
      const toNode = nodes.find(n => n.id === conn.to);
      
      if (!fromNode || !toNode) return null;

      const path = getConnectionPath(fromNode, toNode, conn.fromOutput, conn.toInput);
      const color = getTypeColor(conn.type);

      return {
        id: conn.id,
        path,
        color,
      };
    }).filter(Boolean);
  }, [connections, nodes]);

  return (
    <svg className="workflow-connections-svg">
      {/* Render connections */}
      {connectionPaths.map(conn => (
        <g key={conn.id}>
          {/* Invisible thick path for easier clicking */}
          <path
            d={conn.path}
            className="workflow-connection"
            stroke="transparent"
            strokeWidth="12"
            style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              if (confirm('Delete this connection?')) {
                onDeleteConnection(conn.id);
              }
            }}
          />
          {/* Visible path */}
          <path
            d={conn.path}
            className="workflow-connection"
            stroke={conn.color}
            style={{ pointerEvents: 'none' }}
          />
        </g>
      ))}

      {/* Temporary connection while dragging */}
      {tempConnection && (
        <path
          d={`M ${tempConnection.x1} ${tempConnection.y1} L ${tempConnection.x2} ${tempConnection.y2}`}
          className="workflow-connection"
          stroke={getTypeColor(tempConnection.type)}
          strokeDasharray="5,5"
          style={{ opacity: 0.6 }}
        />
      )}
    </svg>
  );
}

export default ConnectionRenderer;

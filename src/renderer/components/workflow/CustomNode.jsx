import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

/**
 * Custom Node Component for ComfyUI-style nodes
 * Supports typed connections with colored handles
 */
const CustomNode = memo(({ data, selected }) => {
  const { label, inputs = [], outputs = [], color = '#4a4a4a', category } = data;

  // Connection type colors (ComfyUI-style)
  const getTypeColor = (type) => {
    const colors = {
      MODEL: '#b366ff',      // Purple
      CLIP: '#ffd500',       // Yellow
      VAE: '#ff6e6e',        // Red
      LATENT: '#00d4ff',     // Cyan
      IMAGE: '#64b5f6',      // Light Blue
      CONDITIONING: '#a5d6a7', // Light Green
      MASK: '#ffb74d',       // Orange
      CONTROL_NET: '#ba68c8', // Light Purple
      STRING: '#e0e0e0',     // Light Gray
      INT: '#90caf9',        // Blue
      FLOAT: '#81c784',      // Green
    };
    return colors[type] || '#888888';
  };

  return (
    <div 
      className={`custom-node ${selected ? 'selected' : ''}`}
      style={{ borderColor: selected ? '#5a5aff' : color }}
    >
      {/* Node Header */}
      <div className="node-header" style={{ backgroundColor: color }}>
        <span className="node-title">{label}</span>
        {category && <span className="node-category">{category}</span>}
      </div>

      {/* Node Body */}
      <div className="node-body">
        {/* Input Handles */}
        {inputs.map((input, index) => (
          <div key={`input-${index}`} className="node-slot input-slot">
            <Handle
              type="target"
              position={Position.Left}
              id={input.id}
              style={{
                background: getTypeColor(input.type),
                width: '12px',
                height: '12px',
                border: '2px solid #1a1a1a',
                left: '-6px',
              }}
            />
            <span className="slot-label" style={{ color: getTypeColor(input.type) }}>
              {input.name}
            </span>
            {input.widget && (
              <div className="slot-widget">
                {input.widget}
              </div>
            )}
          </div>
        ))}

        {/* Output Handles */}
        {outputs.map((output, index) => (
          <div key={`output-${index}`} className="node-slot output-slot">
            <span className="slot-label" style={{ color: getTypeColor(output.type) }}>
              {output.name}
            </span>
            <Handle
              type="source"
              position={Position.Right}
              id={output.id}
              style={{
                background: getTypeColor(output.type),
                width: '12px',
                height: '12px',
                border: '2px solid #1a1a1a',
                right: '-6px',
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
});

CustomNode.displayName = 'CustomNode';

export default CustomNode;

import React, { useMemo } from 'react';

/**
 * Advanced Node Renderer
 * Renders individual nodes with inputs, outputs, and properties
 */
function AdvancedNodeRenderer({
  node,
  isSelected,
  connections,
  zoom,
  onDragStart,
  onSelect,
  onDelete,
  onConnectionStart,
  onConnectionEnd,
}) {
  // Get connected inputs/outputs
  const connectedInputs = useMemo(() => {
    return new Set(
      connections
        .filter(c => c.to === node.id)
        .map(c => c.toInput)
    );
  }, [connections, node.id]);

  const connectedOutputs = useMemo(() => {
    return new Set(
      connections
        .filter(c => c.from === node.id)
        .map(c => c.fromOutput)
    );
  }, [connections, node.id]);

  // Get input fields
  const getInputFields = () => {
    const fields = [];
    
    if (node.inputs?.required) {
      Object.entries(node.inputs.required).forEach(([name, spec]) => {
        const type = Array.isArray(spec) ? spec[0] : spec;
        fields.push({ name, type, required: true });
      });
    }

    if (node.inputs?.optional) {
      Object.entries(node.inputs.optional).forEach(([name, spec]) => {
        const type = Array.isArray(spec) ? spec[0] : spec;
        fields.push({ name, type, required: false });
      });
    }

    return fields;
  };

  const inputFields = getInputFields();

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

  return (
    <div
      className={`workflow-node ${isSelected ? 'selected' : ''}`}
      style={{
        left: node.position.x,
        top: node.position.y,
        width: node.size?.width || 200,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Header */}
      <div
        className="workflow-node-header"
        onMouseDown={onDragStart}
      >
        <div className="workflow-node-title">{node.name}</div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--wf-text-disabled)',
            cursor: 'pointer',
            fontSize: '14px',
            padding: '0 4px',
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--wf-error)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--wf-text-disabled)'}
        >
          ✕
        </button>
      </div>

      {/* Body */}
      <div className="workflow-node-body">
        {/* Inputs */}
        {inputFields.map((field, idx) => (
          <div key={field.name} className="workflow-node-slot input">
            <div
              className={`workflow-node-slot-socket ${connectedInputs.has(field.name) ? 'connected' : ''}`}
              data-type={field.type}
              style={{ color: getTypeColor(field.type) }}
              onMouseUp={(e) => {
                e.stopPropagation();
                onConnectionEnd(node.id, field.name, field.type);
              }}
              title={`${field.name} (${field.type})`}
            />
            <span className="workflow-node-slot-label">
              {field.name}
              {field.required && <span style={{ color: 'var(--wf-error)' }}> *</span>}
            </span>
          </div>
        ))}

        {/* Outputs */}
        {node.outputs && node.outputs.length > 0 && (
          <div style={{ marginTop: inputFields.length > 0 ? '12px' : '0', paddingTop: inputFields.length > 0 ? '12px' : '0', borderTop: inputFields.length > 0 ? '1px solid var(--wf-node-border)' : 'none' }}>
            {node.outputs.map((output, idx) => (
              <div key={idx} className="workflow-node-slot output">
                <span className="workflow-node-slot-label">
                  {node.outputNames?.[idx] || output}
                </span>
                <div
                  className={`workflow-node-slot-socket ${connectedOutputs.has(idx) ? 'connected' : ''}`}
                  data-type={output}
                  style={{ color: getTypeColor(output) }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onConnectionStart(node.id, idx, output, e);
                  }}
                  title={`${node.outputNames?.[idx] || output} (${output})`}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category Badge */}
      {node.category && (
        <div
          style={{
            position: 'absolute',
            top: '-8px',
            right: '8px',
            background: 'var(--wf-bg-tertiary)',
            padding: '2px 6px',
            borderRadius: '3px',
            fontSize: '9px',
            color: 'var(--wf-text-disabled)',
            textTransform: 'uppercase',
            border: '1px solid var(--wf-node-border)',
          }}
        >
          {node.category}
        </div>
      )}
    </div>
  );
}

export default AdvancedNodeRenderer;

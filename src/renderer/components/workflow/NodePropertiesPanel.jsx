import React from 'react';

/**
 * Node Properties Panel
 * Edit properties of selected node
 */
function NodePropertiesPanel({ node, onPropertyChange, onClose }) {
  if (!node) return null;

  // Get input fields from node definition
  const getInputFields = () => {
    const fields = [];
    
    // Required inputs
    if (node.inputs?.required) {
      Object.entries(node.inputs.required).forEach(([name, spec]) => {
        fields.push({
          name,
          type: Array.isArray(spec) ? spec[0] : spec,
          required: true,
          options: Array.isArray(spec) && Array.isArray(spec[0]) ? spec[0] : null,
          config: Array.isArray(spec) && spec[1] ? spec[1] : {},
        });
      });
    }

    // Optional inputs
    if (node.inputs?.optional) {
      Object.entries(node.inputs.optional).forEach(([name, spec]) => {
        fields.push({
          name,
          type: Array.isArray(spec) ? spec[0] : spec,
          required: false,
          options: Array.isArray(spec) && Array.isArray(spec[0]) ? spec[0] : null,
          config: Array.isArray(spec) && spec[1] ? spec[1] : {},
        });
      });
    }

    return fields;
  };

  const fields = getInputFields();

  // Render input field based on type
  const renderField = (field) => {
    const value = node.properties[field.name] || '';

    // Dropdown for options
    if (field.options) {
      return (
        <select
          className="workflow-node-property-input"
          value={value}
          onChange={(e) => onPropertyChange(node.id, field.name, e.target.value)}
        >
          <option value="">Select...</option>
          {field.options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
    }

    // Number input
    if (field.type === 'INT' || field.type === 'FLOAT') {
      const min = field.config.min !== undefined ? field.config.min : '';
      const max = field.config.max !== undefined ? field.config.max : '';
      const step = field.type === 'FLOAT' ? (field.config.step || 0.01) : 1;

      return (
        <input
          type="number"
          className="workflow-node-property-input"
          value={value}
          onChange={(e) => onPropertyChange(node.id, field.name, parseFloat(e.target.value) || 0)}
          min={min}
          max={max}
          step={step}
        />
      );
    }

    // Boolean input
    if (field.type === 'BOOLEAN') {
      return (
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={value || false}
            onChange={(e) => onPropertyChange(node.id, field.name, e.target.checked)}
          />
          <span>{value ? 'True' : 'False'}</span>
        </label>
      );
    }

    // Text input (default)
    return (
      <input
        type="text"
        className="workflow-node-property-input"
        value={value}
        onChange={(e) => onPropertyChange(node.id, field.name, e.target.value)}
        placeholder={field.config.placeholder || ''}
      />
    );
  };

  return (
    <div className="workflow-panel">
      <div className="workflow-panel-header">
        <div className="workflow-panel-title">Properties</div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--wf-text-secondary)',
            cursor: 'pointer',
            fontSize: '18px',
          }}
        >
          ✕
        </button>
      </div>

      <div className="workflow-panel-content">
        {/* Node Info */}
        <div style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--wf-node-border)' }}>
          <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>
            {node.name}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--wf-text-disabled)', textTransform: 'uppercase' }}>
            {node.category}
          </div>
        </div>

        {/* Properties */}
        {fields.length > 0 ? (
          fields.map(field => (
            <div key={field.name} className="workflow-node-property">
              <label className="workflow-node-property-label">
                {field.name}
                {field.required && <span style={{ color: 'var(--wf-error)' }}> *</span>}
              </label>
              {renderField(field)}
            </div>
          ))
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--wf-text-disabled)' }}>
            No properties available
          </div>
        )}

        {/* Outputs Info */}
        {node.outputs && node.outputs.length > 0 && (
          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--wf-node-border)' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px', color: 'var(--wf-text-secondary)' }}>
              OUTPUTS
            </div>
            {node.outputs.map((output, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 8px',
                  background: 'var(--wf-bg-tertiary)',
                  borderRadius: '4px',
                  marginBottom: '4px',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: `var(--wf-type-${output.toLowerCase()}, var(--wf-text-secondary))`,
                  }}
                />
                <span>{node.outputNames?.[idx] || output}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default NodePropertiesPanel;

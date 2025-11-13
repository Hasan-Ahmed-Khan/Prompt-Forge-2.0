import React, { useState } from 'react';

/**
 * Properties Panel Component
 * Displays and edits properties for selected nodes
 */
function PropertiesPanel({ selectedNode, onPropertyChange, onSlotAction }) {
  const [expandedSections, setExpandedSections] = useState(new Set(['properties']));

  if (!selectedNode) {
    return (
      <div className="properties-panel">
        <div className="panel-header">
          <h3>Properties</h3>
        </div>
        <div className="panel-empty">
          <p>Select a node to edit its properties</p>
        </div>
      </div>
    );
  }

  const toggleSection = (section) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const renderWidget = (property) => {
    const { id, name, type, value, options, min, max, step } = property;

    switch (type) {
      case 'string':
        return (
          <input
            type="text"
            className="property-input"
            value={value || ''}
            onChange={(e) => onPropertyChange(selectedNode.id, id, e.target.value)}
          />
        );

      case 'multiline':
        return (
          <textarea
            className="property-textarea"
            value={value || ''}
            onChange={(e) => onPropertyChange(selectedNode.id, id, e.target.value)}
            rows={4}
          />
        );

      case 'int':
      case 'float':
        return (
          <input
            type="number"
            className="property-input"
            value={value || 0}
            onChange={(e) => onPropertyChange(selectedNode.id, id, parseFloat(e.target.value))}
            min={min}
            max={max}
            step={step || (type === 'int' ? 1 : 0.1)}
          />
        );

      case 'boolean':
        return (
          <label className="property-checkbox">
            <input
              type="checkbox"
              checked={value || false}
              onChange={(e) => onPropertyChange(selectedNode.id, id, e.target.checked)}
            />
            <span>{name}</span>
          </label>
        );

      case 'select':
        return (
          <select
            className="property-select"
            value={value || ''}
            onChange={(e) => onPropertyChange(selectedNode.id, id, e.target.value)}
          >
            {options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case 'slider':
        return (
          <div className="property-slider">
            <input
              type="range"
              className="slider-input"
              value={value || min || 0}
              onChange={(e) => onPropertyChange(selectedNode.id, id, parseFloat(e.target.value))}
              min={min}
              max={max}
              step={step || 1}
            />
            <span className="slider-value">{value || min || 0}</span>
          </div>
        );

      case 'seed':
        return (
          <div className="property-seed">
            <input
              type="number"
              className="property-input"
              value={value || 0}
              onChange={(e) => onPropertyChange(selectedNode.id, id, parseInt(e.target.value))}
            />
            <button
              className="seed-random-btn"
              onClick={() => onPropertyChange(selectedNode.id, id, Math.floor(Math.random() * 1000000))}
            >
              🎲
            </button>
          </div>
        );

      default:
        return <span className="property-value">{String(value)}</span>;
    }
  };

  return (
    <div className="properties-panel">
      <div className="panel-header">
        <h3>Properties</h3>
        <span className="node-type-badge">{selectedNode.type}</span>
      </div>

      <div className="panel-content">
        {/* Node Properties */}
        <div className="property-section">
          <button
            className="section-header"
            onClick={() => toggleSection('properties')}
          >
            <span className="section-icon">
              {expandedSections.has('properties') ? '▼' : '▶'}
            </span>
            <span>Properties</span>
          </button>

          {expandedSections.has('properties') && (
            <div className="section-content">
              {selectedNode.data.properties?.length > 0 ? (
                selectedNode.data.properties.map((property) => (
                  <div key={property.id} className="property-item">
                    {property.type !== 'boolean' && (
                      <label className="property-label">{property.name}</label>
                    )}
                    {renderWidget(property)}
                    {property.description && (
                      <span className="property-description">{property.description}</span>
                    )}
                  </div>
                ))
              ) : (
                <p className="section-empty">No properties available</p>
              )}
            </div>
          )}
        </div>

        {/* Input Slots */}
        {selectedNode.data.inputs?.length > 0 && (
          <div className="property-section">
            <button
              className="section-header"
              onClick={() => toggleSection('inputs')}
            >
              <span className="section-icon">
                {expandedSections.has('inputs') ? '▼' : '▶'}
              </span>
              <span>Inputs</span>
            </button>

            {expandedSections.has('inputs') && (
              <div className="section-content">
                {selectedNode.data.inputs.map((input, index) => (
                  <div key={input.id} className="slot-item">
                    <div className="slot-info">
                      <span className="slot-name">{input.name}</span>
                      <span className="slot-type">{input.type}</span>
                    </div>
                    <div className="slot-actions">
                      <button
                        className="slot-action-btn"
                        onClick={() => onSlotAction(selectedNode.id, input.id, 'disconnect')}
                        title="Disconnect"
                      >
                        🔌
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Output Slots */}
        {selectedNode.data.outputs?.length > 0 && (
          <div className="property-section">
            <button
              className="section-header"
              onClick={() => toggleSection('outputs')}
            >
              <span className="section-icon">
                {expandedSections.has('outputs') ? '▼' : '▶'}
              </span>
              <span>Outputs</span>
            </button>

            {expandedSections.has('outputs') && (
              <div className="section-content">
                {selectedNode.data.outputs.map((output, index) => (
                  <div key={output.id} className="slot-item">
                    <div className="slot-info">
                      <span className="slot-name">{output.name}</span>
                      <span className="slot-type">{output.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Appearance Options */}
        <div className="property-section">
          <button
            className="section-header"
            onClick={() => toggleSection('appearance')}
          >
            <span className="section-icon">
              {expandedSections.has('appearance') ? '▼' : '▶'}
            </span>
            <span>Appearance</span>
          </button>

          {expandedSections.has('appearance') && (
            <div className="section-content">
              <div className="property-item">
                <label className="property-label">Color</label>
                <input
                  type="color"
                  className="property-color"
                  value={selectedNode.data.color || '#4a4a4a'}
                  onChange={(e) => onPropertyChange(selectedNode.id, 'color', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PropertiesPanel;

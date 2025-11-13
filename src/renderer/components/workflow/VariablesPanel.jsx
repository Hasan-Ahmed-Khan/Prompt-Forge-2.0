import React, { useState, useEffect } from 'react';

/**
 * Variables Panel Component
 * Manages workflow variables and global parameters
 */
function VariablesPanel({ variablesManager, onClose }) {
  const [variables, setVariables] = useState([]);
  const [newVarName, setNewVarName] = useState('');
  const [newVarValue, setNewVarValue] = useState('');
  const [newVarType, setNewVarType] = useState('string');

  useEffect(() => {
    if (variablesManager) {
      setVariables(variablesManager.getAllVariables());

      // Subscribe to changes
      const unsubscribe = variablesManager.subscribe((vars) => {
        setVariables(vars);
      });

      return unsubscribe;
    }
  }, [variablesManager]);

  const handleAddVariable = () => {
    if (!newVarName || !variablesManager) return;

    let value = newVarValue;
    if (newVarType === 'number') {
      value = Number(newVarValue);
    } else if (newVarType === 'boolean') {
      value = newVarValue === 'true';
    }

    variablesManager.setVariable(newVarName, value, newVarType);
    setNewVarName('');
    setNewVarValue('');
  };

  const handleDeleteVariable = (name) => {
    if (variablesManager) {
      variablesManager.deleteVariable(name);
    }
  };

  const handleExport = () => {
    if (!variablesManager) return;

    const data = variablesManager.exportVariables();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-variables-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (file && variablesManager) {
        const text = await file.text();
        const data = JSON.parse(text);
        variablesManager.importVariables(data);
      }
    };
    input.click();
  };

  return (
    <div className="variables-panel">
      <div className="panel-header">
        <h3>Workflow Variables</h3>
        <div className="panel-actions">
          <button className="panel-button" onClick={handleExport} title="Export variables">
            📤 Export
          </button>
          <button className="panel-button" onClick={handleImport} title="Import variables">
            📥 Import
          </button>
          <button className="panel-close" onClick={onClose}>×</button>
        </div>
      </div>

      <div className="panel-body">
        {/* Add Variable Section */}
        <div className="add-variable-section">
          <h4>Add Variable</h4>
          <div className="form-row">
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="variable_name"
                value={newVarName}
                onChange={(e) => setNewVarName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select
                className="form-select"
                value={newVarType}
                onChange={(e) => setNewVarType(e.target.value)}
              >
                <option value="string">String</option>
                <option value="number">Number</option>
                <option value="boolean">Boolean</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Value</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter value..."
              value={newVarValue}
              onChange={(e) => setNewVarValue(e.target.value)}
            />
          </div>
          <button
            className="add-button"
            onClick={handleAddVariable}
            disabled={!newVarName}
          >
            Add Variable
          </button>
        </div>

        {/* Variables List */}
        <div className="variables-list">
          <h4>Variables ({variables.length})</h4>
          {variables.length === 0 ? (
            <div className="empty-state">
              <p>No variables defined</p>
              <p className="empty-state-hint">
                Variables can be referenced in nodes using {`{{variable_name}}`}
              </p>
            </div>
          ) : (
            <div className="variable-items">
              {variables.map((variable) => (
                <div key={variable.name} className="variable-item">
                  <div className="variable-info">
                    <div className="variable-name">{variable.name}</div>
                    <div className="variable-value">
                      <span className="variable-type">{variable.type}</span>
                      <span className="variable-value-text">
                        {String(variable.value)}
                      </span>
                    </div>
                  </div>
                  <button
                    className="variable-delete"
                    onClick={() => handleDeleteVariable(variable.name)}
                    title="Delete variable"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Usage Info */}
        <div className="usage-info">
          <h4>Usage</h4>
          <p>Reference variables in node properties using double curly braces:</p>
          <code>{`{{variable_name}}`}</code>
          <p className="usage-example">
            Example: If you have a variable <code>model_name</code> with value
            "sd_xl_base.safetensors", you can use <code>{`{{model_name}}`}</code> in
            any text field.
          </p>
        </div>
      </div>
    </div>
  );
}

export default VariablesPanel;

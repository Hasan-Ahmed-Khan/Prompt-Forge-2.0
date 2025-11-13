import React, { useState, useEffect } from 'react';
import WorkflowEditorEnhanced from '../WorkflowEditorEnhanced';
import '../../styles/WorkflowSection.css';
import '../../styles/workflow/workflow-theme.css';

/**
 * Workflow Section Component
 * ComfyUI-style workflow editor integrated into the app
 */
function WorkflowSection() {
  const [workflow, setWorkflow] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionProgress, setExecutionProgress] = useState(0);
  const [executionResults, setExecutionResults] = useState(null);
  const [savedWorkflows, setSavedWorkflows] = useState([]);
  const [showWorkflowList, setShowWorkflowList] = useState(false);

  useEffect(() => {
    loadSavedWorkflows();
    
    // Listen for execution progress (only if electron API is available)
    if (window.electron?.on) {
      window.electron.on('workflow-progress', handleProgress);
      window.electron.on('workflow-complete', handleComplete);
      window.electron.on('workflow-error', handleError);

      return () => {
        if (window.electron?.removeListener) {
          window.electron.removeListener('workflow-progress', handleProgress);
          window.electron.removeListener('workflow-complete', handleComplete);
          window.electron.removeListener('workflow-error', handleError);
        }
      };
    }
  }, []);

  const loadSavedWorkflows = async () => {
    try {
      if (window.electron?.invoke) {
        const workflows = await window.electron.invoke('get-saved-workflows');
        setSavedWorkflows(workflows || []);
      }
    } catch (error) {
      console.error('Failed to load workflows:', error);
      setSavedWorkflows([]);
    }
  };

  const handleProgress = (data) => {
    setExecutionProgress(data.progress);
  };

  const handleComplete = (data) => {
    setIsExecuting(false);
    setExecutionProgress(100);
    setExecutionResults(data.results);
  };

  const handleError = (data) => {
    setIsExecuting(false);
    setExecutionProgress(0);
    console.error('Workflow execution error:', data.error);
  };

  const handleExecute = async (workflowData) => {
    try {
      if (!window.electron?.invoke) {
        alert('Workflow execution requires the desktop app. This feature is not available in the browser.');
        return;
      }

      setIsExecuting(true);
      setExecutionProgress(0);
      setExecutionResults(null);

      await window.electron.invoke('execute-workflow', workflowData);
    } catch (error) {
      console.error('Failed to execute workflow:', error);
      alert('Failed to execute workflow: ' + error.message);
      setIsExecuting(false);
    }
  };

  const handleSaveWorkflow = async () => {
    if (!workflow) return;

    if (!window.electron?.invoke) {
      alert('Workflow saving requires the desktop app.');
      return;
    }

    const name = prompt('Enter workflow name:');
    if (!name) return;

    try {
      await window.electron.invoke('save-workflow', {
        name,
        workflow,
      });
      await loadSavedWorkflows();
      alert('Workflow saved successfully!');
    } catch (error) {
      console.error('Failed to save workflow:', error);
      alert('Failed to save workflow: ' + error.message);
    }
  };

  const handleLoadWorkflow = async (workflowId) => {
    try {
      if (!window.electron?.invoke) {
        alert('Workflow loading requires the desktop app.');
        return;
      }

      const loadedWorkflow = await window.electron.invoke('load-workflow', workflowId);
      setWorkflow(loadedWorkflow);
      setShowWorkflowList(false);
    } catch (error) {
      console.error('Failed to load workflow:', error);
      alert('Failed to load workflow: ' + error.message);
    }
  };

  const handleNewWorkflow = () => {
    setWorkflow({
      nodes: [],
      connections: [],
    });
    setExecutionResults(null);
  };

  const handleExportWorkflow = async () => {
    if (!workflow) return;

    if (!window.electron?.invoke) {
      // Fallback: download as JSON
      const dataStr = JSON.stringify(workflow, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'workflow.json';
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    try {
      await window.electron.invoke('export-workflow', workflow);
    } catch (error) {
      console.error('Failed to export workflow:', error);
      alert('Failed to export workflow: ' + error.message);
    }
  };

  const handleImportWorkflow = async () => {
    if (!window.electron?.invoke) {
      // Fallback: file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            try {
              const imported = JSON.parse(event.target.result);
              setWorkflow(imported);
            } catch (error) {
              alert('Failed to parse workflow file: ' + error.message);
            }
          };
          reader.readAsText(file);
        }
      };
      input.click();
      return;
    }

    try {
      const imported = await window.electron.invoke('import-workflow');
      if (imported) {
        setWorkflow(imported);
      }
    } catch (error) {
      console.error('Failed to import workflow:', error);
      alert('Failed to import workflow: ' + error.message);
    }
  };

  return (
    <div className="workflow-section">
      {/* Section Header */}
      <div className="workflow-header">
        <div className="workflow-title">
          <h2>🔗 Visual Workflow Editor</h2>
          <p>Create complex AI workflows with drag-and-drop nodes</p>
        </div>

        <div className="workflow-actions">
          <button className="workflow-btn" onClick={handleNewWorkflow}>
            <span>📄</span> New
          </button>
          
          <button
            className="workflow-btn"
            onClick={() => setShowWorkflowList(!showWorkflowList)}
          >
            <span>📂</span> Open
          </button>

          <button
            className="workflow-btn"
            onClick={handleSaveWorkflow}
            disabled={!workflow}
          >
            <span>💾</span> Save
          </button>

          <div className="workflow-divider" />

          <button className="workflow-btn" onClick={handleImportWorkflow}>
            <span>📥</span> Import
          </button>

          <button
            className="workflow-btn"
            onClick={handleExportWorkflow}
            disabled={!workflow}
          >
            <span>📤</span> Export
          </button>
        </div>
      </div>

      {/* Workflow List Dropdown */}
      {showWorkflowList && (
        <div className="workflow-list-dropdown">
          <div className="workflow-list-header">
            <h3>Saved Workflows</h3>
            <button onClick={() => setShowWorkflowList(false)}>✕</button>
          </div>
          <div className="workflow-list-content">
            {savedWorkflows.length === 0 ? (
              <div className="workflow-list-empty">
                No saved workflows yet
              </div>
            ) : (
              savedWorkflows.map(wf => (
                <div
                  key={wf.id}
                  className="workflow-list-item"
                  onClick={() => handleLoadWorkflow(wf.id)}
                >
                  <div className="workflow-list-item-name">{wf.name}</div>
                  <div className="workflow-list-item-date">
                    {new Date(wf.created).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Execution Progress */}
      {isExecuting && (
        <div className="execution-progress-bar">
          <div className="execution-progress-fill" style={{ width: `${executionProgress}%` }} />
          <div className="execution-progress-text">
            Executing workflow... {Math.round(executionProgress)}%
          </div>
        </div>
      )}

      {/* Enhanced Workflow Editor */}
      <div className="workflow-editor-container">
        <WorkflowEditorEnhanced />
      </div>

      {/* Execution Results */}
      {executionResults && (
        <div className="execution-results">
          <div className="results-header">
            <h3>Execution Results</h3>
            <button onClick={() => setExecutionResults(null)}>✕</button>
          </div>
          <div className="results-content">
            <pre>{JSON.stringify(executionResults, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkflowSection;

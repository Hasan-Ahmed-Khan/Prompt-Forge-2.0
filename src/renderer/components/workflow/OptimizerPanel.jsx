import React, { useState, useEffect } from 'react';
import { WorkflowOptimizer } from '../../utils/workflowFeatures';

/**
 * Optimizer Panel Component
 * Analyzes workflow and provides optimization suggestions
 */
function OptimizerPanel({ nodes, edges, onOptimize, onAutoLayout, onClose }) {
  const [optimizer] = useState(() => new WorkflowOptimizer());
  const [analysis, setAnalysis] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);

  useEffect(() => {
    if (nodes && edges) {
      const result = optimizer.analyzeWorkflow(nodes, edges);
      setAnalysis(result);
    }
  }, [nodes, edges, optimizer]);

  const handleOptimize = () => {
    if (optimizer && nodes && edges) {
      const optimized = optimizer.optimizeWorkflow(nodes, edges);
      onOptimize(optimized.nodes, optimized.edges);
    }
  };

  const handleAutoLayout = () => {
    if (optimizer && nodes && edges) {
      const layouted = optimizer.autoLayout(nodes, edges);
      onAutoLayout(layouted);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'error':
        return '#f44336';
      case 'warning':
        return '#ff9800';
      case 'info':
        return '#2196f3';
      default:
        return '#9e9e9e';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      default:
        return '•';
    }
  };

  return (
    <div className="optimizer-panel">
      <div className="panel-header">
        <h3>Workflow Optimizer</h3>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>

      <div className="panel-body">
        {/* Quick Actions */}
        <div className="optimizer-actions">
          <button className="optimizer-button" onClick={handleAutoLayout}>
            🎨 Auto Layout
          </button>
          <button className="optimizer-button" onClick={handleOptimize}>
            ⚡ Optimize Workflow
          </button>
        </div>

        {/* Analysis Results */}
        {analysis && (
          <>
            {/* Summary */}
            <div className="analysis-summary">
              <div className="summary-item">
                <span className="summary-label">Issues:</span>
                <span className="summary-value">{analysis.issues.length}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Suggestions:</span>
                <span className="summary-value">{analysis.suggestions.length}</span>
              </div>
            </div>

            {/* Issues */}
            {analysis.issues.length > 0 && (
              <div className="analysis-section">
                <h4>Issues</h4>
                <div className="issue-list">
                  {analysis.issues.map((issue, index) => (
                    <div
                      key={index}
                      className="issue-item"
                      onClick={() => setSelectedIssue(issue)}
                      style={{ borderLeftColor: getSeverityColor(issue.severity) }}
                    >
                      <div className="issue-icon">
                        {getSeverityIcon(issue.severity)}
                      </div>
                      <div className="issue-content">
                        <div className="issue-type">{issue.type.replace(/_/g, ' ')}</div>
                        <div className="issue-message">{issue.message}</div>
                        {issue.nodeId && (
                          <div className="issue-node">Node: {issue.nodeId}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suggestions */}
            {analysis.suggestions.length > 0 && (
              <div className="analysis-section">
                <h4>Optimization Suggestions</h4>
                <div className="suggestion-list">
                  {analysis.suggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      className="suggestion-item"
                      style={{ borderLeftColor: getSeverityColor(suggestion.severity) }}
                    >
                      <div className="suggestion-icon">
                        {getSeverityIcon(suggestion.severity)}
                      </div>
                      <div className="suggestion-content">
                        <div className="suggestion-type">
                          {suggestion.type.replace(/_/g, ' ')}
                        </div>
                        <div className="suggestion-message">{suggestion.message}</div>
                        {suggestion.nodeIds && (
                          <div className="suggestion-nodes">
                            Affected nodes: {suggestion.nodeIds.length}
                          </div>
                        )}
                        {suggestion.groups && (
                          <div className="suggestion-groups">
                            Parallel groups: {suggestion.groups.length}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No Issues */}
            {analysis.issues.length === 0 && analysis.suggestions.length === 0 && (
              <div className="empty-state">
                <p>✓ Workflow looks good!</p>
                <p className="empty-state-hint">No issues or optimization suggestions found</p>
              </div>
            )}
          </>
        )}

        {/* Optimization Tips */}
        <div className="optimization-tips">
          <h4>Optimization Tips</h4>
          <ul>
            <li>Remove disconnected nodes to reduce clutter</li>
            <li>Reuse node outputs instead of duplicating nodes</li>
            <li>Break long chains into subroutines for better organization</li>
            <li>Use parallel execution for independent operations</li>
            <li>Use auto-layout to organize nodes visually</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default OptimizerPanel;

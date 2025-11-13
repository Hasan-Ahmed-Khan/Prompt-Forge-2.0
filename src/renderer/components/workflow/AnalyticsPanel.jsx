import React, { useState, useEffect } from 'react';

/**
 * Analytics Panel Component
 * Displays workflow execution analytics and performance metrics
 */
function AnalyticsPanel({ workflowId, analytics, onClose }) {
  const [metrics, setMetrics] = useState(null);
  const [executions, setExecutions] = useState([]);
  const [trends, setTrends] = useState(null);
  const [timeWindow, setTimeWindow] = useState(3600000); // 1 hour

  useEffect(() => {
    if (analytics && workflowId) {
      setMetrics(analytics.getWorkflowMetrics(workflowId));
      setExecutions(analytics.getWorkflowExecutions(workflowId, 20));
      setTrends(analytics.getPerformanceTrends(workflowId, timeWindow));
    }
  }, [analytics, workflowId, timeWindow]);

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    return `${(ms / 60000).toFixed(2)}m`;
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const handleExport = () => {
    if (!analytics) return;

    const data = analytics.exportAnalytics();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-analytics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (analytics && confirm('Clear all analytics data?')) {
      analytics.clearAnalytics();
      setMetrics(null);
      setExecutions([]);
      setTrends(null);
    }
  };

  return (
    <div className="analytics-panel">
      <div className="panel-header">
        <h3>Workflow Analytics</h3>
        <div className="panel-actions">
          <button className="panel-button" onClick={handleExport} title="Export analytics">
            📊 Export
          </button>
          <button className="panel-button" onClick={handleClear} title="Clear analytics">
            🗑️ Clear
          </button>
          <button className="panel-close" onClick={onClose}>×</button>
        </div>
      </div>

      <div className="panel-body">
        {/* Overall Metrics */}
        {metrics && (
          <div className="analytics-section">
            <h4>Overall Metrics</h4>
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-label">Total Executions</div>
                <div className="metric-value">{metrics.totalExecutions}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Success Rate</div>
                <div className="metric-value">
                  {((metrics.successfulExecutions / metrics.totalExecutions) * 100).toFixed(1)}%
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Avg Duration</div>
                <div className="metric-value">{formatDuration(metrics.avgDuration)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Min Duration</div>
                <div className="metric-value">{formatDuration(metrics.minDuration)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Max Duration</div>
                <div className="metric-value">{formatDuration(metrics.maxDuration)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Failed</div>
                <div className="metric-value metric-error">{metrics.failedExecutions}</div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Trends */}
        {trends && (
          <div className="analytics-section">
            <h4>Recent Trends</h4>
            <div className="form-group">
              <label>Time Window</label>
              <select
                className="form-select"
                value={timeWindow}
                onChange={(e) => setTimeWindow(Number(e.target.value))}
              >
                <option value={300000}>Last 5 minutes</option>
                <option value={900000}>Last 15 minutes</option>
                <option value={3600000}>Last hour</option>
                <option value={86400000}>Last 24 hours</option>
              </select>
            </div>
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-label">Executions</div>
                <div className="metric-value">{trends.executionCount}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Avg Duration</div>
                <div className="metric-value">{formatDuration(trends.avgDuration)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Success Rate</div>
                <div className="metric-value">
                  {(trends.successRate * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Execution History */}
        <div className="analytics-section">
          <h4>Execution History</h4>
          {executions.length === 0 ? (
            <div className="empty-state">
              <p>No execution history</p>
              <p className="empty-state-hint">Execute the workflow to see analytics</p>
            </div>
          ) : (
            <div className="execution-list">
              {executions.map((execution) => (
                <div
                  key={execution.id}
                  className={`execution-item ${execution.success ? 'success' : 'failed'}`}
                >
                  <div className="execution-status">
                    {execution.success ? '✓' : '✗'}
                  </div>
                  <div className="execution-info">
                    <div className="execution-time">
                      {formatTimestamp(execution.timestamp)}
                    </div>
                    <div className="execution-duration">
                      Duration: {formatDuration(execution.duration)}
                    </div>
                    {execution.error && (
                      <div className="execution-error">{execution.error}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsPanel;

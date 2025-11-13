import React, { useState, useEffect } from 'react';
import { NodePerformanceMonitor } from '../../utils/nodeOperations';

/**
 * Performance Panel Component
 * Displays node execution performance metrics
 */
function PerformancePanel({ nodes, performanceMonitor, onClose }) {
  const [metrics, setMetrics] = useState([]);
  const [sortBy, setSortBy] = useState('duration');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    if (performanceMonitor) {
      const allMetrics = performanceMonitor.getAllMetrics();
      setMetrics(allMetrics);
    }
  }, [performanceMonitor]);

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatMemory = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)}MB`;
  };

  const getNodeLabel = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    return node?.data.label || nodeId;
  };

  const sortedMetrics = [...metrics].sort((a, b) => {
    let aVal = a[sortBy];
    let bVal = b[sortBy];

    if (sortBy === 'nodeId') {
      aVal = getNodeLabel(a.nodeId);
      bVal = getNodeLabel(b.nodeId);
    }

    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleExport = () => {
    if (!performanceMonitor) return;

    const exportData = performanceMonitor.exportMetrics();
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-metrics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (performanceMonitor && confirm('Clear all performance metrics?')) {
      performanceMonitor.clearMetrics();
      setMetrics([]);
    }
  };

  const totalDuration = metrics.reduce((sum, m) => sum + (m.duration || 0), 0);
  const avgDuration = metrics.length > 0 ? totalDuration / metrics.length : 0;

  return (
    <div className="performance-panel">
      <div className="panel-header">
        <h3>Performance Metrics</h3>
        <div className="panel-actions">
          <button className="panel-button" onClick={handleExport} title="Export metrics">
            📊 Export
          </button>
          <button className="panel-button" onClick={handleClear} title="Clear metrics">
            🗑️ Clear
          </button>
          <button className="panel-close" onClick={onClose}>×</button>
        </div>
      </div>

      <div className="panel-body">
        {/* Summary Stats */}
        <div className="performance-summary">
          <div className="summary-card">
            <div className="summary-label">Total Nodes</div>
            <div className="summary-value">{metrics.length}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Duration</div>
            <div className="summary-value">{formatDuration(totalDuration)}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Avg Duration</div>
            <div className="summary-value">{formatDuration(avgDuration)}</div>
          </div>
        </div>

        {/* Metrics Table */}
        {metrics.length === 0 ? (
          <div className="empty-state">
            <p>No performance data yet</p>
            <p className="empty-state-hint">Execute a workflow to see performance metrics</p>
          </div>
        ) : (
          <div className="metrics-table-container">
            <table className="metrics-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('nodeId')} className="sortable">
                    Node {sortBy === 'nodeId' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('duration')} className="sortable">
                    Duration {sortBy === 'duration' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('memoryDelta')} className="sortable">
                    Memory Δ {sortBy === 'memoryDelta' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedMetrics.map((metric) => (
                  <tr key={metric.nodeId}>
                    <td className="node-cell">
                      <div className="node-label">{getNodeLabel(metric.nodeId)}</div>
                      <div className="node-id">{metric.nodeId}</div>
                    </td>
                    <td className="duration-cell">
                      {metric.duration ? formatDuration(metric.duration) : 'N/A'}
                    </td>
                    <td className="memory-cell">
                      {metric.memoryDelta ? formatMemory(metric.memoryDelta) : 'N/A'}
                    </td>
                    <td className="status-cell">
                      {metric.endTime ? (
                        <span className="status-badge status-complete">✓ Complete</span>
                      ) : (
                        <span className="status-badge status-running">⏳ Running</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default PerformancePanel;

import React from 'react';

/**
 * Queue Management Panel
 * Display and manage workflow execution queue
 */
function QueueManagementPanel({ queue, onClose }) {
  const getStatusColor = (status) => {
    const colors = {
      queued: 'var(--wf-text-secondary)',
      running: 'var(--wf-accent)',
      completed: 'var(--wf-success)',
      failed: 'var(--wf-error)',
    };
    return colors[status] || 'var(--wf-text-secondary)';
  };

  const getStatusIcon = (status) => {
    const icons = {
      queued: '⏳',
      running: '▶️',
      completed: '✅',
      failed: '❌',
    };
    return icons[status] || '❓';
  };

  return (
    <div className="workflow-panel">
      <div className="workflow-panel-header">
        <div className="workflow-panel-title">Queue</div>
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
        {queue.length > 0 ? (
          queue.map((item, index) => (
            <div
              key={item.id}
              style={{
                padding: '12px',
                background: 'var(--wf-node-bg)',
                border: '1px solid var(--wf-node-border)',
                borderRadius: '6px',
                marginBottom: '8px',
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '16px' }}>{getStatusIcon(item.status)}</span>
                  <span style={{ fontWeight: 600, fontSize: '13px' }}>
                    Workflow #{queue.length - index}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: '3px',
                    background: getStatusColor(item.status),
                    color: '#fff',
                    textTransform: 'uppercase',
                  }}
                >
                  {item.status}
                </div>
              </div>

              {/* Details */}
              <div style={{ fontSize: '11px', color: 'var(--wf-text-secondary)' }}>
                <div>Nodes: {item.workflow?.nodes?.length || 0}</div>
                <div>Connections: {item.workflow?.connections?.length || 0}</div>
                {item.timestamp && (
                  <div>Time: {new Date(item.timestamp).toLocaleTimeString()}</div>
                )}
              </div>

              {/* Error Message */}
              {item.error && (
                <div
                  style={{
                    marginTop: '8px',
                    padding: '8px',
                    background: 'rgba(239, 83, 80, 0.1)',
                    border: '1px solid var(--wf-error)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    color: 'var(--wf-error)',
                  }}
                >
                  {item.error}
                </div>
              )}

              {/* Result */}
              {item.result && (
                <div
                  style={{
                    marginTop: '8px',
                    padding: '8px',
                    background: 'rgba(102, 187, 106, 0.1)',
                    border: '1px solid var(--wf-success)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    color: 'var(--wf-success)',
                  }}
                >
                  Execution completed successfully
                </div>
              )}
            </div>
          ))
        ) : (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--wf-text-disabled)' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📋</div>
            <div>No workflows in queue</div>
            <div style={{ fontSize: '11px', marginTop: '4px' }}>
              Execute a workflow to see it here
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default QueueManagementPanel;

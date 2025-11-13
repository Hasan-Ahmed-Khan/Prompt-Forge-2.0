import React from 'react';

/**
 * Workflow Queue Component
 * Manages workflow execution queue with Save/Load/Clear/Refresh
 */
function WorkflowQueue({ queue, onSave, onLoad, onRefresh, onClear, onLoadDefault, onQueuePrompt }) {
  return (
    <div className="workflow-queue">
      <div className="queue-header">
        <h4>Queue</h4>
        <span className="queue-count">{queue.length} items</span>
      </div>

      <div className="queue-actions">
        <button className="queue-btn" onClick={onQueuePrompt} title="Queue Prompt">
          ▶ Queue
        </button>
        <button className="queue-btn" onClick={onSave} title="Save Workflow">
          💾 Save
        </button>
        <button className="queue-btn" onClick={onLoad} title="Load Workflow">
          📂 Load
        </button>
        <button className="queue-btn" onClick={onRefresh} title="Refresh">
          🔄 Refresh
        </button>
        <button className="queue-btn" onClick={onClear} title="Clear Queue">
          🗑️ Clear
        </button>
        <button className="queue-btn" onClick={onLoadDefault} title="Load Default">
          ⭐ Default
        </button>
      </div>

      <div className="queue-list">
        {queue.length === 0 ? (
          <div className="queue-empty">
            <p>No items in queue</p>
          </div>
        ) : (
          queue.map((item) => (
            <div key={item.id} className={`queue-item status-${item.status}`}>
              <div className="queue-item-header">
                <span className="queue-item-id">#{item.id.slice(0, 8)}</span>
                <span className={`queue-item-status status-${item.status}`}>
                  {item.status}
                </span>
              </div>
              {item.progress !== undefined && (
                <div className="queue-item-progress">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  <span className="progress-text">{item.progress}%</span>
                </div>
              )}
              {item.estimatedTime && (
                <div className="queue-item-time">
                  Est. {Math.ceil(item.estimatedTime / 1000)}s
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default WorkflowQueue;

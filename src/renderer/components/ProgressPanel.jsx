import React, { useState, useEffect } from 'react';
import api from '../services/api';

/**
 * Progress Panel Component
 * Real-time progress updates and preview system
 * Requirements: 8.3, 3.3, 3.4
 */
function ProgressPanel({ visible, onClose }) {
  const [queue, setQueue] = useState([]);
  const [currentTask, setCurrentTask] = useState(null);
  const [progressData, setProgressData] = useState({});

  useEffect(() => {
    // Connect to WebSocket for real-time updates (if available)
    try {
      api.connectWebSocket();
    } catch (error) {
      console.warn('WebSocket connection not available:', error);
    }

    // Listen for progress events
    const handleProgress = (data) => {
      if (data.type === 'progress') {
        setProgressData(prev => ({
          ...prev,
          [data.taskId]: data
        }));
      } else if (data.type === 'task_started') {
        setCurrentTask(data.task);
      } else if (data.type === 'task_completed') {
        setCurrentTask(null);
        setQueue(prev => prev.filter(t => t.id !== data.taskId));
      } else if (data.type === 'task_failed') {
        setQueue(prev => prev.map(t => 
          t.id === data.taskId ? { ...t, status: 'failed', error: data.error } : t
        ));
      } else if (data.type === 'queue_updated') {
        setQueue(data.queue);
      }
    };

    api.on('progress', handleProgress);
    api.on('task_started', handleProgress);
    api.on('task_completed', handleProgress);
    api.on('task_failed', handleProgress);
    api.on('queue_updated', handleProgress);

    return () => {
      api.off('progress', handleProgress);
      api.off('task_started', handleProgress);
      api.off('task_completed', handleProgress);
      api.off('task_failed', handleProgress);
      api.off('queue_updated', handleProgress);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="progress-panel">
      <div className="progress-panel-header">
        <h3>Generation Queue</h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="progress-panel-content">
        {/* Current Task */}
        {currentTask && (
          <div className="current-task">
            <h4>Currently Generating</h4>
            <div className="task-card active">
              <div className="task-header">
                <span className="task-title">{currentTask.prompt}</span>
                <span className="task-status">In Progress</span>
              </div>
              
              {progressData[currentTask.id] && (
                <>
                  <div className="task-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${progressData[currentTask.id].progress || 0}%` }}
                      />
                    </div>
                    <span className="progress-text">
                      {progressData[currentTask.id].progress || 0}%
                    </span>
                  </div>

                  {progressData[currentTask.id].currentNode && (
                    <div className="task-details">
                      <span className="detail-label">Current Step:</span>
                      <span className="detail-value">{progressData[currentTask.id].currentNode}</span>
                    </div>
                  )}

                  {progressData[currentTask.id].preview && (
                    <div className="task-preview">
                      <img 
                        src={progressData[currentTask.id].preview} 
                        alt="Preview"
                        className="preview-image"
                      />
                    </div>
                  )}

                  {progressData[currentTask.id].eta && (
                    <div className="task-details">
                      <span className="detail-label">ETA:</span>
                      <span className="detail-value">{progressData[currentTask.id].eta}s</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Queue */}
        {queue.length > 0 && (
          <div className="task-queue">
            <h4>Queue ({queue.length})</h4>
            <div className="queue-list">
              {queue.map((task, index) => (
                <div key={task.id} className={`task-card ${task.status}`}>
                  <div className="task-header">
                    <span className="task-number">#{index + 1}</span>
                    <span className="task-title">{task.prompt}</span>
                    <span className={`task-status status-${task.status}`}>
                      {task.status === 'queued' && 'Queued'}
                      {task.status === 'failed' && 'Failed'}
                    </span>
                  </div>

                  {task.options && (
                    <div className="task-metadata">
                      <span className="metadata-item">{task.options.style}</span>
                      <span className="metadata-item">{task.options.width}x{task.options.height}</span>
                      <span className="metadata-item">{task.options.steps} steps</span>
                    </div>
                  )}

                  {task.status === 'failed' && task.error && (
                    <div className="task-error">
                      <span className="error-icon">⚠</span>
                      <span className="error-message">{task.error}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!currentTask && queue.length === 0 && (
          <div className="empty-queue">
            <svg className="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p>No active generations</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProgressPanel;

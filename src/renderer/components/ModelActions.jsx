import React, { useState } from 'react';

/**
 * Model Actions Component
 * Provides actions for model management including benchmarking, export, and backup
 */
function ModelActions({ model, onUpdate, onClose }) {
  const [activeAction, setActiveAction] = useState(null);
  const [benchmarkResults, setBenchmarkResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleBenchmark = async () => {
    setLoading(true);
    setError(null);
    setActiveAction('benchmark');

    try {
      const results = await window.electron.invoke('model:benchmark', model.id);
      setBenchmarkResults(results);
    } catch (err) {
      console.error('Benchmark failed:', err);
      setError('Benchmark failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckUpdates = async () => {
    setLoading(true);
    setError(null);
    setActiveAction('update');

    try {
      // Placeholder for update checking logic
      alert('Update checking is not yet implemented');
    } catch (err) {
      console.error('Update check failed:', err);
      setError('Failed to check for updates.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    setError(null);
    setActiveAction('export');

    try {
      // Create export data
      const exportData = {
        model: {
          id: model.id,
          name: model.name,
          type: model.type,
          format: model.format,
          metadata: model.metadata,
          performance: model.performance
        },
        exportDate: new Date().toISOString(),
        version: '1.0.0'
      };

      // Convert to JSON and download
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${model.name.replace(/[^a-z0-9]/gi, '_')}_metadata.json`;
      a.click();
      URL.revokeObjectURL(url);

      alert('Model metadata exported successfully');
    } catch (err) {
      console.error('Export failed:', err);
      setError('Failed to export model metadata.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackup = async () => {
    setLoading(true);
    setError(null);
    setActiveAction('backup');

    try {
      // Placeholder for backup logic
      alert('Model backup is not yet implemented');
    } catch (err) {
      console.error('Backup failed:', err);
      setError('Failed to backup model.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${model.name}? This action cannot be undone.`)) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await window.electron.invoke('model:delete', model.id);
      alert('Model deleted successfully');
      if (onUpdate) onUpdate();
      if (onClose) onClose();
    } catch (err) {
      console.error('Delete failed:', err);
      setError('Failed to delete model.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="model-actions">
      <div className="actions-header">
        <h3>Model Actions: {model.name}</h3>
        {onClose && (
          <button onClick={onClose} className="close-button">×</button>
        )}
      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="actions-grid">
        {/* Benchmark Action */}
        <div className="action-card">
          <div className="action-icon">📊</div>
          <h4>Benchmark</h4>
          <p>Test model performance and measure inference speed</p>
          <button
            onClick={handleBenchmark}
            disabled={loading}
            className="action-button primary"
          >
            {loading && activeAction === 'benchmark' ? 'Running...' : 'Run Benchmark'}
          </button>
        </div>

        {/* Update Check Action */}
        <div className="action-card">
          <div className="action-icon">🔄</div>
          <h4>Check Updates</h4>
          <p>Check if a newer version of this model is available</p>
          <button
            onClick={handleCheckUpdates}
            disabled={loading}
            className="action-button primary"
          >
            {loading && activeAction === 'update' ? 'Checking...' : 'Check Updates'}
          </button>
        </div>

        {/* Export Action */}
        <div className="action-card">
          <div className="action-icon">📤</div>
          <h4>Export Metadata</h4>
          <p>Export model metadata and configuration</p>
          <button
            onClick={handleExport}
            disabled={loading}
            className="action-button primary"
          >
            {loading && activeAction === 'export' ? 'Exporting...' : 'Export'}
          </button>
        </div>

        {/* Backup Action */}
        <div className="action-card">
          <div className="action-icon">💾</div>
          <h4>Backup</h4>
          <p>Create a backup of this model</p>
          <button
            onClick={handleBackup}
            disabled={loading}
            className="action-button primary"
          >
            {loading && activeAction === 'backup' ? 'Backing up...' : 'Backup'}
          </button>
        </div>

        {/* Delete Action */}
        <div className="action-card danger">
          <div className="action-icon">🗑️</div>
          <h4>Delete Model</h4>
          <p>Permanently remove this model from registry</p>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="action-button danger"
          >
            {loading && activeAction === 'delete' ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      {/* Benchmark Results */}
      {benchmarkResults && (
        <div className="benchmark-results">
          <h4>Benchmark Results</h4>
          <div className="results-grid">
            <div className="result-card">
              <div className="result-label">Average Duration</div>
              <div className="result-value">{formatDuration(benchmarkResults.avgDuration)}</div>
            </div>
            <div className="result-card">
              <div className="result-label">Min Duration</div>
              <div className="result-value">{formatDuration(benchmarkResults.minDuration)}</div>
            </div>
            <div className="result-card">
              <div className="result-label">Max Duration</div>
              <div className="result-value">{formatDuration(benchmarkResults.maxDuration)}</div>
            </div>
            <div className="result-card">
              <div className="result-label">Average Memory</div>
              <div className="result-value">{formatMemory(benchmarkResults.avgMemory)}</div>
            </div>
          </div>

          <div className="benchmark-chart">
            <h5>Iteration Times</h5>
            <div className="chart-container">
              {benchmarkResults.durations.map((duration, index) => (
                <div key={index} className="chart-bar-wrapper">
                  <div
                    className="chart-bar"
                    style={{
                      height: `${(duration / benchmarkResults.maxDuration) * 100}%`
                    }}
                  />
                  <div className="chart-label">#{index + 1}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="benchmark-timestamp">
            Completed: {new Date(benchmarkResults.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Format duration in milliseconds to human-readable string
 */
function formatDuration(ms) {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Format memory in bytes to human-readable string
 */
function formatMemory(bytes) {
  const mb = bytes / (1024 * 1024);
  const gb = mb / 1024;
  return gb >= 1 ? `${gb.toFixed(2)} GB` : `${mb.toFixed(2)} MB`;
}

/**
 * Model Metadata Editor Component
 */
export function ModelMetadataEditor({ model, onSave, onCancel }) {
  const [metadata, setMetadata] = useState({
    tags: model.metadata?.tags || [],
    description: model.metadata?.description || '',
    author: model.metadata?.author || '',
    baseModel: model.metadata?.baseModel || '',
    resolution: model.metadata?.resolution || ''
  });
  const [newTag, setNewTag] = useState('');

  const handleAddTag = () => {
    if (newTag.trim() && !metadata.tags.includes(newTag.trim())) {
      setMetadata({
        ...metadata,
        tags: [...metadata.tags, newTag.trim()]
      });
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag) => {
    setMetadata({
      ...metadata,
      tags: metadata.tags.filter(t => t !== tag)
    });
  };

  const handleSave = async () => {
    try {
      await window.electron.invoke('model:updateMetadata', {
        id: model.id,
        metadata
      });
      if (onSave) onSave();
    } catch (err) {
      console.error('Failed to save metadata:', err);
      alert('Failed to save metadata');
    }
  };

  return (
    <div className="metadata-editor">
      <h4>Edit Model Metadata</h4>

      <div className="form-group">
        <label>Tags:</label>
        <div className="tag-editor">
          {metadata.tags.map(tag => (
            <span key={tag} className="editable-tag">
              {tag}
              <button onClick={() => handleRemoveTag(tag)}>×</button>
            </span>
          ))}
          <input
            type="text"
            placeholder="Add tag..."
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
            className="tag-input"
          />
        </div>
      </div>

      <div className="form-group">
        <label>Description:</label>
        <textarea
          value={metadata.description}
          onChange={(e) => setMetadata({ ...metadata, description: e.target.value })}
          placeholder="Add description..."
          className="description-textarea"
          rows="4"
        />
      </div>

      <div className="form-group">
        <label>Author:</label>
        <input
          type="text"
          value={metadata.author}
          onChange={(e) => setMetadata({ ...metadata, author: e.target.value })}
          placeholder="Author name"
          className="text-input"
        />
      </div>

      <div className="form-group">
        <label>Base Model:</label>
        <input
          type="text"
          value={metadata.baseModel}
          onChange={(e) => setMetadata({ ...metadata, baseModel: e.target.value })}
          placeholder="e.g., SDXL, SD 1.5"
          className="text-input"
        />
      </div>

      <div className="form-group">
        <label>Resolution:</label>
        <input
          type="text"
          value={metadata.resolution}
          onChange={(e) => setMetadata({ ...metadata, resolution: e.target.value })}
          placeholder="e.g., 1024x1024"
          className="text-input"
        />
      </div>

      <div className="form-actions">
        <button onClick={handleSave} className="save-button">
          Save Changes
        </button>
        <button onClick={onCancel} className="cancel-button">
          Cancel
        </button>
      </div>
    </div>
  );
}

export default ModelActions;

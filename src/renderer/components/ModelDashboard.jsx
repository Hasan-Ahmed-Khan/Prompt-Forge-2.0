import React, { useState, useEffect } from 'react';

/**
 * Model Dashboard Component
 * Comprehensive model management dashboard with display, organization, and filtering
 */
function ModelDashboard() {
  const [models, setModels] = useState([]);
  const [filteredModels, setFilteredModels] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [selectedTags, setSelectedTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load models on mount
  useEffect(() => {
    loadModels();
  }, []);

  // Filter and sort models when criteria change
  useEffect(() => {
    filterAndSortModels();
  }, [models, searchQuery, selectedType, sortBy, sortOrder, selectedTags]);

  const loadModels = async () => {
    try {
      setLoading(true);
      
      // Check if Electron API is available
      if (!window.electron?.invoke) {
        console.warn('Electron API not available, using empty model list');
        setModels([]);
        setError(null);
        setLoading(false);
        return;
      }

      const result = await window.electron.invoke('model:getAll');
      setModels(result || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load models:', err);
      setError('Failed to load models');
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortModels = () => {
    let filtered = [...models];

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(model => model.type === selectedType);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(model =>
        model.name.toLowerCase().includes(query) ||
        model.metadata?.baseModel?.toLowerCase().includes(query) ||
        model.metadata?.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Filter by tags
    if (selectedTags.length > 0) {
      filtered = filtered.filter(model =>
        selectedTags.every(tag =>
          model.metadata?.tags?.includes(tag)
        )
      );
    }

    // Sort models
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'size':
          comparison = a.size - b.size;
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'modified':
          comparison = new Date(a.modified) - new Date(b.modified);
          break;
        case 'performance':
          comparison = (a.performance?.vramUsage || 0) - (b.performance?.vramUsage || 0);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredModels(filtered);
  };

  const getAllTags = () => {
    const tags = new Set();
    models.forEach(model => {
      model.metadata?.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags).sort();
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const getModelStats = () => {
    return {
      total: models.length,
      checkpoint: models.filter(m => m.type === 'checkpoint').length,
      lora: models.filter(m => m.type === 'lora').length,
      controlnet: models.filter(m => m.type === 'controlnet').length,
      vae: models.filter(m => m.type === 'vae').length,
    };
  };

  if (loading) {
    return (
      <div className="model-dashboard loading">
        <div className="loading-spinner"></div>
        <p>Loading models...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="model-dashboard error">
        <p className="error-message">{error}</p>
        <button onClick={loadModels} className="retry-button">Retry</button>
      </div>
    );
  }

  const stats = getModelStats();
  const allTags = getAllTags();

  return (
    <div className="model-dashboard">
      <div className="dashboard-header">
        <h2>Model Management Dashboard</h2>
        <button onClick={loadModels} className="refresh-button">
          <span className="icon">🔄</span> Refresh
        </button>
      </div>

      {/* Statistics Overview */}
      <div className="model-stats">
        <div className="stat-card">
          <div className="stat-label">Total Models</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Checkpoints</div>
          <div className="stat-value">{stats.checkpoint}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">LoRAs</div>
          <div className="stat-value">{stats.lora}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">ControlNet</div>
          <div className="stat-value">{stats.controlnet}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">VAE</div>
          <div className="stat-value">{stats.vae}</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="dashboard-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search models..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="type-filter"
          >
            <option value="all">All Types</option>
            <option value="checkpoint">Checkpoints</option>
            <option value="lora">LoRAs</option>
            <option value="controlnet">ControlNet</option>
            <option value="vae">VAE</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="type">Type</option>
            <option value="modified">Modified</option>
            <option value="performance">Performance</option>
          </select>

          <button
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="sort-order-button"
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Tag Filters */}
      {allTags.length > 0 && (
        <div className="tag-filters">
          <span className="tag-label">Filter by tags:</span>
          <div className="tag-list">
            {allTags.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`tag-button ${selectedTags.includes(tag) ? 'active' : ''}`}
              >
                {tag}
              </button>
            ))}
          </div>
          {selectedTags.length > 0 && (
            <button
              onClick={() => setSelectedTags([])}
              className="clear-tags-button"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Model Grid */}
      <div className="model-grid">
        {filteredModels.length === 0 ? (
          <div className="empty-state">
            <p>No models found matching your criteria</p>
          </div>
        ) : (
          filteredModels.map(model => (
            <ModelCard key={model.id} model={model} onUpdate={loadModels} />
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Model Card Component
 * Displays individual model information
 */
function ModelCard({ model, onUpdate }) {
  const [showDetails, setShowDetails] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [customTags, setCustomTags] = useState(model.metadata?.tags || []);
  const [customNotes, setCustomNotes] = useState(model.metadata?.description || '');

  const handleSaveMetadata = async () => {
    try {
      await window.electron.invoke('model:updateMetadata', {
        id: model.id,
        metadata: {
          ...model.metadata,
          tags: customTags,
          description: customNotes
        }
      });
      setIsEditing(false);
      onUpdate();
    } catch (err) {
      console.error('Failed to update metadata:', err);
    }
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete ${model.name}?`)) {
      try {
        await window.electron.invoke('model:delete', model.id);
        onUpdate();
      } catch (err) {
        console.error('Failed to delete model:', err);
      }
    }
  };

  const addTag = (tag) => {
    if (tag && !customTags.includes(tag)) {
      setCustomTags([...customTags, tag]);
    }
  };

  const removeTag = (tag) => {
    setCustomTags(customTags.filter(t => t !== tag));
  };

  return (
    <div className="model-card">
      <div className="model-card-header">
        <div className="model-type-badge">{model.type}</div>
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="details-toggle"
        >
          {showDetails ? '▼' : '▶'}
        </button>
      </div>

      <div className="model-card-body">
        <h3 className="model-name" title={model.name}>{model.name}</h3>
        
        <div className="model-info">
          <div className="info-row">
            <span className="info-label">Size:</span>
            <span className="info-value">{model.sizeFormatted}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Format:</span>
            <span className="info-value">{model.format}</span>
          </div>
          {model.metadata?.baseModel && (
            <div className="info-row">
              <span className="info-label">Base:</span>
              <span className="info-value">{model.metadata.baseModel}</span>
            </div>
          )}
          {model.performance?.vramUsage > 0 && (
            <div className="info-row">
              <span className="info-label">VRAM:</span>
              <span className="info-value">{model.performance.vramUsage}GB</span>
            </div>
          )}
        </div>

        {model.metadata?.tags && model.metadata.tags.length > 0 && (
          <div className="model-tags">
            {model.metadata.tags.map(tag => (
              <span key={tag} className="model-tag">{tag}</span>
            ))}
          </div>
        )}

        {showDetails && (
          <div className="model-details">
            <div className="detail-section">
              <h4>File Information</h4>
              <div className="detail-info">
                <div className="detail-row">
                  <span className="detail-label">Path:</span>
                  <span className="detail-value" title={model.path}>{model.path}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Modified:</span>
                  <span className="detail-value">
                    {new Date(model.modified).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {isEditing ? (
              <div className="detail-section editing">
                <h4>Edit Metadata</h4>
                <div className="edit-form">
                  <div className="form-group">
                    <label>Tags:</label>
                    <div className="tag-editor">
                      {customTags.map(tag => (
                        <span key={tag} className="editable-tag">
                          {tag}
                          <button onClick={() => removeTag(tag)}>×</button>
                        </span>
                      ))}
                      <input
                        type="text"
                        placeholder="Add tag..."
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            addTag(e.target.value.trim());
                            e.target.value = '';
                          }
                        }}
                        className="tag-input"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Notes:</label>
                    <textarea
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      placeholder="Add notes about this model..."
                      className="notes-textarea"
                      rows="3"
                    />
                  </div>
                  <div className="form-actions">
                    <button onClick={handleSaveMetadata} className="save-button">
                      Save
                    </button>
                    <button onClick={() => setIsEditing(false)} className="cancel-button">
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              model.metadata?.description && (
                <div className="detail-section">
                  <h4>Notes</h4>
                  <p className="model-description">{model.metadata.description}</p>
                </div>
              )
            )}
          </div>
        )}
      </div>

      <div className="model-card-actions">
        <button onClick={() => setIsEditing(!isEditing)} className="action-button edit">
          ✏️ Edit
        </button>
        <button onClick={handleDelete} className="action-button delete">
          🗑️ Delete
        </button>
      </div>
    </div>
  );
}

export default ModelDashboard;

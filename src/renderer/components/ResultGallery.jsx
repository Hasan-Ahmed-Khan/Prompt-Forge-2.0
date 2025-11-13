import React, { useState } from 'react';

/**
 * Result Gallery Component
 * Displays generated images/videos with comparison and management tools
 * Requirements: 8.4, 1.5
 */
function ResultGallery({ results, onVariation, onUpscale, onDelete, onCompare }) {
  const [selectedResults, setSelectedResults] = useState([]);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [compareMode, setCompareMode] = useState(false);
  const [hoveredResult, setHoveredResult] = useState(null);

  const handleSelectResult = (resultId) => {
    setSelectedResults(prev => {
      if (prev.includes(resultId)) {
        return prev.filter(id => id !== resultId);
      } else {
        return [...prev, resultId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedResults.length === results.length) {
      setSelectedResults([]);
    } else {
      setSelectedResults(results.map(r => r.id));
    }
  };

  const handleDeleteSelected = () => {
    if (window.confirm(`Delete ${selectedResults.length} result(s)?`)) {
      selectedResults.forEach(id => onDelete(id));
      setSelectedResults([]);
    }
  };

  const handleCompareSelected = () => {
    if (selectedResults.length >= 2) {
      setCompareMode(true);
      onCompare(selectedResults);
    }
  };

  const handleVariation = (result) => {
    onVariation(result);
  };

  const handleUpscale = (result) => {
    onUpscale(result);
  };

  if (results.length === 0) {
    return (
      <div className="result-gallery-empty">
        <div className="empty-state">
          <svg className="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <h3>No results yet</h3>
          <p>Enter a prompt above to start generating</p>
        </div>
      </div>
    );
  }

  return (
    <div className="result-gallery">
      {/* Gallery Toolbar */}
      <div className="gallery-toolbar">
        <div className="toolbar-left">
          <h2 className="gallery-title">Results ({results.length})</h2>
          {selectedResults.length > 0 && (
            <span className="selection-count">{selectedResults.length} selected</span>
          )}
        </div>
        
        <div className="toolbar-right">
          {/* View Mode Toggle */}
          <div className="view-mode-toggle">
            <button
              className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid View"
            >
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
            >
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          {/* Selection Actions */}
          <button
            className="toolbar-btn"
            onClick={handleSelectAll}
            title={selectedResults.length === results.length ? 'Deselect All' : 'Select All'}
          >
            {selectedResults.length === results.length ? 'Deselect All' : 'Select All'}
          </button>

          {selectedResults.length >= 2 && (
            <button
              className="toolbar-btn toolbar-btn-primary"
              onClick={handleCompareSelected}
              title="Compare Selected"
            >
              Compare ({selectedResults.length})
            </button>
          )}

          {selectedResults.length > 0 && (
            <button
              className="toolbar-btn toolbar-btn-danger"
              onClick={handleDeleteSelected}
              title="Delete Selected"
            >
              Delete ({selectedResults.length})
            </button>
          )}
        </div>
      </div>

      {/* Gallery Grid/List */}
      <div className={`gallery-content ${viewMode === 'list' ? 'gallery-list' : 'gallery-grid'}`}>
        {results.map((result) => (
          <div
            key={result.id}
            className={`gallery-item ${selectedResults.includes(result.id) ? 'selected' : ''} ${result.status}`}
            onMouseEnter={() => setHoveredResult(result.id)}
            onMouseLeave={() => setHoveredResult(null)}
          >
            {/* Selection Checkbox */}
            <div className="item-checkbox">
              <input
                type="checkbox"
                checked={selectedResults.includes(result.id)}
                onChange={() => handleSelectResult(result.id)}
              />
            </div>

            {/* Image/Video Preview */}
            <div className="item-preview">
              {result.status === 'generating' && (
                <div className="preview-loading">
                  <div className="loading-spinner"></div>
                  <p>Generating... {result.progress}%</p>
                </div>
              )}
              {result.status === 'completed' && (
                <div className="preview-image">
                  {/* Placeholder for actual image */}
                  <div className="image-placeholder">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
              )}
              {result.status === 'failed' && (
                <div className="preview-error">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p>Generation Failed</p>
                </div>
              )}

              {/* Hover Actions */}
              {hoveredResult === result.id && result.status === 'completed' && (
                <div className="item-actions">
                  <button
                    className="action-btn"
                    onClick={() => handleVariation(result)}
                    title="Create Variation"
                  >
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Variation
                  </button>
                  <button
                    className="action-btn"
                    onClick={() => handleUpscale(result)}
                    title="Upscale"
                  >
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                    </svg>
                    Upscale
                  </button>
                  <button
                    className="action-btn action-btn-danger"
                    onClick={() => onDelete(result.id)}
                    title="Delete"
                  >
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Item Info */}
            <div className="item-info">
              <p className="item-prompt">{result.prompt}</p>
              {result.options && (
                <div className="item-metadata">
                  <span className="metadata-tag">{result.options.style}</span>
                  <span className="metadata-tag">{result.options.width}x{result.options.height}</span>
                  {result.options.seed >= 0 && (
                    <span className="metadata-tag">Seed: {result.options.seed}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Compare Mode Modal */}
      {compareMode && (
        <div className="compare-modal">
          <div className="compare-modal-content">
            <div className="compare-header">
              <h3>Compare Results</h3>
              <button
                className="close-btn"
                onClick={() => setCompareMode(false)}
              >
                ×
              </button>
            </div>
            <div className="compare-grid">
              {selectedResults.map(id => {
                const result = results.find(r => r.id === id);
                return (
                  <div key={id} className="compare-item">
                    <div className="compare-preview">
                      <div className="image-placeholder">
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                    <div className="compare-info">
                      <p className="compare-prompt">{result.prompt}</p>
                      {result.options && (
                        <div className="compare-metadata">
                          <span>Style: {result.options.style}</span>
                          <span>Size: {result.options.width}x{result.options.height}</span>
                          <span>Steps: {result.options.steps}</span>
                          <span>CFG: {result.options.cfgScale}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResultGallery;

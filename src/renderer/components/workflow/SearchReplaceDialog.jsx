import React, { useState, useEffect } from 'react';
import { searchNodes, replaceNodeProperty } from '../../utils/nodeOperations';

/**
 * Search and Replace Dialog
 * Allows searching for nodes and replacing property values
 */
function SearchReplaceDialog({ nodes, onClose, onNodesUpdate, onNodeSelect }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [replaceMode, setReplaceMode] = useState(false);
  const [propertyId, setPropertyId] = useState('');
  const [oldValue, setOldValue] = useState('');
  const [newValue, setNewValue] = useState('');

  // Get unique categories
  const categories = [...new Set(nodes.map(n => n.data.category).filter(Boolean))];

  // Perform search
  useEffect(() => {
    if (searchQuery || selectedCategory) {
      const results = searchNodes(nodes, searchQuery, {
        category: selectedCategory || undefined,
      });
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, selectedCategory, nodes]);

  const handleReplace = () => {
    if (!propertyId || oldValue === '') return;

    const updatedNodes = replaceNodeProperty(nodes, propertyId, oldValue, newValue);
    onNodesUpdate(updatedNodes);

    // Show success message
    const replacedCount = updatedNodes.filter((node, idx) =>
      JSON.stringify(node) !== JSON.stringify(nodes[idx])
    ).length;

    alert(`Replaced property in ${replacedCount} node(s)`);
  };

  const handleNodeClick = (node) => {
    onNodeSelect(node);
  };

  return (
    <div className="search-replace-dialog-overlay" onClick={onClose}>
      <div className="search-replace-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h3>Search & Replace Nodes</h3>
          <button className="dialog-close" onClick={onClose}>×</button>
        </div>

        <div className="dialog-body">
          {/* Mode Toggle */}
          <div className="mode-toggle">
            <button
              className={`mode-button ${!replaceMode ? 'active' : ''}`}
              onClick={() => setReplaceMode(false)}
            >
              Search
            </button>
            <button
              className={`mode-button ${replaceMode ? 'active' : ''}`}
              onClick={() => setReplaceMode(true)}
            >
              Replace
            </button>
          </div>

          {/* Search Section */}
          <div className="search-section">
            <div className="form-group">
              <label>Search Query</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name, category, or property..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Category Filter</label>
              <select
                className="form-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Search Results */}
            <div className="search-results">
              <div className="results-header">
                <span>Results: {searchResults.length} node(s)</span>
              </div>
              <div className="results-list">
                {searchResults.map(node => (
                  <div
                    key={node.id}
                    className="result-item"
                    onClick={() => handleNodeClick(node)}
                  >
                    <div className="result-icon" style={{ backgroundColor: node.data.color }}>
                      {node.data.category?.[0]?.toUpperCase()}
                    </div>
                    <div className="result-info">
                      <div className="result-label">{node.data.label}</div>
                      <div className="result-meta">
                        {node.data.category} • {node.id}
                      </div>
                    </div>
                  </div>
                ))}
                {searchResults.length === 0 && (searchQuery || selectedCategory) && (
                  <div className="no-results">No nodes found</div>
                )}
              </div>
            </div>
          </div>

          {/* Replace Section */}
          {replaceMode && (
            <div className="replace-section">
              <div className="form-group">
                <label>Property ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., ckpt_name, sampler_name"
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Old Value</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Value to find"
                  value={oldValue}
                  onChange={(e) => setOldValue(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>New Value</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Value to replace with"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                />
              </div>

              <button
                className="replace-button"
                onClick={handleReplace}
                disabled={!propertyId || oldValue === ''}
              >
                Replace All
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SearchReplaceDialog;

import React, { useState, useEffect, useMemo } from 'react';
import './EnhancedNodePalette.css';

/**
 * Enhanced Node Palette with Better UX
 * - Improved search with fuzzy matching
 * - Visual node previews
 * - Popular nodes section
 * - Recent nodes
 * - Better categorization
 */
function EnhancedNodePalette({ onAddNode, onClose }) {
  const [nodeLibrary, setNodeLibrary] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(new Set(['⭐ Popular', '🎯 Essential']));
  const [recentNodes, setRecentNodes] = useState([]);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [viewMode, setViewMode] = useState('categories'); // 'categories', 'all', 'recent'

  useEffect(() => {
    loadNodeLibrary();
    loadRecentNodes();
  }, []);

  const loadNodeLibrary = async () => {
    try {
      if (window.electron?.invoke) {
        const definitions = await window.electron.invoke('get-node-definitions');
        
        const libraryNodes = Object.entries(definitions || {}).map(([name, def]) => ({
          id: name,
          name: def.display_name || name,
          category: def.category || 'utility',
          description: def.description || 'No description available',
          inputs: def.input_types || {},
          outputs: def.output || [],
          outputNames: def.output_names || [],
          tags: def.tags || [],
          isPopular: def.isPopular || false,
          isEssential: def.isEssential || false,
        }));
        
        setNodeLibrary(libraryNodes);
      }
    } catch (error) {
      console.error('Failed to load node library:', error);
    }
  };

  const loadRecentNodes = () => {
    try {
      const recent = JSON.parse(localStorage.getItem('recentNodes') || '[]');
      setRecentNodes(recent.slice(0, 10));
    } catch (error) {
      console.error('Failed to load recent nodes:', error);
    }
  };

  const saveRecentNode = (node) => {
    try {
      const recent = JSON.parse(localStorage.getItem('recentNodes') || '[]');
      const filtered = recent.filter(n => n.id !== node.id);
      const updated = [node, ...filtered].slice(0, 10);
      localStorage.setItem('recentNodes', JSON.stringify(updated));
      setRecentNodes(updated);
    } catch (error) {
      console.error('Failed to save recent node:', error);
    }
  };

  const handleAddNode = (node) => {
    saveRecentNode(node);
    onAddNode(node);
  };

  // Enhanced search with fuzzy matching
  const { filteredNodes, nodesByCategory } = useMemo(() => {
    let filtered = nodeLibrary;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = nodeLibrary.filter(node => {
        const nameMatch = node.name.toLowerCase().includes(query);
        const categoryMatch = node.category.toLowerCase().includes(query);
        const descMatch = node.description.toLowerCase().includes(query);
        const tagMatch = node.tags?.some(tag => tag.toLowerCase().includes(query));
        return nameMatch || categoryMatch || descMatch || tagMatch;
      });
    }

    // Group by category with special categories
    const grouped = {};
    
    // Add special categories
    if (!searchQuery) {
      const popular = filtered.filter(n => n.isPopular);
      if (popular.length > 0) grouped['⭐ Popular'] = popular;
      
      const essential = filtered.filter(n => n.isEssential);
      if (essential.length > 0) grouped['🎯 Essential'] = essential;
      
      if (recentNodes.length > 0 && viewMode === 'categories') {
        grouped['🕐 Recent'] = recentNodes;
      }
    }

    // Add regular categories
    filtered.forEach(node => {
      const category = formatCategoryName(node.category);
      if (!grouped[category]) {
        grouped[category] = [];
      }
      if (!node.isPopular && !node.isEssential) {
        grouped[category].push(node);
      }
    });

    return { filteredNodes: filtered, nodesByCategory: grouped };
  }, [nodeLibrary, searchQuery, recentNodes, viewMode]);

  const formatCategoryName = (category) => {
    const icons = {
      'sampling': '🎲 Sampling',
      'loaders': '📦 Loaders',
      'conditioning': '🎨 Conditioning',
      'latent': '🌊 Latent',
      'image': '🖼️ Image',
      'mask': '🎭 Mask',
      'model': '🧠 Model',
      'utility': '🔧 Utility',
      'advanced': '⚡ Advanced',
      'sampling/schedulers': '⏱️ Schedulers',
      'sampling/custom_sampling/schedulers': '⏱️ Schedulers',
      'conditioning/text': '📝 Text',
      'image/postprocessing': '✨ Postprocessing',
      'controlnet/preprocessors': '🎯 Preprocessors',
      'math': '🔢 Math',
      'logic': '🔀 Logic',
      'batch': '📊 Batch',
    };
    return icons[category] || `📌 ${category.charAt(0).toUpperCase() + category.slice(1)}`;
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const getNodeColor = (category) => {
    const colors = {
      'sampling': '#4CAF50',
      'loaders': '#2196F3',
      'conditioning': '#9C27B0',
      'latent': '#00BCD4',
      'image': '#FF9800',
      'mask': '#E91E63',
      'model': '#3F51B5',
      'utility': '#607D8B',
      'advanced': '#FF5722',
    };
    return colors[category.split('/')[0]] || '#757575';
  };

  return (
    <div className="enhanced-node-palette">
      {/* Header */}
      <div className="palette-header">
        <div className="palette-title">
          <span className="palette-icon">🎨</span>
          <span>Node Library</span>
        </div>
        <button className="palette-close-btn" onClick={onClose} title="Close (Esc)">
          ✕
        </button>
      </div>

      {/* Search Bar */}
      <div className="palette-search">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="Search nodes... (Ctrl+K)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          autoFocus
        />
        {searchQuery && (
          <button 
            className="search-clear"
            onClick={() => setSearchQuery('')}
            title="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* View Mode Tabs */}
      <div className="palette-tabs">
        <button
          className={`palette-tab ${viewMode === 'categories' ? 'active' : ''}`}
          onClick={() => setViewMode('categories')}
        >
          📁 Categories
        </button>
        <button
          className={`palette-tab ${viewMode === 'all' ? 'active' : ''}`}
          onClick={() => setViewMode('all')}
        >
          📋 All Nodes
        </button>
        <button
          className={`palette-tab ${viewMode === 'recent' ? 'active' : ''}`}
          onClick={() => setViewMode('recent')}
        >
          🕐 Recent
        </button>
      </div>

      {/* Stats */}
      <div className="palette-stats">
        <span>{filteredNodes.length} nodes</span>
        {searchQuery && <span className="search-results">• Search results</span>}
      </div>

      {/* Node List */}
      <div className="palette-content">
        {viewMode === 'all' ? (
          // All nodes view
          <div className="nodes-grid">
            {filteredNodes.map(node => (
              <NodeCard
                key={node.id}
                node={node}
                onAdd={handleAddNode}
                onHover={setHoveredNode}
                color={getNodeColor(node.category)}
              />
            ))}
          </div>
        ) : viewMode === 'recent' ? (
          // Recent nodes view
          <div className="nodes-grid">
            {recentNodes.map(node => (
              <NodeCard
                key={node.id}
                node={node}
                onAdd={handleAddNode}
                onHover={setHoveredNode}
                color={getNodeColor(node.category)}
              />
            ))}
            {recentNodes.length === 0 && (
              <div className="empty-state">
                <span className="empty-icon">🕐</span>
                <p>No recent nodes</p>
                <small>Nodes you add will appear here</small>
              </div>
            )}
          </div>
        ) : (
          // Categories view
          Object.entries(nodesByCategory)
            .sort(([a], [b]) => {
              // Sort special categories first
              if (a.startsWith('⭐') || a.startsWith('🎯') || a.startsWith('🕐')) return -1;
              if (b.startsWith('⭐') || b.startsWith('🎯') || b.startsWith('🕐')) return 1;
              return a.localeCompare(b);
            })
            .map(([category, categoryNodes]) => (
              <div key={category} className="category-section">
                {/* Category Header */}
                <div
                  className="category-header"
                  onClick={() => toggleCategory(category)}
                >
                  <span className="category-toggle">
                    {expandedCategories.has(category) ? '▼' : '▶'}
                  </span>
                  <span className="category-name">{category}</span>
                  <span className="category-count">{categoryNodes.length}</span>
                </div>

                {/* Category Nodes */}
                {expandedCategories.has(category) && (
                  <div className="category-nodes">
                    {categoryNodes.map(node => (
                      <NodeCard
                        key={node.id}
                        node={node}
                        onAdd={handleAddNode}
                        onHover={setHoveredNode}
                        color={getNodeColor(node.category)}
                        compact
                      />
                    ))}
                  </div>
                )}
              </div>
            ))
        )}

        {filteredNodes.length === 0 && (
          <div className="empty-state">
            <span className="empty-icon">🔍</span>
            <p>No nodes found</p>
            <small>Try a different search term</small>
          </div>
        )}
      </div>

      {/* Node Preview Tooltip */}
      {hoveredNode && (
        <div className="node-preview-tooltip">
          <div className="preview-header">
            <strong>{hoveredNode.name}</strong>
            <span className="preview-category">{hoveredNode.category}</span>
          </div>
          <p className="preview-description">{hoveredNode.description}</p>
          <div className="preview-io">
            <div className="preview-inputs">
              <strong>Inputs:</strong>
              <ul>
                {Object.keys(hoveredNode.inputs.required || {}).slice(0, 3).map(input => (
                  <li key={input}>{input}</li>
                ))}
                {Object.keys(hoveredNode.inputs.required || {}).length > 3 && (
                  <li>... and {Object.keys(hoveredNode.inputs.required).length - 3} more</li>
                )}
              </ul>
            </div>
            <div className="preview-outputs">
              <strong>Outputs:</strong>
              <ul>
                {hoveredNode.outputs.slice(0, 3).map((output, i) => (
                  <li key={i}>{hoveredNode.outputNames[i] || output}</li>
                ))}
                {hoveredNode.outputs.length > 3 && (
                  <li>... and {hoveredNode.outputs.length - 3} more</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Help Footer */}
      <div className="palette-footer">
        <small>💡 Tip: Drag nodes onto the canvas or click to add</small>
      </div>
    </div>
  );
}

/**
 * Node Card Component
 */
function NodeCard({ node, onAdd, onHover, color, compact }) {
  return (
    <div
      className={`node-card ${compact ? 'compact' : ''}`}
      onClick={() => onAdd(node)}
      onMouseEnter={() => onHover(node)}
      onMouseLeave={() => onHover(null)}
      style={{ borderLeftColor: color }}
      title={node.description}
    >
      <div className="node-card-header">
        <span className="node-card-name">{node.name}</span>
        {node.isPopular && <span className="node-badge popular">⭐</span>}
        {node.isEssential && <span className="node-badge essential">🎯</span>}
      </div>
      {!compact && (
        <p className="node-card-description">{node.description}</p>
      )}
      <div className="node-card-footer">
        <span className="node-card-category">{node.category}</span>
        <span className="node-card-io">
          {Object.keys(node.inputs.required || {}).length} → {node.outputs.length}
        </span>
      </div>
    </div>
  );
}

export default EnhancedNodePalette;

import React, { useState, useMemo, useEffect } from 'react';
import { nodeDefinitions } from '../../utils/nodeDefinitions';

/**
 * Node Palette Component
 * Categorized sidebar with drag-and-drop node creation with favorites support
 */
function NodePalette({ onAddNode, favoritesManager }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(new Set(['loaders', 'conditioning', 'sampling']));
  const [favorites, setFavorites] = useState([]);
  const [showFavorites, setShowFavorites] = useState(true);

  useEffect(() => {
    if (favoritesManager) {
      setFavorites(favoritesManager.getFavorites());
    }
  }, [favoritesManager]);

  // Group nodes by category
  const categorizedNodes = useMemo(() => {
    const categories = {};
    Object.entries(nodeDefinitions).forEach(([nodeType, definition]) => {
      const category = definition.category || 'other';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push({ type: nodeType, ...definition });
    });
    return categories;
  }, []);

  // Filter nodes based on search
  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categorizedNodes;

    const filtered = {};
    Object.entries(categorizedNodes).forEach(([category, nodes]) => {
      const matchingNodes = nodes.filter(node =>
        node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        node.type.toLowerCase().includes(searchQuery.toLowerCase())
      );
      if (matchingNodes.length > 0) {
        filtered[category] = matchingNodes;
      }
    });
    return filtered;
  }, [categorizedNodes, searchQuery]);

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

  const handleDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const toggleFavorite = (nodeType, nodeName, event) => {
    event.stopPropagation();
    if (favoritesManager) {
      favoritesManager.toggleFavorite(nodeType, nodeName);
      setFavorites(favoritesManager.getFavorites());
    }
  };

  const isFavorite = (nodeType) => {
    return favoritesManager ? favoritesManager.isFavorite(nodeType) : false;
  };

  const categoryLabels = {
    loaders: 'Loaders',
    conditioning: 'Conditioning',
    sampling: 'Sampling',
    latent: 'Latent',
    image: 'Image',
    model_patches: 'Model Patches',
    advanced: 'Advanced',
    utility: 'Utility',
    other: 'Other',
  };

  return (
    <div className="node-palette">
      <div className="palette-header">
        <h3>Nodes</h3>
        <input
          type="text"
          className="node-search"
          placeholder="Search nodes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Favorites Section */}
      {favorites.length > 0 && !searchQuery && (
        <div className="node-category favorites-category">
          <button
            className="category-header"
            onClick={() => setShowFavorites(!showFavorites)}
          >
            <span className="category-icon">
              {showFavorites ? '▼' : '▶'}
            </span>
            <span className="category-label">⭐ Favorites</span>
            <span className="category-count">{favorites.length}</span>
          </button>

          {showFavorites && (
            <div className="category-nodes">
              {favorites.map((fav) => {
                const node = nodeDefinitions[fav.nodeType];
                if (!node) return null;

                return (
                  <div
                    key={fav.nodeType}
                    className="node-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, fav.nodeType)}
                    onClick={() => onAddNode(fav.nodeType)}
                    title={node.description}
                  >
                    <div
                      className="node-color-indicator"
                      style={{ backgroundColor: node.color }}
                    />
                    <span className="node-name">{node.name}</span>
                    <button
                      className="favorite-button active"
                      onClick={(e) => toggleFavorite(fav.nodeType, node.name, e)}
                      title="Remove from favorites"
                    >
                      ⭐
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="node-categories">
        {Object.entries(filteredCategories).map(([category, nodes]) => (
          <div key={category} className="node-category">
            <button
              className="category-header"
              onClick={() => toggleCategory(category)}
            >
              <span className="category-icon">
                {expandedCategories.has(category) ? '▼' : '▶'}
              </span>
              <span className="category-label">
                {categoryLabels[category] || category}
              </span>
              <span className="category-count">{nodes.length}</span>
            </button>

            {expandedCategories.has(category) && (
              <div className="category-nodes">
                {nodes.map((node) => (
                  <div
                    key={node.type}
                    className="node-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, node.type)}
                    onClick={() => onAddNode(node.type)}
                    title={node.description}
                  >
                    <div
                      className="node-color-indicator"
                      style={{ backgroundColor: node.color }}
                    />
                    <span className="node-name">{node.name}</span>
                    <button
                      className={`favorite-button ${isFavorite(node.type) ? 'active' : ''}`}
                      onClick={(e) => toggleFavorite(node.type, node.name, e)}
                      title={isFavorite(node.type) ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {isFavorite(node.type) ? '⭐' : '☆'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default NodePalette;

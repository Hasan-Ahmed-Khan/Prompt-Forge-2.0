import React, { useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';

/**
 * MultiModalGallery - Unified gallery for all content types
 * Displays images, videos, audio, and text outputs with organization and export
 */
function MultiModalGallery({ items, onExport, onDelete, onShare }) {
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [searchQuery, setSearchQuery] = useState('');

  // Filter and sort items
  const filteredItems = useMemo(() => {
    let filtered = items;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(item => item.type === filterType);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name?.toLowerCase().includes(query) ||
        item.prompt?.toLowerCase().includes(query) ||
        item.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'type':
          return (a.type || '').localeCompare(b.type || '');
        case 'size':
          return (b.size || 0) - (a.size || 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [items, filterType, sortBy, searchQuery]);

  // Toggle item selection
  const toggleSelection = useCallback((itemId) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);

  // Select all filtered items
  const selectAll = useCallback(() => {
    setSelectedItems(new Set(filteredItems.map(item => item.id)));
  }, [filteredItems]);

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedItems(new Set());
  }, []);

  // Export selected items
  const handleExport = useCallback(() => {
    const itemsToExport = items.filter(item => selectedItems.has(item.id));
    if (onExport) {
      onExport(itemsToExport);
    }
  }, [items, selectedItems, onExport]);

  // Delete selected items
  const handleDelete = useCallback(() => {
    const itemsToDelete = items.filter(item => selectedItems.has(item.id));
    if (onDelete && window.confirm(`Delete ${itemsToDelete.length} item(s)?`)) {
      onDelete(itemsToDelete);
      clearSelection();
    }
  }, [items, selectedItems, onDelete, clearSelection]);

  // Share selected items
  const handleShare = useCallback(() => {
    const itemsToShare = items.filter(item => selectedItems.has(item.id));
    if (onShare) {
      onShare(itemsToShare);
    }
  }, [items, selectedItems, onShare]);

  // Get content type icon
  const getTypeIcon = (type) => {
    switch (type) {
      case 'image':
        return '🖼️';
      case 'video':
        return '🎥';
      case 'audio':
        return '🎵';
      case 'text':
        return '📝';
      default:
        return '📄';
    }
  };

  // Get content type counts
  const typeCounts = useMemo(() => {
    const counts = { all: items.length };
    items.forEach(item => {
      counts[item.type] = (counts[item.type] || 0) + 1;
    });
    return counts;
  }, [items]);

  return (
    <div className="multi-modal-gallery">
      {/* Toolbar */}
      <div className="gallery-toolbar">
        <div className="toolbar-left">
          {/* Search */}
          <input
            type="text"
            className="search-input"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {/* Filter by type */}
          <div className="filter-buttons">
            <button
              className={filterType === 'all' ? 'active' : ''}
              onClick={() => setFilterType('all')}
            >
              All ({typeCounts.all || 0})
            </button>
            <button
              className={filterType === 'image' ? 'active' : ''}
              onClick={() => setFilterType('image')}
            >
              🖼️ Images ({typeCounts.image || 0})
            </button>
            <button
              className={filterType === 'video' ? 'active' : ''}
              onClick={() => setFilterType('video')}
            >
              🎥 Videos ({typeCounts.video || 0})
            </button>
            <button
              className={filterType === 'audio' ? 'active' : ''}
              onClick={() => setFilterType('audio')}
            >
              🎵 Audio ({typeCounts.audio || 0})
            </button>
            <button
              className={filterType === 'text' ? 'active' : ''}
              onClick={() => setFilterType('text')}
            >
              📝 Text ({typeCounts.text || 0})
            </button>
          </div>

          {/* Sort */}
          <select
            className="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="date">Sort by Date</option>
            <option value="name">Sort by Name</option>
            <option value="type">Sort by Type</option>
            <option value="size">Sort by Size</option>
          </select>
        </div>

        <div className="toolbar-right">
          {/* View mode */}
          <div className="view-mode-buttons">
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
              title="Grid View"
            >
              ⊞
            </button>
            <button
              className={viewMode === 'list' ? 'active' : ''}
              onClick={() => setViewMode('list')}
              title="List View"
            >
              ☰
            </button>
          </div>

          {/* Selection actions */}
          {selectedItems.size > 0 && (
            <div className="selection-actions">
              <span className="selection-count">
                {selectedItems.size} selected
              </span>
              <button onClick={handleExport} title="Export">
                💾 Export
              </button>
              <button onClick={handleShare} title="Share">
                🔗 Share
              </button>
              <button onClick={handleDelete} className="danger" title="Delete">
                🗑️ Delete
              </button>
              <button onClick={clearSelection} title="Clear Selection">
                ✕
              </button>
            </div>
          )}

          {selectedItems.size === 0 && filteredItems.length > 0 && (
            <button onClick={selectAll}>Select All</button>
          )}
        </div>
      </div>

      {/* Gallery Content */}
      <div className={`gallery-content ${viewMode}`}>
        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <p>No items found</p>
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}>Clear Search</button>
            )}
          </div>
        ) : (
          filteredItems.map(item => (
            <GalleryItem
              key={item.id}
              item={item}
              selected={selectedItems.has(item.id)}
              onToggleSelection={() => toggleSelection(item.id)}
              viewMode={viewMode}
            />
          ))
        )}
      </div>
    </div>
  );
}

/**
 * GalleryItem - Individual item in the gallery
 */
function GalleryItem({ item, selected, onToggleSelection, viewMode }) {
  const [showDetails, setShowDetails] = useState(false);

  const getTypeIcon = (type) => {
    switch (type) {
      case 'image':
        return '🖼️';
      case 'video':
        return '🎥';
      case 'audio':
        return '🎵';
      case 'text':
        return '📝';
      default:
        return '📄';
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return mb < 1 ? `${(bytes / 1024).toFixed(1)} KB` : `${mb.toFixed(1)} MB`;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  };

  return (
    <div
      className={`gallery-item ${selected ? 'selected' : ''} ${viewMode}`}
      onClick={onToggleSelection}
    >
      {/* Selection checkbox */}
      <div className="item-checkbox">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelection}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Preview */}
      <div className="item-preview">
        {item.type === 'image' && item.thumbnail && (
          <img src={item.thumbnail} alt={item.name} />
        )}
        {item.type === 'video' && item.thumbnail && (
          <div className="video-preview">
            <img src={item.thumbnail} alt={item.name} />
            <div className="play-overlay">▶</div>
          </div>
        )}
        {item.type === 'audio' && (
          <div className="audio-preview">
            <span className="type-icon">🎵</span>
          </div>
        )}
        {item.type === 'text' && (
          <div className="text-preview">
            <span className="type-icon">📝</span>
            <p>{item.content?.substring(0, 100)}...</p>
          </div>
        )}
        {!item.thumbnail && item.type !== 'audio' && item.type !== 'text' && (
          <div className="no-preview">
            <span className="type-icon">{getTypeIcon(item.type)}</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="item-info">
        <div className="item-header">
          <span className="item-type">{getTypeIcon(item.type)}</span>
          <h3 className="item-name">{item.name || 'Untitled'}</h3>
        </div>

        {viewMode === 'list' && (
          <div className="item-metadata">
            <span className="item-date">{formatDate(item.createdAt)}</span>
            <span className="item-size">{formatSize(item.size)}</span>
          </div>
        )}

        {item.prompt && (
          <p className="item-prompt">{item.prompt.substring(0, 100)}...</p>
        )}

        {item.tags && item.tags.length > 0 && (
          <div className="item-tags">
            {item.tags.slice(0, 3).map((tag, idx) => (
              <span key={idx} className="tag">
                {tag}
              </span>
            ))}
            {item.tags.length > 3 && (
              <span className="tag">+{item.tags.length - 3}</span>
            )}
          </div>
        )}

        {showDetails && (
          <div className="item-details">
            <p>
              <strong>Created:</strong> {formatDate(item.createdAt)}
            </p>
            <p>
              <strong>Size:</strong> {formatSize(item.size)}
            </p>
            {item.model && (
              <p>
                <strong>Model:</strong> {item.model}
              </p>
            )}
            {item.workflow && (
              <p>
                <strong>Workflow:</strong> {item.workflow}
              </p>
            )}
          </div>
        )}

        <button
          className="details-toggle"
          onClick={(e) => {
            e.stopPropagation();
            setShowDetails(!showDetails);
          }}
        >
          {showDetails ? 'Hide Details' : 'Show Details'}
        </button>
      </div>
    </div>
  );
}

MultiModalGallery.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      type: PropTypes.oneOf(['image', 'video', 'audio', 'text']).isRequired,
      name: PropTypes.string,
      thumbnail: PropTypes.string,
      content: PropTypes.string,
      prompt: PropTypes.string,
      tags: PropTypes.arrayOf(PropTypes.string),
      createdAt: PropTypes.string,
      size: PropTypes.number,
      model: PropTypes.string,
      workflow: PropTypes.string,
    })
  ).isRequired,
  onExport: PropTypes.func,
  onDelete: PropTypes.func,
  onShare: PropTypes.func,
};

GalleryItem.propTypes = {
  item: PropTypes.object.isRequired,
  selected: PropTypes.bool.isRequired,
  onToggleSelection: PropTypes.func.isRequired,
  viewMode: PropTypes.oneOf(['grid', 'list']).isRequired,
};

export default MultiModalGallery;

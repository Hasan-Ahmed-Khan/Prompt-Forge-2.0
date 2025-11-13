import React, { useState, useEffect } from 'react';
import { BookmarkManager } from '../../utils/nodeOperations';

/**
 * Bookmarks Panel Component
 * Manages node bookmarks for quick navigation
 */
function BookmarksPanel({ nodes, onNodeSelect, onClose }) {
  const [bookmarkManager] = useState(() => new BookmarkManager());
  const [bookmarks, setBookmarks] = useState([]);
  const [newBookmarkLabel, setNewBookmarkLabel] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');

  useEffect(() => {
    setBookmarks(bookmarkManager.getBookmarks());
  }, [bookmarkManager]);

  const handleAddBookmark = () => {
    if (!selectedNodeId || !newBookmarkLabel) return;

    const node = nodes.find(n => n.id === selectedNodeId);
    if (!node) return;

    bookmarkManager.addBookmark(selectedNodeId, newBookmarkLabel, node.data.label);
    setBookmarks(bookmarkManager.getBookmarks());
    setNewBookmarkLabel('');
    setSelectedNodeId('');
  };

  const handleRemoveBookmark = (bookmarkId) => {
    bookmarkManager.removeBookmark(bookmarkId);
    setBookmarks(bookmarkManager.getBookmarks());
  };

  const handleBookmarkClick = (bookmark) => {
    const node = nodes.find(n => n.id === bookmark.nodeId);
    if (node) {
      onNodeSelect(node);
    }
  };

  return (
    <div className="bookmarks-panel">
      <div className="panel-header">
        <h3>Bookmarks</h3>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>

      <div className="panel-body">
        {/* Add Bookmark Section */}
        <div className="add-bookmark-section">
          <h4>Add Bookmark</h4>
          <div className="form-group">
            <label>Select Node</label>
            <select
              className="form-select"
              value={selectedNodeId}
              onChange={(e) => setSelectedNodeId(e.target.value)}
            >
              <option value="">Choose a node...</option>
              {nodes.map(node => (
                <option key={node.id} value={node.id}>
                  {node.data.label} ({node.id})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Bookmark Label</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter bookmark name..."
              value={newBookmarkLabel}
              onChange={(e) => setNewBookmarkLabel(e.target.value)}
            />
          </div>

          <button
            className="add-button"
            onClick={handleAddBookmark}
            disabled={!selectedNodeId || !newBookmarkLabel}
          >
            Add Bookmark
          </button>
        </div>

        {/* Bookmarks List */}
        <div className="bookmarks-list">
          <h4>Saved Bookmarks ({bookmarks.length})</h4>
          {bookmarks.length === 0 ? (
            <div className="empty-state">
              <p>No bookmarks yet</p>
              <p className="empty-state-hint">Add bookmarks to quickly navigate to important nodes</p>
            </div>
          ) : (
            <div className="bookmark-items">
              {bookmarks.map(bookmark => {
                const node = nodes.find(n => n.id === bookmark.nodeId);
                const exists = !!node;

                return (
                  <div
                    key={bookmark.id}
                    className={`bookmark-item ${!exists ? 'bookmark-missing' : ''}`}
                  >
                    <div
                      className="bookmark-content"
                      onClick={() => exists && handleBookmarkClick(bookmark)}
                    >
                      <div className="bookmark-icon">🔖</div>
                      <div className="bookmark-info">
                        <div className="bookmark-label">{bookmark.label}</div>
                        <div className="bookmark-meta">
                          {exists ? node.data.label : 'Node not found'}
                        </div>
                        <div className="bookmark-date">
                          {new Date(bookmark.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <button
                      className="bookmark-remove"
                      onClick={() => handleRemoveBookmark(bookmark.id)}
                      title="Remove bookmark"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookmarksPanel;

import React, { useState } from 'react';

/**
 * Node Toolbar Component
 * Provides quick access to node operations like align, distribute, group, etc.
 */
function NodeToolbar({ selectedNodes, onAlign, onDistribute, onGroup, onClone, onDelete }) {
  const [showAlignMenu, setShowAlignMenu] = useState(false);
  const [showDistributeMenu, setShowDistributeMenu] = useState(false);

  const hasSelection = selectedNodes && selectedNodes.length > 0;
  const hasMultipleSelection = selectedNodes && selectedNodes.length > 1;

  return (
    <div className="node-toolbar">
      <div className="toolbar-section">
        <span className="toolbar-label">Selection: {selectedNodes?.length || 0} nodes</span>
      </div>

      {hasSelection && (
        <>
          <div className="toolbar-divider" />

          {/* Clone */}
          <button
            className="toolbar-button"
            onClick={onClone}
            title="Clone selected nodes (Ctrl+D)"
          >
            <span className="toolbar-icon">📑</span>
            <span className="toolbar-text">Clone</span>
          </button>

          {/* Delete */}
          <button
            className="toolbar-button toolbar-button-danger"
            onClick={onDelete}
            title="Delete selected nodes (Delete)"
          >
            <span className="toolbar-icon">🗑️</span>
            <span className="toolbar-text">Delete</span>
          </button>
        </>
      )}

      {hasMultipleSelection && (
        <>
          <div className="toolbar-divider" />

          {/* Align */}
          <div className="toolbar-dropdown">
            <button
              className="toolbar-button"
              onClick={() => setShowAlignMenu(!showAlignMenu)}
              title="Align nodes"
            >
              <span className="toolbar-icon">⬌</span>
              <span className="toolbar-text">Align</span>
              <span className="toolbar-arrow">▼</span>
            </button>

            {showAlignMenu && (
              <div className="toolbar-menu">
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('left');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">⬅️</span>
                  Align Left
                </button>
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('center');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">↔️</span>
                  Align Center
                </button>
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('right');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">➡️</span>
                  Align Right
                </button>
                <div className="menu-divider" />
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('top');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">⬆️</span>
                  Align Top
                </button>
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('middle');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">↕️</span>
                  Align Middle
                </button>
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onAlign('bottom');
                    setShowAlignMenu(false);
                  }}
                >
                  <span className="menu-icon">⬇️</span>
                  Align Bottom
                </button>
              </div>
            )}
          </div>

          {/* Distribute */}
          <div className="toolbar-dropdown">
            <button
              className="toolbar-button"
              onClick={() => setShowDistributeMenu(!showDistributeMenu)}
              title="Distribute nodes"
            >
              <span className="toolbar-icon">⬌</span>
              <span className="toolbar-text">Distribute</span>
              <span className="toolbar-arrow">▼</span>
            </button>

            {showDistributeMenu && (
              <div className="toolbar-menu">
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onDistribute('horizontal');
                    setShowDistributeMenu(false);
                  }}
                >
                  <span className="menu-icon">↔️</span>
                  Distribute Horizontally
                </button>
                <button
                  className="toolbar-menu-item"
                  onClick={() => {
                    onDistribute('vertical');
                    setShowDistributeMenu(false);
                  }}
                >
                  <span className="menu-icon">↕️</span>
                  Distribute Vertically
                </button>
              </div>
            )}
          </div>

          {/* Group */}
          <button
            className="toolbar-button"
            onClick={onGroup}
            title="Group selected nodes (Ctrl+G)"
          >
            <span className="toolbar-icon">📦</span>
            <span className="toolbar-text">Group</span>
          </button>
        </>
      )}
    </div>
  );
}

export default NodeToolbar;

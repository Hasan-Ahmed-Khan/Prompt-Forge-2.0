import React from 'react';

/**
 * History Panel Component
 * Displays operation history with undo/redo capabilities
 */
function HistoryPanel({ 
  history = [], 
  currentIndex = -1, 
  onJumpToState,
  onClose 
}) {
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleString();
  };

  return (
    <div className="history-panel bg-gray-800 border-l border-gray-700 w-80 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <span>📜</span>
          <span>History</span>
        </h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
          aria-label="Close history panel"
        >
          ✕
        </button>
      </div>

      {/* History list */}
      <div className="flex-1 overflow-y-auto">
        {history.length === 0 ? (
          <div className="p-4 text-gray-500 text-center">
            No history yet
          </div>
        ) : (
          <div className="p-2">
            {history.map((entry, index) => (
              <button
                key={index}
                onClick={() => onJumpToState && onJumpToState(index)}
                className={`
                  w-full text-left p-3 mb-2 rounded transition-all
                  ${entry.isCurrent 
                    ? 'bg-blue-600 text-white shadow-lg' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }
                  ${index > currentIndex ? 'opacity-50' : ''}
                `}
                aria-label={`${entry.description} - ${formatTimestamp(entry.timestamp)}`}
                aria-current={entry.isCurrent ? 'true' : 'false'}
              >
                <div className="flex items-start gap-2">
                  <span className="text-lg">
                    {entry.isCurrent ? '▶' : index > currentIndex ? '○' : '●'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {entry.description}
                    </div>
                    <div className={`text-xs mt-1 ${entry.isCurrent ? 'text-blue-200' : 'text-gray-400'}`}>
                      {formatTimestamp(entry.timestamp)}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer with stats */}
      <div className="p-4 border-t border-gray-700 bg-gray-900">
        <div className="text-sm text-gray-400">
          <div className="flex justify-between mb-1">
            <span>Total operations:</span>
            <span className="text-white font-medium">{history.length}</span>
          </div>
          <div className="flex justify-between">
            <span>Current position:</span>
            <span className="text-white font-medium">
              {currentIndex + 1} / {history.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HistoryPanel;

/**
 * Compact History Indicator
 * Shows current position in history with undo/redo buttons
 */
export function HistoryIndicator({ 
  canUndo, 
  canRedo, 
  onUndo, 
  onRedo, 
  onShowHistory 
}) {
  return (
    <div className="flex items-center gap-1 bg-gray-800 rounded px-2 py-1">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className={`
          p-1 rounded transition-colors
          ${canUndo 
            ? 'text-white hover:bg-gray-700' 
            : 'text-gray-600 cursor-not-allowed'
          }
        `}
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
      >
        ↶
      </button>
      
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className={`
          p-1 rounded transition-colors
          ${canRedo 
            ? 'text-white hover:bg-gray-700' 
            : 'text-gray-600 cursor-not-allowed'
          }
        `}
        title="Redo (Ctrl+Y)"
        aria-label="Redo"
      >
        ↷
      </button>

      {onShowHistory && (
        <>
          <div className="w-px h-4 bg-gray-700 mx-1" />
          <button
            onClick={onShowHistory}
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="Show history"
            aria-label="Show history panel"
          >
            📜
          </button>
        </>
      )}
    </div>
  );
}

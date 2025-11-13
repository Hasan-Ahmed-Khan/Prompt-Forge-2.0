import React, { useState } from 'react';

/**
 * Keyboard Shortcuts Dialog
 * Displays all available keyboard shortcuts grouped by category
 */
function KeyboardShortcutsDialog({ shortcuts = {}, onClose }) {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter shortcuts based on search
  const filteredShortcuts = Object.entries(shortcuts).reduce((acc, [category, items]) => {
    const filtered = items.filter(item => 
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.key.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    if (filtered.length > 0) {
      acc[category] = filtered;
    }
    
    return acc;
  }, {});

  const formatKey = (key) => {
    return key
      .split('+')
      .map(part => {
        const keyMap = {
          'ctrl': '⌃',
          'shift': '⇧',
          'alt': '⌥',
          'meta': '⌘',
          'enter': '↵',
          'escape': 'Esc',
          'delete': 'Del',
          'backspace': '⌫',
          'tab': '⇥',
          'space': '␣',
        };
        return keyMap[part.toLowerCase()] || part.toUpperCase();
      })
      .join(' ');
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
      role="dialog"
      aria-labelledby="shortcuts-title"
      aria-modal="true"
    >
      <div 
        className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 id="shortcuts-title" className="text-2xl font-bold text-white flex items-center gap-2">
              <span>⌨️</span>
              <span>Keyboard Shortcuts</span>
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors text-2xl"
              aria-label="Close dialog"
            >
              ✕
            </button>
          </div>

          {/* Search */}
          <input
            type="text"
            placeholder="Search shortcuts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
            aria-label="Search shortcuts"
          />
        </div>

        {/* Shortcuts list */}
        <div className="flex-1 overflow-y-auto p-6">
          {Object.keys(filteredShortcuts).length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              No shortcuts found matching "{searchQuery}"
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(filteredShortcuts).map(([category, items]) => (
                <div key={category}>
                  <h3 className="text-lg font-semibold text-blue-400 mb-3">
                    {category}
                  </h3>
                  <div className="space-y-2">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-700 rounded hover:bg-gray-600 transition-colors"
                      >
                        <span className="text-gray-300">{item.description}</span>
                        <kbd className="px-3 py-1 bg-gray-900 text-white rounded font-mono text-sm border border-gray-600">
                          {formatKey(item.key)}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-900 text-center text-sm text-gray-400">
          Press <kbd className="px-2 py-1 bg-gray-800 rounded">?</kbd> to toggle this dialog
        </div>
      </div>
    </div>
  );
}

export default KeyboardShortcutsDialog;

/**
 * Keyboard Shortcuts Button
 * Floating button to show shortcuts dialog
 */
export function KeyboardShortcutsButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-4 right-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all hover:scale-110 z-40"
      title="Keyboard Shortcuts (?)"
      aria-label="Show keyboard shortcuts"
    >
      <span className="text-xl">⌨️</span>
    </button>
  );
}

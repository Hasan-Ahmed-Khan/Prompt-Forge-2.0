/**
 * Keyboard Shortcuts Manager for Workflow Editor
 * Provides comprehensive keyboard navigation and shortcuts
 */

export class KeyboardShortcutsManager {
  constructor() {
    this.shortcuts = new Map();
    this.enabled = true;
    this.listeners = [];
  }

  /**
   * Register a keyboard shortcut
   * @param {string} key - Key combination (e.g., 'ctrl+z', 'shift+delete')
   * @param {Function} handler - Handler function
   * @param {string} description - Description of the shortcut
   * @param {string} category - Category for grouping
   */
  register(key, handler, description = '', category = 'General') {
    const normalizedKey = this.normalizeKey(key);
    this.shortcuts.set(normalizedKey, {
      handler,
      description,
      category,
      key: normalizedKey,
    });
  }

  /**
   * Unregister a keyboard shortcut
   * @param {string} key - Key combination
   */
  unregister(key) {
    const normalizedKey = this.normalizeKey(key);
    this.shortcuts.delete(normalizedKey);
  }

  /**
   * Handle keyboard event
   * @param {KeyboardEvent} event
   * @returns {boolean} True if handled
   */
  handleKeyDown(event) {
    if (!this.enabled) return false;

    const key = this.getKeyFromEvent(event);
    const shortcut = this.shortcuts.get(key);

    if (shortcut) {
      event.preventDefault();
      event.stopPropagation();
      shortcut.handler(event);
      this.notifyListeners(key, shortcut);
      return true;
    }

    return false;
  }

  /**
   * Get key string from keyboard event
   * @param {KeyboardEvent} event
   * @returns {string}
   */
  getKeyFromEvent(event) {
    const parts = [];

    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.shiftKey) parts.push('shift');
    if (event.altKey) parts.push('alt');

    const key = event.key.toLowerCase();
    if (key !== 'control' && key !== 'shift' && key !== 'alt' && key !== 'meta') {
      parts.push(key);
    }

    return parts.join('+');
  }

  /**
   * Normalize key string
   * @param {string} key
   * @returns {string}
   */
  normalizeKey(key) {
    return key.toLowerCase().split('+').sort().join('+');
  }

  /**
   * Enable shortcuts
   */
  enable() {
    this.enabled = true;
  }

  /**
   * Disable shortcuts
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Get all registered shortcuts
   * @returns {Array}
   */
  getAllShortcuts() {
    const shortcuts = [];
    this.shortcuts.forEach((shortcut, key) => {
      shortcuts.push({
        key,
        ...shortcut,
      });
    });

    // Group by category
    const grouped = {};
    shortcuts.forEach(shortcut => {
      if (!grouped[shortcut.category]) {
        grouped[shortcut.category] = [];
      }
      grouped[shortcut.category].push(shortcut);
    });

    return grouped;
  }

  /**
   * Subscribe to shortcut events
   * @param {Function} listener
   * @returns {Function} Unsubscribe function
   */
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Notify listeners
   */
  notifyListeners(key, shortcut) {
    this.listeners.forEach(listener => listener({ key, shortcut }));
  }

  /**
   * Clear all shortcuts
   */
  clear() {
    this.shortcuts.clear();
  }
}

/**
 * Default workflow editor shortcuts
 */
export const defaultWorkflowShortcuts = {
  // Undo/Redo
  'ctrl+z': { description: 'Undo', category: 'Edit' },
  'ctrl+shift+z': { description: 'Redo', category: 'Edit' },
  'ctrl+y': { description: 'Redo (alternative)', category: 'Edit' },

  // Clipboard
  'ctrl+c': { description: 'Copy selected nodes', category: 'Edit' },
  'ctrl+x': { description: 'Cut selected nodes', category: 'Edit' },
  'ctrl+v': { description: 'Paste nodes', category: 'Edit' },
  'ctrl+d': { description: 'Duplicate selected nodes', category: 'Edit' },

  // Selection
  'ctrl+a': { description: 'Select all nodes', category: 'Selection' },
  'escape': { description: 'Deselect all', category: 'Selection' },
  'delete': { description: 'Delete selected nodes', category: 'Edit' },
  'backspace': { description: 'Delete selected nodes', category: 'Edit' },

  // Node operations
  'ctrl+g': { description: 'Group selected nodes', category: 'Nodes' },
  'ctrl+shift+g': { description: 'Ungroup nodes', category: 'Nodes' },
  'ctrl+l': { description: 'Align nodes left', category: 'Nodes' },
  'ctrl+r': { description: 'Align nodes right', category: 'Nodes' },
  'ctrl+t': { description: 'Align nodes top', category: 'Nodes' },
  'ctrl+b': { description: 'Align nodes bottom', category: 'Nodes' },

  // View
  'ctrl+0': { description: 'Fit view', category: 'View' },
  'ctrl+=': { description: 'Zoom in', category: 'View' },
  'ctrl+-': { description: 'Zoom out', category: 'View' },
  'ctrl+1': { description: 'Zoom to 100%', category: 'View' },

  // Search and navigation
  'ctrl+f': { description: 'Search nodes', category: 'Navigation' },
  'ctrl+h': { description: 'Search and replace', category: 'Navigation' },
  'ctrl+p': { description: 'Command palette', category: 'Navigation' },

  // Workflow
  'ctrl+s': { description: 'Save workflow', category: 'Workflow' },
  'ctrl+shift+s': { description: 'Save workflow as', category: 'Workflow' },
  'ctrl+o': { description: 'Open workflow', category: 'Workflow' },
  'ctrl+n': { description: 'New workflow', category: 'Workflow' },
  'ctrl+enter': { description: 'Execute workflow', category: 'Workflow' },

  // Panels
  'ctrl+shift+p': { description: 'Toggle properties panel', category: 'Panels' },
  'ctrl+shift+n': { description: 'Toggle node palette', category: 'Panels' },
  'ctrl+shift+q': { description: 'Toggle queue panel', category: 'Panels' },
  'ctrl+shift+h': { description: 'Toggle history panel', category: 'Panels' },

  // Accessibility
  'tab': { description: 'Navigate to next node', category: 'Accessibility' },
  'shift+tab': { description: 'Navigate to previous node', category: 'Accessibility' },
  'enter': { description: 'Edit selected node', category: 'Accessibility' },
  'space': { description: 'Toggle node selection', category: 'Accessibility' },
};

/**
 * React hook for keyboard shortcuts
 */
export function useKeyboardShortcuts(shortcuts = {}) {
  const [manager] = React.useState(() => new KeyboardShortcutsManager());

  React.useEffect(() => {
    // Register shortcuts
    Object.entries(shortcuts).forEach(([key, config]) => {
      if (typeof config === 'function') {
        manager.register(key, config);
      } else {
        manager.register(key, config.handler, config.description, config.category);
      }
    });

    // Add event listener
    const handleKeyDown = (event) => {
      // Don't handle shortcuts when typing in input fields
      if (event.target.tagName === 'INPUT' || 
          event.target.tagName === 'TEXTAREA' ||
          event.target.isContentEditable) {
        return;
      }

      manager.handleKeyDown(event);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      manager.clear();
    };
  }, [manager, shortcuts]);

  return {
    manager,
    enable: () => manager.enable(),
    disable: () => manager.disable(),
    getAllShortcuts: () => manager.getAllShortcuts(),
  };
}

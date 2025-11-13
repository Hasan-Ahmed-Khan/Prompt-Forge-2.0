/**
 * Undo/Redo Manager for Workflow Editor
 * Provides multi-level undo/redo with operation history
 */

export class UndoRedoManager {
  constructor(maxHistorySize = 50) {
    this.history = [];
    this.currentIndex = -1;
    this.maxHistorySize = maxHistorySize;
    this.listeners = [];
  }

  /**
   * Push a new state to history
   * @param {Object} state - The state to save
   * @param {string} description - Description of the operation
   */
  pushState(state, description = 'Unknown operation') {
    // Remove any states after current index (when undoing then making new changes)
    this.history = this.history.slice(0, this.currentIndex + 1);

    // Add new state
    this.history.push({
      state: JSON.parse(JSON.stringify(state)), // Deep clone
      description,
      timestamp: Date.now(),
    });

    // Limit history size
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    } else {
      this.currentIndex++;
    }

    this.notifyListeners();
  }

  /**
   * Undo to previous state
   * @returns {Object|null} Previous state or null if at beginning
   */
  undo() {
    if (!this.canUndo()) return null;

    this.currentIndex--;
    const state = this.history[this.currentIndex].state;
    this.notifyListeners();
    return JSON.parse(JSON.stringify(state)); // Deep clone
  }

  /**
   * Redo to next state
   * @returns {Object|null} Next state or null if at end
   */
  redo() {
    if (!this.canRedo()) return null;

    this.currentIndex++;
    const state = this.history[this.currentIndex].state;
    this.notifyListeners();
    return JSON.parse(JSON.stringify(state)); // Deep clone
  }

  /**
   * Check if undo is available
   * @returns {boolean}
   */
  canUndo() {
    return this.currentIndex > 0;
  }

  /**
   * Check if redo is available
   * @returns {boolean}
   */
  canRedo() {
    return this.currentIndex < this.history.length - 1;
  }

  /**
   * Get current state
   * @returns {Object|null}
   */
  getCurrentState() {
    if (this.currentIndex < 0) return null;
    return JSON.parse(JSON.stringify(this.history[this.currentIndex].state));
  }

  /**
   * Get operation history
   * @returns {Array}
   */
  getHistory() {
    return this.history.map((entry, index) => ({
      description: entry.description,
      timestamp: entry.timestamp,
      isCurrent: index === this.currentIndex,
    }));
  }

  /**
   * Jump to specific history index
   * @param {number} index
   * @returns {Object|null}
   */
  jumpToState(index) {
    if (index < 0 || index >= this.history.length) return null;

    this.currentIndex = index;
    const state = this.history[this.currentIndex].state;
    this.notifyListeners();
    return JSON.parse(JSON.stringify(state));
  }

  /**
   * Clear all history
   */
  clear() {
    this.history = [];
    this.currentIndex = -1;
    this.notifyListeners();
  }

  /**
   * Subscribe to history changes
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
   * Notify all listeners of changes
   */
  notifyListeners() {
    const info = {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      currentIndex: this.currentIndex,
      historyLength: this.history.length,
    };
    this.listeners.forEach(listener => listener(info));
  }
}

/**
 * React hook for undo/redo functionality
 */
export function useUndoRedo(initialState) {
  const [manager] = React.useState(() => new UndoRedoManager());
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = manager.subscribe((info) => {
      setCanUndo(info.canUndo);
      setCanRedo(info.canRedo);
    });

    // Initialize with initial state
    if (initialState) {
      manager.pushState(initialState, 'Initial state');
    }

    return unsubscribe;
  }, [manager, initialState]);

  return {
    manager,
    canUndo,
    canRedo,
    undo: () => manager.undo(),
    redo: () => manager.redo(),
    pushState: (state, description) => manager.pushState(state, description),
    getHistory: () => manager.getHistory(),
  };
}

/**
 * State Persistence and Recovery
 * Handles automatic state saving and crash recovery
 */

export class StatePersistenceManager {
  constructor(storeName = 'app-state') {
    this.storeName = storeName;
    this.autoSaveInterval = null;
    this.autoSaveDelay = 5000; // 5 seconds
    this.maxBackups = 10;
  }

  /**
   * Save state to localStorage
   * @param {Object} state
   * @param {string} key
   */
  save(state, key = 'current') {
    try {
      const serialized = JSON.stringify({
        state,
        timestamp: Date.now(),
        version: '1.0.0',
      });

      localStorage.setItem(`${this.storeName}-${key}`, serialized);
      return true;
    } catch (error) {
      console.error('Failed to save state:', error);
      return false;
    }
  }

  /**
   * Load state from localStorage
   * @param {string} key
   * @returns {Object|null}
   */
  load(key = 'current') {
    try {
      const serialized = localStorage.getItem(`${this.storeName}-${key}`);
      if (!serialized) return null;

      const data = JSON.parse(serialized);
      return data.state;
    } catch (error) {
      console.error('Failed to load state:', error);
      return null;
    }
  }

  /**
   * Create backup of current state
   */
  createBackup() {
    const currentState = this.load('current');
    if (!currentState) return false;

    const backupKey = `backup-${Date.now()}`;
    const success = this.save(currentState, backupKey);

    if (success) {
      this.cleanupOldBackups();
    }

    return success;
  }

  /**
   * Get all backups
   * @returns {Array}
   */
  getBackups() {
    const backups = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`${this.storeName}-backup-`)) {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          backups.push({
            key: key.replace(`${this.storeName}-`, ''),
            timestamp: data.timestamp,
            version: data.version,
          });
        } catch (error) {
          console.error('Failed to parse backup:', error);
        }
      }
    }

    return backups.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Restore from backup
   * @param {string} backupKey
   * @returns {Object|null}
   */
  restoreBackup(backupKey) {
    const state = this.load(backupKey);
    if (state) {
      this.save(state, 'current');
    }
    return state;
  }

  /**
   * Delete backup
   * @param {string} backupKey
   */
  deleteBackup(backupKey) {
    try {
      localStorage.removeItem(`${this.storeName}-${backupKey}`);
      return true;
    } catch (error) {
      console.error('Failed to delete backup:', error);
      return false;
    }
  }

  /**
   * Cleanup old backups
   */
  cleanupOldBackups() {
    const backups = this.getBackups();
    
    if (backups.length > this.maxBackups) {
      const toDelete = backups.slice(this.maxBackups);
      toDelete.forEach(backup => {
        this.deleteBackup(backup.key);
      });
    }
  }

  /**
   * Start auto-save
   * @param {Function} getState - Function to get current state
   */
  startAutoSave(getState) {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
    }

    this.autoSaveInterval = setInterval(() => {
      const state = getState();
      this.save(state);
    }, this.autoSaveDelay);
  }

  /**
   * Stop auto-save
   */
  stopAutoSave() {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
  }

  /**
   * Check if recovery is needed
   * @returns {boolean}
   */
  needsRecovery() {
    const crashFlag = localStorage.getItem(`${this.storeName}-crash`);
    return crashFlag === 'true';
  }

  /**
   * Mark as crashed
   */
  markCrashed() {
    localStorage.setItem(`${this.storeName}-crash`, 'true');
  }

  /**
   * Clear crash flag
   */
  clearCrashFlag() {
    localStorage.removeItem(`${this.storeName}-crash`);
  }

  /**
   * Export state to file
   * @param {Object} state
   * @param {string} filename
   */
  exportToFile(state, filename = 'state-export.json') {
    try {
      const data = JSON.stringify({
        state,
        timestamp: Date.now(),
        version: '1.0.0',
      }, null, 2);

      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error('Failed to export state:', error);
      return false;
    }
  }

  /**
   * Import state from file
   * @param {File} file
   * @returns {Promise<Object|null>}
   */
  async importFromFile(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (data.state && data.version) {
        return data.state;
      }

      return null;
    } catch (error) {
      console.error('Failed to import state:', error);
      return null;
    }
  }

  /**
   * Clear all saved data
   */
  clearAll() {
    const keys = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.storeName)) {
        keys.push(key);
      }
    }

    keys.forEach(key => localStorage.removeItem(key));
  }
}

/**
 * React hook for state persistence
 */
export function useStatePersistence(storeName, getState) {
  const [manager] = React.useState(() => new StatePersistenceManager(storeName));
  const [needsRecovery, setNeedsRecovery] = React.useState(false);
  const [backups, setBackups] = React.useState([]);

  React.useEffect(() => {
    // Check if recovery is needed
    setNeedsRecovery(manager.needsRecovery());

    // Load backups
    setBackups(manager.getBackups());

    // Mark as running
    manager.markCrashed();

    // Start auto-save
    if (getState) {
      manager.startAutoSave(getState);
    }

    // Clear crash flag on clean exit
    const handleBeforeUnload = () => {
      manager.clearCrashFlag();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      manager.stopAutoSave();
      manager.clearCrashFlag();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [manager, getState]);

  const save = React.useCallback((state, key) => {
    return manager.save(state, key);
  }, [manager]);

  const load = React.useCallback((key) => {
    return manager.load(key);
  }, [manager]);

  const createBackup = React.useCallback(() => {
    const success = manager.createBackup();
    if (success) {
      setBackups(manager.getBackups());
    }
    return success;
  }, [manager]);

  const restoreBackup = React.useCallback((backupKey) => {
    return manager.restoreBackup(backupKey);
  }, [manager]);

  const deleteBackup = React.useCallback((backupKey) => {
    const success = manager.deleteBackup(backupKey);
    if (success) {
      setBackups(manager.getBackups());
    }
    return success;
  }, [manager]);

  const exportToFile = React.useCallback((state, filename) => {
    return manager.exportToFile(state, filename);
  }, [manager]);

  const importFromFile = React.useCallback((file) => {
    return manager.importFromFile(file);
  }, [manager]);

  return {
    save,
    load,
    createBackup,
    restoreBackup,
    deleteBackup,
    exportToFile,
    importFromFile,
    needsRecovery,
    backups,
    clearCrashFlag: () => {
      manager.clearCrashFlag();
      setNeedsRecovery(false);
    },
  };
}

/**
 * Recovery Dialog Component
 */
export function RecoveryDialog({ onRecover, onDiscard }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">⚠️</span>
          <h2 className="text-2xl font-bold text-white">Unexpected Shutdown Detected</h2>
        </div>

        <p className="text-gray-400 mb-6">
          It looks like the application didn't close properly last time. Would you like to recover
          your previous session?
        </p>

        <div className="flex gap-3">
          <button
            onClick={onDiscard}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          >
            Start Fresh
          </button>
          <button
            onClick={onRecover}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors font-semibold"
          >
            Recover Session
          </button>
        </div>
      </div>
    </div>
  );
}

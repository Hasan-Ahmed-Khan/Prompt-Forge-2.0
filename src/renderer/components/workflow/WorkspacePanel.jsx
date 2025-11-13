import React, { useState } from 'react';

/**
 * Workspace Panel Component
 * Manages multiple workspaces with switching, creation, and deletion
 */
function WorkspacePanel({ 
  workspaceManager, 
  currentWorkspace, 
  onSwitchWorkspace,
  onClose 
}) {
  const [workspaces, setWorkspaces] = useState(workspaceManager.getAllWorkspaces());
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [showConfirmDelete, setShowConfirmDelete] = useState(null);

  const refreshWorkspaces = () => {
    setWorkspaces(workspaceManager.getAllWorkspaces());
  };

  const handleCreateWorkspace = () => {
    const workspace = workspaceManager.createWorkspace();
    refreshWorkspaces();
    onSwitchWorkspace(workspace.id);
  };

  const handleSwitchWorkspace = (id) => {
    onSwitchWorkspace(id);
  };

  const handleRenameStart = (workspace) => {
    setEditingId(workspace.id);
    setEditingName(workspace.name);
  };

  const handleRenameComplete = () => {
    if (editingId && editingName.trim()) {
      workspaceManager.renameWorkspace(editingId, editingName.trim());
      refreshWorkspaces();
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleRenameCancel = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleDeleteWorkspace = (id) => {
    if (workspaceManager.deleteWorkspace(id)) {
      refreshWorkspaces();
      setShowConfirmDelete(null);
    }
  };

  const handleDuplicateWorkspace = (id) => {
    const newWorkspace = workspaceManager.duplicateWorkspace(id);
    if (newWorkspace) {
      refreshWorkspaces();
      onSwitchWorkspace(newWorkspace.id);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">Workspaces</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Workspace List */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {workspaces.map((workspace) => (
              <div
                key={workspace.id}
                className={`p-3 rounded-lg border transition-all ${
                  currentWorkspace?.id === workspace.id
                    ? 'bg-blue-900 border-blue-600'
                    : 'bg-gray-700 border-gray-600 hover:bg-gray-650'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    {editingId === workspace.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameComplete();
                            if (e.key === 'Escape') handleRenameCancel();
                          }}
                          className="flex-1 px-2 py-1 bg-gray-900 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
                          autoFocus
                        />
                        <button
                          onClick={handleRenameComplete}
                          className="px-2 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-sm"
                        >
                          ✓
                        </button>
                        <button
                          onClick={handleRenameCancel}
                          className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-white font-medium">{workspace.name}</h3>
                          {currentWorkspace?.id === workspace.id && (
                            <span className="px-2 py-0.5 bg-blue-600 text-white text-xs rounded">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          {workspace.nodes.length} nodes • Updated {formatDate(workspace.updatedAt)}
                        </div>
                      </div>
                    )}
                  </div>

                  {editingId !== workspace.id && (
                    <div className="flex items-center gap-1 ml-2">
                      {currentWorkspace?.id !== workspace.id && (
                        <button
                          onClick={() => handleSwitchWorkspace(workspace.id)}
                          className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                          title="Switch to this workspace"
                        >
                          Switch
                        </button>
                      )}
                      <button
                        onClick={() => handleRenameStart(workspace)}
                        className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                        title="Rename workspace"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDuplicateWorkspace(workspace.id)}
                        className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                        title="Duplicate workspace"
                      >
                        📋
                      </button>
                      {workspace.id !== 'default' && (
                        <button
                          onClick={() => setShowConfirmDelete(workspace.id)}
                          className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                          title="Delete workspace"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={handleCreateWorkspace}
            className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
          >
            ➕ Create New Workspace
          </button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showConfirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg shadow-xl p-6 max-w-md">
            <h3 className="text-lg font-semibold text-white mb-4">Delete Workspace?</h3>
            <p className="text-gray-300 mb-6">
              Are you sure you want to delete this workspace? This action cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowConfirmDelete(null)}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteWorkspace(showConfirmDelete)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkspacePanel;

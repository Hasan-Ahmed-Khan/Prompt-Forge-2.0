# Workspace Management

## Overview
The workspace management system allows users to organize their work into multiple isolated workspaces, each with its own set of nodes and edges. This feature enables better project organization and workflow management.

## Features

### 1. Multiple Workspaces
- Create unlimited workspaces
- Each workspace maintains its own nodes and edges
- Workspaces are automatically saved to localStorage
- Switch between workspaces instantly

### 2. Workspace Operations

#### Create New Workspace
- Click the "📁 Workspaces" button in the toolbar
- Click "➕ Create New Workspace"
- A new empty workspace is created and activated

#### Switch Workspace
- Open the Workspace Panel
- Click "Switch" on any workspace to activate it
- Current workspace is highlighted with a blue badge

#### Rename Workspace
- Click the ✏️ (edit) button on any workspace
- Enter the new name
- Press Enter or click ✓ to confirm
- Press Escape or click ✕ to cancel

#### Duplicate Workspace
- Click the 📋 (duplicate) button on any workspace
- A copy is created with " (Copy)" appended to the name
- The duplicate becomes the active workspace

#### Delete Workspace
- Click the 🗑️ (delete) button on any workspace
- Confirm the deletion in the dialog
- Note: The default workspace cannot be deleted

#### Clear Workspace
- Click the "🗑️ Clear" button in the toolbar
- Confirm the action
- All nodes and edges in the current workspace are removed

### 3. Auto-Save
- Workspace state is automatically saved every 1 second
- Changes to nodes and edges are persisted to localStorage
- No manual save required for workspace state

### 4. Workspace Information
- Current workspace name is displayed in the toolbar
- Each workspace shows:
  - Name
  - Number of nodes
  - Last updated timestamp
  - Current status badge

## User Interface

### Toolbar Buttons
- **Workspace Info**: Shows current workspace name
- **🗑️ Clear**: Clear all nodes/edges in current workspace
- **📁 Workspaces**: Open workspace management panel

### Workspace Panel
The workspace panel provides a comprehensive interface for managing workspaces:

```
┌─────────────────────────────────────┐
│ Workspaces                        ✕ │
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │ Default Workspace      [Current]│ │
│ │ 15 nodes • Updated 2 mins ago   │ │
│ │              [✏️] [📋] [Switch] │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ My Project                      │ │
│ │ 8 nodes • Updated 5 mins ago    │ │
│ │      [✏️] [📋] [🗑️] [Switch]   │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ ➕ Create New Workspace             │
└─────────────────────────────────────┘
```

## Technical Implementation

### WorkspaceManager Class
Located in `src/renderer/utils/workspaceManager.js`

**Key Methods:**
- `getAllWorkspaces()` - Get all workspaces
- `getCurrentWorkspace()` - Get active workspace
- `createWorkspace(name)` - Create new workspace
- `updateWorkspace(id, data)` - Update workspace data
- `switchWorkspace(id)` - Switch to workspace
- `deleteWorkspace(id)` - Delete workspace
- `duplicateWorkspace(id)` - Duplicate workspace
- `clearCurrentWorkspace()` - Clear current workspace
- `saveCurrentWorkspaceState(nodes, edges)` - Auto-save state

### Data Structure
```javascript
{
  id: 'workspace-1234567890',
  name: 'My Workspace',
  nodes: [...],  // React Flow nodes
  edges: [...],  // React Flow edges
  createdAt: 1234567890,
  updatedAt: 1234567890
}
```

### Storage
- Workspaces are stored in localStorage
- Key: `comfyui-workspaces`
- Current workspace ID: `comfyui-current-workspace`
- Automatic persistence on every change

## Integration with Existing Features

### Undo/Redo
- Workspace switches are recorded in undo history
- Each workspace maintains its own undo/redo stack
- Clearing workspace is undoable

### Import/Export
- Import workflow loads into current workspace
- Export workflow exports current workspace state
- Workspaces can be exported individually

### Auto-Save
- Debounced auto-save (1 second delay)
- Prevents excessive localStorage writes
- Saves on every node/edge change

## Best Practices

### Organization
1. Create separate workspaces for different projects
2. Use descriptive workspace names
3. Regularly clean up unused workspaces

### Performance
1. Keep workspaces focused and manageable
2. Large workspaces (100+ nodes) may impact performance
3. Consider splitting complex workflows into multiple workspaces

### Backup
1. Export important workspaces as JSON files
2. localStorage can be cleared by browser
3. Use file exports for long-term storage

## Keyboard Shortcuts
Currently, workspace management is mouse-driven. Future enhancements may include:
- `Ctrl+Shift+N` - New workspace
- `Ctrl+Shift+W` - Switch workspace
- `Ctrl+Shift+K` - Clear workspace

## Future Enhancements
- Workspace templates
- Workspace tags/categories
- Search/filter workspaces
- Workspace import/export
- Cloud sync (optional)
- Workspace sharing
- Workspace history/versioning

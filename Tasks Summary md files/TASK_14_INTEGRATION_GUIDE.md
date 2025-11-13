# Task 14: Integration Guide

## Quick Start

### 1. Using the Enhanced Workflow Editor

Replace the existing WorkflowEditor with WorkflowEditorEnhanced:

```jsx
// In your App.jsx or main component
import WorkflowEditorEnhanced from './components/WorkflowEditorEnhanced';

function App() {
  return (
    <div className="app">
      <WorkflowEditorEnhanced />
    </div>
  );
}
```

### 2. Adding Resource Monitoring

Add the resource indicator to your toolbar:

```jsx
import { ResourceIndicator } from './components/ResourceMonitoringDashboard';
import ResourceMonitoringDashboard from './components/ResourceMonitoringDashboard';

function Toolbar() {
  const [showMonitor, setShowMonitor] = useState(false);

  return (
    <>
      <ResourceIndicator onClick={() => setShowMonitor(true)} />
      {showMonitor && (
        <ResourceMonitoringDashboard onClose={() => setShowMonitor(false)} />
      )}
    </>
  );
}
```

### 3. Using State Management

Access workflow state from anywhere in your app:

```jsx
import { useWorkflowStore } from './stores/workflowStore';

function MyComponent() {
  // Get state
  const nodes = useWorkflowStore(state => state.nodes);
  const executionStatus = useWorkflowStore(state => state.executionStatus);
  
  // Get actions
  const addNode = useWorkflowStore(state => state.addNode);
  const startExecution = useWorkflowStore(state => state.startExecution);
  
  return (
    <div>
      <p>Nodes: {nodes.length}</p>
      <p>Status: {executionStatus}</p>
      <button onClick={() => addNode(newNode)}>Add Node</button>
    </div>
  );
}
```

### 4. Setting Up WebSocket

Initialize WebSocket connection in your main component:

```jsx
import { useWebSocket } from './services/websocketService';

function App() {
  const { connected, subscribe } = useWebSocket();

  useEffect(() => {
    // Subscribe to execution updates
    const unsubscribe = subscribe('node-completed', (data) => {
      console.log('Node completed:', data);
    });

    return unsubscribe;
  }, [subscribe]);

  return (
    <div>
      <p>WebSocket: {connected ? 'Connected' : 'Disconnected'}</p>
    </div>
  );
}
```

### 5. Adding Resource Fallback

Check resources before starting generation:

```jsx
import { useResourceFallback } from './components/ResourceFallbackDialog';
import ResourceFallbackDialog from './components/ResourceFallbackDialog';

function GenerationPanel() {
  const { checkResources, requestFallback, showDialog, dialogProps } = useResourceFallback();

  const handleGenerate = async () => {
    // Check if resources are sufficient
    const check = await checkResources('SDXL Model', {
      vram: 8 * 1024 * 1024 * 1024, // 8GB
      memory: 16 * 1024 * 1024 * 1024, // 16GB
      disk: 1 * 1024 * 1024 * 1024, // 1GB
    });

    if (!check.sufficient) {
      // Request user choice
      const result = await requestFallback(check, 'SDXL Model');
      
      if (result) {
        console.log('User chose:', result.choice);
        // Proceed with chosen option
      } else {
        // User cancelled
        return;
      }
    }

    // Proceed with generation
    startGeneration();
  };

  return (
    <>
      <button onClick={handleGenerate}>Generate</button>
      {showDialog && <ResourceFallbackDialog {...dialogProps} />}
    </>
  );
}
```

### 6. Adding Crash Recovery

Implement crash recovery in your main app:

```jsx
import { useStatePersistence, RecoveryDialog } from './utils/statePersistence';
import { useWorkflowStore } from './stores/workflowStore';

function App() {
  const [showRecovery, setShowRecovery] = useState(false);
  const getState = useWorkflowStore(state => ({
    nodes: state.nodes,
    edges: state.edges,
  }));

  const { needsRecovery, load, clearCrashFlag } = useStatePersistence(
    'workflow-state',
    () => getWorkflowStore.getState()
  );

  useEffect(() => {
    if (needsRecovery) {
      setShowRecovery(true);
    }
  }, [needsRecovery]);

  const handleRecover = () => {
    const state = load('current');
    if (state) {
      useWorkflowStore.setState(state);
    }
    clearCrashFlag();
    setShowRecovery(false);
  };

  const handleDiscard = () => {
    clearCrashFlag();
    setShowRecovery(false);
  };

  return (
    <>
      {showRecovery && (
        <RecoveryDialog onRecover={handleRecover} onDiscard={handleDiscard} />
      )}
      <WorkflowEditorEnhanced />
    </>
  );
}
```

## Backend Integration

### 1. WebSocket Server Setup

Create a WebSocket server in your backend:

```javascript
// In your main process or backend server
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 3000 });

wss.on('connection', (ws) => {
  console.log('Client connected');

  // Send execution updates
  ws.send(JSON.stringify({
    type: 'execution-started',
    payload: { workflowId: 'workflow-123' }
  }));

  ws.send(JSON.stringify({
    type: 'node-progress',
    payload: { workflowId: 'workflow-123', nodeId: 'node-1', progress: 50 }
  }));

  ws.send(JSON.stringify({
    type: 'node-completed',
    payload: { workflowId: 'workflow-123', nodeId: 'node-1', result: {...} }
  }));
});
```

### 2. Resource Monitoring IPC

Add IPC handlers for resource monitoring:

```javascript
// In your Electron main process
const { ipcMain } = require('electron');
const os = require('os');

ipcMain.handle('get-system-resources', async () => {
  return {
    gpu: {
      name: 'NVIDIA RTX 3080',
      vram: { total: 10 * 1024 * 1024 * 1024, used: 2 * 1024 * 1024 * 1024, available: 8 * 1024 * 1024 * 1024 },
      utilization: 25,
      temperature: 65,
    },
    cpu: {
      name: os.cpus()[0].model,
      cores: os.cpus().length,
      threads: os.cpus().length,
      utilization: 30,
    },
    memory: {
      total: os.totalmem(),
      used: os.totalmem() - os.freemem(),
      available: os.freemem(),
    },
    disk: {
      total: 1000 * 1024 * 1024 * 1024,
      used: 500 * 1024 * 1024 * 1024,
      available: 500 * 1024 * 1024 * 1024,
    },
  };
});
```

## Keyboard Shortcuts Reference

All available shortcuts in the enhanced workflow editor:

### Edit
- `Ctrl+Z` - Undo
- `Ctrl+Shift+Z` or `Ctrl+Y` - Redo
- `Ctrl+C` - Copy selected nodes
- `Ctrl+X` - Cut selected nodes
- `Ctrl+V` - Paste nodes
- `Ctrl+D` - Duplicate selected nodes
- `Delete` or `Backspace` - Delete selected nodes

### Selection
- `Ctrl+A` - Select all nodes
- `Escape` - Deselect all

### View
- `Ctrl+0` - Fit view
- `Ctrl+=` - Zoom in
- `Ctrl+-` - Zoom out
- `Ctrl+1` - Zoom to 100%

### Navigation
- `Ctrl+F` - Search nodes
- `Ctrl+H` - Search and replace
- `Tab` - Navigate to next node
- `Shift+Tab` - Navigate to previous node

### Workflow
- `Ctrl+S` - Save workflow
- `Ctrl+O` - Open workflow
- `Ctrl+Enter` - Execute workflow

### Panels
- `Ctrl+Shift+H` - Toggle history panel
- `?` - Show keyboard shortcuts

## Styling

The implementation includes accessibility-focused CSS. Ensure your app includes:

```css
/* Already added to src/renderer/styles/index.css */
.sr-only { /* Screen reader only */ }
*:focus-visible { /* Keyboard focus */ }
@media (prefers-contrast: high) { /* High contrast */ }
@media (prefers-reduced-motion: reduce) { /* Reduced motion */ }
```

## Testing

### Manual Testing Checklist

- [ ] Undo/redo works correctly
- [ ] Copy/paste preserves node connections
- [ ] All keyboard shortcuts work
- [ ] Screen reader announces node selection
- [ ] Tab navigation works
- [ ] Resource monitor shows real data
- [ ] Fallback dialog appears when resources insufficient
- [ ] Benchmark tool runs successfully
- [ ] WebSocket connects and receives updates
- [ ] State persists across app restarts
- [ ] Crash recovery works

### Automated Testing

```javascript
// Example test for undo/redo
import { UndoRedoManager } from './utils/undoRedoManager';

test('undo/redo works correctly', () => {
  const manager = new UndoRedoManager();
  
  manager.pushState({ value: 1 }, 'State 1');
  manager.pushState({ value: 2 }, 'State 2');
  
  expect(manager.canUndo()).toBe(true);
  
  const state = manager.undo();
  expect(state.value).toBe(1);
  
  expect(manager.canRedo()).toBe(true);
  
  const redoState = manager.redo();
  expect(redoState.value).toBe(2);
});
```

## Troubleshooting

### WebSocket Not Connecting
- Check if backend WebSocket server is running on port 3000
- Verify firewall settings
- Check browser console for connection errors

### Resource Monitor Shows Zeros
- Ensure IPC handler is registered in main process
- Check if `window.electron.invoke` is available
- Verify preload script exposes IPC methods

### Undo/Redo Not Working
- Ensure state is being pushed to history after each change
- Check if history limit (50) has been reached
- Verify state is being cloned properly

### Keyboard Shortcuts Not Working
- Check if input fields are focused (shortcuts disabled in inputs)
- Verify shortcut manager is initialized
- Check browser console for conflicts

## Performance Considerations

1. **State Updates**: Use Zustand selectors to prevent unnecessary re-renders
2. **WebSocket**: Throttle high-frequency updates (e.g., progress)
3. **History**: Limit history size to prevent memory issues
4. **Resource Monitoring**: Use appropriate refresh intervals

## Browser Compatibility

All features are compatible with:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

Note: WebSocket requires secure context (HTTPS) in production.

## Next Steps

1. Integrate with existing workflow execution engine
2. Add more keyboard shortcuts as needed
3. Customize resource fallback options
4. Add telemetry for usage analytics
5. Implement collaborative editing features

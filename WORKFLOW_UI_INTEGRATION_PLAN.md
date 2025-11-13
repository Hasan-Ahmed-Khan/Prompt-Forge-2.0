# Workflow UI Integration Plan

## Overview
This document outlines the integration of a professional node-based workflow editor into PromptForge's frontend, using the same UI patterns as the reference implementation.

## Current State Analysis

### Frontend Components
- **WorkflowEditor.jsx**: ReactFlow-based editor with basic node support
- **NodeGraphEditor.jsx**: Custom node editor with drag-and-drop
- **Backend**: Full node library (25+ nodes) already integrated

### Reference Architecture
- **Web Interface**: Node-based visual programming interface
- **Node System**: Python-based nodes with INPUT_TYPES and execution methods
- **Execution**: Queue-based workflow execution with WebSocket progress updates
- **API**: REST API for workflow submission and WebSocket for real-time updates

## Integration Strategy

### Phase 1: Enhanced Node Library UI
**Goal**: Create professional node palette with full node library

**Components to Create**:
1. `NodeLibraryBrowser.jsx` - Full node library browser
2. `NodePalettePanel.jsx` - Searchable, categorized node palette
3. `AdvancedNodeRenderer.jsx` - Professional node rendering

### Phase 2: Workflow Canvas Enhancement
**Goal**: Upgrade canvas to match professional visual style and functionality

**Features**:
- Professional dark theme color scheme
- Type-based connection colors
- Node preview thumbnails
- Reroute nodes
- Group nodes with colored backgrounds
- Minimap with node visibility

### Phase 3: Backend Integration
**Goal**: Connect frontend to existing backend node execution

**API Endpoints** (to be created):
- `POST /api/workflow/execute` - Execute workflow
- `GET /api/workflow/queue` - Get queue status
- `WS /api/workflow/progress` - Real-time progress updates
- `GET /api/nodes/definitions` - Get all node definitions
- `POST /api/workflow/validate` - Validate workflow before execution

## Implementation Details

### 1. Node Type System

Professional data types with color coding:
```javascript
const NODE_DATA_TYPES = {
  MODEL: { color: '#b366ff', label: 'MODEL' },
  CLIP: { color: '#ffd500', label: 'CLIP' },
  VAE: { color: '#ff6e6e', label: 'VAE' },
  LATENT: { color: '#00d4ff', label: 'LATENT' },
  IMAGE: { color: '#64b5f6', label: 'IMAGE' },
  CONDITIONING: { color: '#a5d6a7', label: 'CONDITIONING' },
  MASK: { color: '#81c784', label: 'MASK' },
  CONTROL_NET: { color: '#ffb74d', label: 'CONTROL_NET' },
  STRING: { color: '#9e9e9e', label: 'STRING' },
  INT: { color: '#29b6f6', label: 'INT' },
  FLOAT: { color: '#66bb6a', label: 'FLOAT' },
  BOOLEAN: { color: '#ef5350', label: 'BOOLEAN' },
};
```

### 2. Node Structure

Each node follows this structure:
```javascript
{
  id: 'unique_id',
  type: 'KSampler',
  pos: [x, y],
  size: [width, height],
  properties: {
    seed: 12345,
    steps: 20,
    cfg: 7.0,
    sampler_name: 'euler',
    scheduler: 'normal',
    denoise: 1.0
  },
  inputs: [
    { name: 'model', type: 'MODEL', link: 1 },
    { name: 'positive', type: 'CONDITIONING', link: 2 }
  ],
  outputs: [
    { name: 'LATENT', type: 'LATENT', links: [5] }
  ]
}
```

### 3. Workflow Execution Flow

```
User creates workflow → Validate → Queue → Execute → Progress updates → Results
```

## File Structure

```
src/renderer/components/workflow/
├── AdvancedWorkflowEditor.jsx      # Main editor component
├── NodeLibraryBrowser.jsx          # Node library browser
├── NodePalettePanel.jsx            # Searchable node palette
├── AdvancedNodeRenderer.jsx        # Custom node rendering
├── WorkflowCanvas.jsx              # Canvas with pan/zoom
├── ConnectionRenderer.jsx          # Connection rendering
├── NodePropertiesPanel.jsx         # Node properties editor
├── QueueManagementPanel.jsx        # Queue management
├── PreviewPanel.jsx                # Image preview
└── hooks/
    ├── useNodeLibrary.js           # Node management hook
    ├── useWorkflowState.js         # Workflow state hook
    └── useWorkflowExecution.js     # Execution hook

src/renderer/styles/workflow/
├── workflow-theme.css              # Professional color scheme
├── workflow-nodes.css              # Node styling
├── workflow-canvas.css             # Canvas styling
└── workflow-panels.css             # Panel styling

src/main/ipc/
├── advancedWorkflowHandlers.js     # IPC handlers

src/main/workflow/
├── WorkflowExecutionEngine.js      # Workflow executor
├── WorkflowValidationService.js    # Workflow validator
└── WorkflowQueueService.js         # Queue manager
```

## Success Criteria

1. ✅ Node library displays all available nodes
2. ✅ Nodes can be dragged onto canvas
3. ✅ Connections validate types correctly
4. ✅ Workflows execute successfully
5. ✅ Progress updates in real-time
6. ✅ Results display correctly
7. ✅ Error messages are clear
8. ✅ Performance is acceptable (60fps canvas)

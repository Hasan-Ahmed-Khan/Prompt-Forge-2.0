# Quick Start: Advanced Workflow Editor

## Overview
This guide shows you how to integrate and use the new advanced workflow editor in your application.

## Integration Steps

### 1. Add to Your App

Update `src/renderer/App.jsx` to include the workflow editor:

```javascript
import AdvancedWorkflowEditor from './components/workflow/AdvancedWorkflowEditor';

// In your component:
<AdvancedWorkflowEditor />
```

### 2. Import Theme CSS

Make sure the theme CSS is imported in your main CSS file or component:

```javascript
import './styles/workflow/workflow-theme.css';
```

### 3. Add to Navigation

Add a navigation item to access the workflow editor:

```javascript
{
  id: 'workflow',
  label: 'Workflow Editor',
  icon: '🔗',
  component: <AdvancedWorkflowEditor />
}
```

## Usage

### Basic Workflow Creation

1. **Open Node Palette**
   - Press `Space` or click "Nodes" button
   - Search for nodes or browse by category

2. **Add Nodes**
   - Click any node in the palette to add it to canvas
   - Nodes appear at center of viewport

3. **Move Nodes**
   - Click and drag node header to move
   - Nodes snap to grid for alignment

4. **Create Connections**
   - Click and drag from output socket (right side)
   - Release on input socket (left side)
   - Connection validates type compatibility

5. **Edit Properties**
   - Click node to select
   - Properties panel shows on right
   - Edit values for node parameters

6. **Execute Workflow**
   - Click "Execute" button in toolbar
   - Watch queue panel for status
   - View results when complete

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Space` | Toggle node palette |
| `Ctrl+S` | Save workflow |
| `Ctrl+O` | Load workflow |
| `Delete` | Delete selected node |
| `Shift+Drag` | Pan canvas |
| `Ctrl+Wheel` | Zoom canvas |

### Canvas Controls

- **Pan**: Hold `Shift` and drag, or use middle mouse button
- **Zoom**: Hold `Ctrl` and scroll mouse wheel
- **Reset View**: Click zoom indicator in toolbar

## Example: Image Generation Workflow

Here's a simple workflow to generate an image:

### Nodes Needed:
1. CheckpointLoaderSimple
2. CLIPTextEncode (x2)
3. EmptyLatentImage
4. KSampler
5. VAEDecode
6. SaveImage

### Connections:
```
CheckpointLoaderSimple
├─ MODEL → KSampler
├─ CLIP → CLIPTextEncode (positive)
├─ CLIP → CLIPTextEncode (negative)
└─ VAE → VAEDecode

CLIPTextEncode (positive)
└─ CONDITIONING → KSampler (positive)

CLIPTextEncode (negative)
└─ CONDITIONING → KSampler (negative)

EmptyLatentImage
└─ LATENT → KSampler

KSampler
└─ LATENT → VAEDecode

VAEDecode
└─ IMAGE → SaveImage
```

### Properties to Set:
- **CheckpointLoaderSimple**: Select your model
- **CLIPTextEncode (positive)**: Enter your prompt
- **CLIPTextEncode (negative)**: Enter negative prompt
- **EmptyLatentImage**: Set width/height (512x512)
- **KSampler**: Set steps (20), cfg (7.0), seed (random)

## Node Types Reference

### Loaders
- **CheckpointLoaderSimple**: Load AI model
- **VAELoader**: Load VAE separately
- **LoraLoader**: Load LoRA weights

### Conditioning
- **CLIPTextEncode**: Convert text to conditioning
- **ConditioningCombine**: Combine multiple conditionings
- **ConditioningAverage**: Average conditionings

### Sampling
- **KSampler**: Main sampler
- **KSamplerAdvanced**: Advanced sampling options

### Latent
- **EmptyLatentImage**: Create blank latent
- **LatentUpscale**: Upscale latent
- **VAEEncode**: Encode image to latent
- **VAEDecode**: Decode latent to image

### Image
- **LoadImage**: Load image from file
- **SaveImage**: Save image to file
- **ImageScale**: Resize image
- **ImageBatch**: Batch multiple images

## Troubleshooting

### Nodes Not Appearing
- Check that backend is running
- Verify node registry is initialized
- Check console for errors

### Connections Not Working
- Verify type compatibility (colors must match)
- Check that sockets are not already connected
- Ensure nodes are different (can't connect to self)

### Execution Fails
- Check all required inputs are connected or filled
- Verify model files exist
- Check queue panel for error messages

### Performance Issues
- Reduce number of nodes on canvas
- Close unused panels
- Reset zoom to 100%

## Advanced Features

### Workflow Templates
Save common workflows as templates:
1. Create workflow
2. Click "Save"
3. Name it descriptively
4. Load later with "Load"

### Queue Management
- View execution history in queue panel
- See status of each workflow
- Review error messages
- Track execution times

### Type System
Each data type has a color:
- 🟣 Purple: MODEL
- 🟡 Yellow: CLIP
- 🔴 Red: VAE
- 🔵 Blue: LATENT
- 🔵 Light Blue: IMAGE
- 🟢 Green: CONDITIONING

## API Reference

### IPC Handlers

#### get-node-definitions
Get all available nodes from registry.

```javascript
const nodes = await window.electron.invoke('get-node-definitions');
```

#### execute-workflow
Execute a workflow.

```javascript
const result = await window.electron.invoke('execute-workflow', {
  nodes: [...],
  connections: [...]
});
```

#### validate-workflow
Validate workflow structure.

```javascript
const validation = await window.electron.invoke('validate-workflow', {
  nodes: [...],
  connections: [...]
});
```

## Best Practices

1. **Organize Nodes**: Keep related nodes close together
2. **Name Workflows**: Use descriptive names when saving
3. **Test Incrementally**: Build and test workflows step by step
4. **Use Templates**: Save common patterns as templates
5. **Check Types**: Ensure connection types match
6. **Set Properties**: Fill in all required properties before executing
7. **Monitor Queue**: Watch queue panel for execution status

## Support

For issues or questions:
1. Check console for error messages
2. Verify all connections are valid
3. Ensure all required inputs are set
4. Review workflow validation errors
5. Check backend logs

## Next Steps

- Explore all available nodes
- Create custom workflows
- Save workflow templates
- Experiment with different models
- Share workflows with team

Happy workflow building! 🎨

# ComfyUI Workflow Format

## Overview
The application supports the ComfyUI API workflow format for import and export. This ensures full compatibility with ComfyUI workflows.

## Format Structure

### ComfyUI API Format (v0.4)
```json
{
  "last_node_id": 109,
  "last_link_id": 147,
  "nodes": [...],
  "links": [...],
  "groups": [],
  "config": {},
  "extra": {
    "ds": {
      "scale": 0.5989500000000014,
      "offset": [209.69, 280.54]
    },
    "groupNodes": {}
  },
  "version": 0.4
}
```

## Node Structure

### Node Format
```json
{
  "id": 6,
  "type": "CLIPTextEncode",
  "pos": [570, 660],
  "size": {"0": 340, "1": 140},
  "flags": {"pinned": false},
  "order": 5,
  "mode": 0,
  "inputs": [
    {
      "name": "clip",
      "type": "CLIP",
      "link": 10
    }
  ],
  "outputs": [
    {
      "name": "CONDITIONING",
      "type": "CONDITIONING",
      "links": [74],
      "slot_index": 0
    }
  ],
  "properties": {
    "Node name for S&R": "CLIPTextEncode"
  },
  "widgets_values": ["photograph of a street"],
  "color": "#223",
  "bgcolor": "#335"
}
```

### Node Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | Unique node identifier |
| `type` | string | Node type/class name |
| `pos` | [x, y] | Node position on canvas |
| `size` | {0: width, 1: height} | Node dimensions |
| `flags` | object | Node flags (pinned, collapsed, etc.) |
| `order` | number | Execution order |
| `mode` | number | Node mode (0=normal, 2=bypass, 4=never) |
| `inputs` | array | Input slots |
| `outputs` | array | Output slots |
| `properties` | object | Node properties |
| `widgets_values` | array | Widget values in order |
| `color` | string | Node color (hex) |
| `bgcolor` | string | Node background color (hex) |

## Link Structure

### Link Format
Links are stored as arrays with 6 elements:
```json
[link_id, source_node_id, source_slot, target_node_id, target_slot, type]
```

Example:
```json
[10, 11, 0, 6, 0, "CLIP"]
```

This means:
- Link ID: 10
- Source: Node 11, Output slot 0
- Target: Node 6, Input slot 0
- Type: CLIP

### Link Fields

| Index | Field | Description |
|-------|-------|-------------|
| 0 | link_id | Unique link identifier |
| 1 | source_node_id | Source node ID |
| 2 | source_slot | Source output slot index |
| 3 | target_node_id | Target node ID |
| 4 | target_slot | Target input slot index |
| 5 | type | Data type being transferred |

## Input/Output Slots

### Input Slot
```json
{
  "name": "clip",
  "type": "CLIP",
  "link": 10
}
```

- `name`: Input parameter name
- `type`: Expected data type
- `link`: Connected link ID (null if not connected)

### Output Slot
```json
{
  "name": "CONDITIONING",
  "type": "CONDITIONING",
  "links": [74],
  "slot_index": 0
}
```

- `name`: Output parameter name
- `type`: Output data type
- `links`: Array of connected link IDs
- `slot_index`: Output slot position

## Groups

Groups allow organizing nodes visually:
```json
{
  "title": "(1pass) WITH [negative + dynamic thresholding]",
  "bounding": [520, 110, 850, 950],
  "color": "#3f789e",
  "font_size": 24,
  "locked": false
}
```

## Extra Data

### Display Settings
```json
{
  "ds": {
    "scale": 0.5989500000000014,
    "offset": [209.69, 280.54]
  }
}
```

- `scale`: Canvas zoom level
- `offset`: Canvas pan offset [x, y]

### Group Nodes
```json
{
  "groupNodes": {}
}
```

Stores collapsed group node data.

## Import/Export

### Export
The `exportWorkflow(nodes, edges)` function converts ReactFlow format to ComfyUI API format:

1. Assigns sequential numeric IDs to nodes
2. Converts node positions and properties
3. Creates links array from edges
4. Generates proper ComfyUI structure

### Import
The `importWorkflow(workflow)` function supports both formats:

1. **New Format** (nodes as array): Current ComfyUI API format
2. **Old Format** (nodes as object): Legacy ComfyUI format

The importer:
- Detects format automatically
- Maps ComfyUI IDs to ReactFlow IDs
- Converts links to ReactFlow edges
- Preserves node positions and properties

## Data Types

Common ComfyUI data types:

| Type | Description |
|------|-------------|
| `MODEL` | Diffusion model |
| `CLIP` | CLIP text encoder |
| `VAE` | VAE encoder/decoder |
| `CONDITIONING` | Text conditioning |
| `LATENT` | Latent image |
| `IMAGE` | Pixel image |
| `MASK` | Image mask |
| `CONTROL_NET` | ControlNet model |
| `BASIC_PIPE` | Pipeline bundle |

## Compatibility

### Supported Features
✅ Node import/export  
✅ Link connections  
✅ Widget values  
✅ Node positions  
✅ Node colors  
✅ Groups  
✅ Display settings  

### Limitations
⚠️ Custom node types require definitions  
⚠️ Some advanced features may need mapping  

## Example Workflow

See `workflow-realtime-rendering-for-interior-collage-c29DrxUxK5lC4GUBwLia-neanderthal_cuddly_76-openart.ai.json` for a complete example workflow.

## Validation

When importing workflows:
1. Unknown node types are logged as warnings
2. Missing node definitions are skipped
3. Invalid links are ignored
4. Workflow structure is validated

## Best Practices

1. **Always include node definitions** for custom nodes
2. **Preserve widget_values order** - they map to properties sequentially
3. **Use proper data types** in links
4. **Maintain node IDs** when possible for consistency
5. **Include metadata** in properties for better compatibility

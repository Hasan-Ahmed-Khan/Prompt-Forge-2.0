# Workflow Format Support

PromptForge now supports multiple ComfyUI workflow formats for maximum compatibility.

## Supported Formats

### 1. New Format (ComfyUI 1.0+)
This is the modern format with full metadata and structure:

```json
{
  "id": "unique-workflow-id",
  "revision": 0,
  "last_node_id": 55,
  "last_link_id": 61,
  "nodes": [
    {
      "id": 1,
      "type": "CLIPLoader",
      "pos": [130, 435],
      "size": [270, 106],
      "flags": {},
      "order": 0,
      "mode": 0,
      "inputs": [],
      "outputs": [
        {
          "name": "CLIP",
          "type": "CLIP",
          "links": [44]
        }
      ],
      "properties": {
        "Node name for S&R": "CLIPLoader"
      },
      "widgets_values": ["model.safetensors"]
    }
  ],
  "links": [
    [44, 1, 0, 2, 0, "CLIP"]
  ],
  "groups": [],
  "config": {},
  "extra": {},
  "version": 0.4
}
```

**Features:**
- Nodes as array with detailed properties
- Links as array format: `[link_id, source_node, source_slot, target_node, target_slot, type]`
- Full metadata including id, revision, groups, config
- Position and size information preserved
- Widget values stored separately

### 2. API Format (ComfyUI Classic)
The traditional format used by ComfyUI API:

```json
{
  "nodes": {
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": "model.safetensors"
      },
      "_meta": {
        "title": "Load Checkpoint"
      }
    },
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "prompt",
        "clip": ["1", 1]
      }
    }
  }
}
```

**Features:**
- Nodes as object with string keys
- Connections embedded in inputs
- Simpler structure

### 3. Legacy Format
Direct node object without wrapper:

```json
{
  "1": {
    "class_type": "CheckpointLoaderSimple",
    "inputs": {
      "ckpt_name": "model.safetensors"
    }
  }
}
```

## Import Behavior

The `importWorkflow()` function automatically detects the format:

1. **New Format Detection**: Checks for `id` and `nodes` array
2. **API Format Detection**: Checks for `nodes` object
3. **Legacy Format Detection**: Assumes direct node object

### Unknown Node Types

When importing workflows with unknown node types, the system:
- Creates a generic node definition
- Preserves all inputs, outputs, and properties
- Logs a warning to console
- Continues processing other nodes

## Export Format

The `exportWorkflow()` function always exports in the **New Format** for maximum compatibility with modern ComfyUI versions.

## Usage Examples

### Import Any Format
```javascript
import { importWorkflow } from './utils/workflowIO';

// Works with all formats
const { nodes, edges } = importWorkflow(workflowJson);
```

### Export to New Format
```javascript
import { exportWorkflow } from './utils/workflowIO';

const workflow = exportWorkflow(nodes, edges);
// Returns new format with full metadata
```

## Testing

Run workflow format tests:
```bash
npm test -- src/test/workflowIO.test.js
```

## Compatibility Notes

- All three formats are fully supported for import
- Export always uses the new format
- Position information is preserved when available
- Widget values are properly mapped
- Unknown node types are handled gracefully

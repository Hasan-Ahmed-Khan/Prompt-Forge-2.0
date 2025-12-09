# ComfyUI Workflow Conversion Guide

## Overview

Your codebase now automatically converts ComfyUI workflows (new format with `id`, `revision`, `nodes` array) to the internal ReactFlow format used by PromptForge.

## How to Use

### 1. Import via UI

Simply use the Import button in the Workflow Editor:

```javascript
// The workflow you provided will be automatically converted
const comfyWorkflow = {
  "id": "9ae6082b-c7f4-433c-9971-7a8f65a3ea65",
  "revision": 0,
  "last_node_id": 55,
  "nodes": [...],
  "links": [...],
  // ... rest of workflow
};

// Click Import → Select file → Workflow is automatically converted
```

### 2. Programmatic Import

```javascript
import { importWorkflow } from './src/renderer/utils/workflowIO';

const comfyWorkflow = { /* your workflow */ };
const { nodes, edges } = importWorkflow(comfyWorkflow);

// Use nodes and edges in ReactFlow
```

## Conversion Details

### Input Format (ComfyUI)
```json
{
  "id": "unique-id",
  "revision": 0,
  "last_node_id": 55,
  "last_link_id": 61,
  "nodes": [
    {
      "id": 39,
      "type": "CLIPLoader",
      "pos": [130.26, 435.25],
      "size": [270, 106],
      "inputs": [],
      "outputs": [{"name": "CLIP", "type": "CLIP", "links": [44]}],
      "properties": {"Node name for S&R": "CLIPLoader"},
      "widgets_values": ["qwen_3_4b.safetensors", "lumina2", "default"]
    }
  ],
  "links": [
    [44, 39, 0, 45, 0, "CLIP"]
  ]
}
```

### Output Format (ReactFlow)
```json
{
  "nodes": [
    {
      "id": "CLIPLoader-timestamp-39",
      "type": "custom",
      "position": {"x": 130.26, "y": 435.25},
      "data": {
        "label": "CLIPLoader",
        "category": "loaders",
        "color": "#4A90E2",
        "inputs": [],
        "outputs": [
          {"id": "output-0", "name": "CLIP", "type": "CLIP"}
        ],
        "properties": [
          {"id": "prop-0", "name": "Property 1", "value": "qwen_3_4b.safetensors"},
          {"id": "prop-1", "name": "Property 2", "value": "lumina2"},
          {"id": "prop-2", "name": "Property 3", "value": "default"}
        ]
      }
    }
  ],
  "edges": [
    {
      "id": "edge-44",
      "source": "CLIPLoader-timestamp-39",
      "sourceHandle": "output-0",
      "target": "CLIPTextEncode-timestamp-45",
      "targetHandle": "input-0",
      "type": "default",
      "animated": false
    }
  ]
}
```

## Mapping Details

### Node Conversion

| ComfyUI Field | ReactFlow Field | Notes |
|---------------|-----------------|-------|
| `id` | Part of node `id` | Combined with type and timestamp |
| `type` | `data.label` | Node type name |
| `pos` | `position` | {x, y} coordinates |
| `size` | Preserved in data | Width and height |
| `inputs` | `data.inputs` | Converted to input handles |
| `outputs` | `data.outputs` | Converted to output handles |
| `widgets_values` | `data.properties` | Converted to property array |
| `properties` | Metadata | Preserved for reference |

### Link Conversion

ComfyUI links format: `[link_id, source_node, source_slot, target_node, target_slot, type]`

Converted to ReactFlow edges:
```javascript
{
  id: `edge-${link_id}`,
  source: sourceNodeReactFlowId,
  sourceHandle: `output-${source_slot}`,
  target: targetNodeReactFlowId,
  targetHandle: `input-${target_slot}`,
  type: 'default',
  animated: false
}
```

## Unknown Node Types

If a node type is not defined in `nodeDefinitions`, the system:

1. Creates a generic node definition
2. Preserves all inputs and outputs
3. Maps widget values to properties
4. Logs a warning to console
5. Continues processing

Example:
```javascript
// Unknown node type "CustomNode" becomes:
{
  name: "CustomNode",
  category: "unknown",
  color: "#666",
  inputs: [...], // From ComfyUI node
  outputs: [...], // From ComfyUI node
  properties: [...] // From widgets_values
}
```

## Your Workflow

The workflow you provided contains these nodes:

1. **CLIPLoader** - Loads text encoder (qwen_3_4b.safetensors)
2. **VAELoader** - Loads VAE (ae.safetensors)
3. **UNETLoader** - Loads diffusion model (z_image_turbo_bf16.safetensors)
4. **LoraLoaderModelOnly** - Loads LoRA (pixel_art_style)
5. **CLIPTextEncode** - Encodes prompt
6. **ConditioningZeroOut** - Zeros out conditioning
7. **EmptySD3LatentImage** - Creates empty latent (1024x1024)
8. **ModelSamplingAuraFlow** - Configures model sampling
9. **KSampler** - Runs sampling (9 steps, res_multistep)
10. **VAEDecode** - Decodes latent to image
11. **SaveImage** - Saves output image
12. **MarkdownNote** - Documentation note

All nodes will be converted and positioned correctly in the visual editor.

## Testing

To test the conversion:

```bash
# Run the test
npm test -- src/test/workflowIO.test.js

# All tests should pass
✓ should import workflow with id, revision, and nodes array
✓ should handle nodes with multiple outputs
✓ should handle nodes with widget values
```

## Troubleshooting

### Issue: Nodes not appearing
**Solution**: Check console for "Unknown node type" warnings. Add missing node definitions to `nodeDefinitions.js`.

### Issue: Connections missing
**Solution**: Verify link IDs reference existing nodes. Check that source and target node IDs are correct.

### Issue: Properties not showing
**Solution**: Ensure `widgets_values` array matches expected property count. Check node definition properties.

## Next Steps

1. Import your workflow using the UI
2. Verify all nodes appear correctly
3. Check connections between nodes
4. Adjust node positions if needed
5. Save the workflow
6. Execute to generate images

The conversion is automatic and seamless!

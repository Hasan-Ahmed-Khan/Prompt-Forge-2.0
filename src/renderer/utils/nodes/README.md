# Node Definitions - Frontend

This directory contains compartmentalized node definitions for the Prompt Forge 2.0 frontend.

## Structure

Each file contains node definitions for a specific category:

- **loaderNodes.js** - Model loaders (11 nodes)
- **conditioningNodes.js** - Text conditioning (7 nodes)
- **samplingNodes.js** - Sampling methods (2 nodes)
- **latentNodes.js** - Latent operations (10 nodes)
- **imageNodes.js** - Image processing (20 nodes)
- **maskNodes.js** - Mask operations (13 nodes)
- **morphologyNodes.js** - Morphological ops (3 nodes)
- **utilityNodes.js** - Utility nodes (4 nodes)
- **controlFlowNodes.js** - Control flow (4 nodes)

## Field Types

### Input Types
- `int` - Integer with min/max/step
- `float` - Float with min/max/step
- `string` - Text input
- `multiline` - Multi-line text
- `boolean` - Checkbox
- `select` - Dropdown
- `slider` - Slider (deprecated, use float)
- `seed` - Random seed generator
- `color` - Color picker (#RRGGBB)
- `file` - File selector

### Data Types
- `MODEL` - Diffusion model
- `CLIP` - CLIP text encoder
- `VAE` - VAE encoder/decoder
- `CONDITIONING` - Text conditioning
- `LATENT` - Latent tensor
- `IMAGE` - Image tensor
- `MASK` - Mask tensor
- `INT` - Integer value
- `FLOAT` - Float value
- `STRING` - String value
- `CONTROL_NET` - ControlNet model
- `UPSCALE_MODEL` - Upscale model
- `CLIP_VISION` - CLIP vision model
- `STYLE_MODEL` - Style model

## Node Definition Format

```javascript
NodeName: {
  name: 'Display Name',
  category: 'category_name',
  color: '#hexcolor',
  description: 'Node description',
  inputs: [
    { id: 'input_id', name: 'display_name', type: 'TYPE', optional: false }
  ],
  outputs: [
    { id: 'output_id', name: 'OUTPUT_NAME', type: 'TYPE' }
  ],
  properties: [
    {
      id: 'property_id',
      name: 'Display Name',
      type: 'field_type',
      value: defaultValue,
      min: minValue,      // for int/float
      max: maxValue,      // for int/float
      step: stepValue,    // for int/float
      options: [],        // for select
      description: ''     // optional tooltip
    }
  ]
}
```

## Categories

- `loaders` - Model loading (#4a7c59)
- `conditioning` - Text conditioning (#a1887f)
- `sampling` - Sampling methods (#8e44ad)
- `latent` - Latent operations (#2e7d32)
- `image` - Image processing (#1976d2)
- `mask` - Mask operations (#ff9800)
- `morphology` - Morphological ops (#9c27b0)
- `utility` - Utility nodes (#616161)
- `control_flow` - Control flow (#ff6b6b)

## Usage

Import in main nodeDefinitions.js:

```javascript
import { loaderNodes } from './nodes/loaderNodes';
import { conditioningNodes } from './nodes/conditioningNodes';
// ... etc

export const nodeDefinitions = {
  ...loaderNodes,
  ...conditioningNodes,
  // ... etc
};
```

## Adding New Nodes

1. Choose appropriate category file
2. Add node definition following the format
3. Ensure field types are correct
4. Test in workflow editor
5. Update this README if adding new category

## Field Type Guidelines

### Integer Fields
- Use `int` type
- Always specify min/max
- Use step for increment (default 1)
- For dimensions, use step: 8 for latent-space values

### Float Fields
- Use `float` type
- Always specify min/max/step
- Common steps: 0.01 for precision, 0.1 for coarse

### Selection Fields
- Use `select` type
- Provide options array
- Set sensible default value

### Boolean Fields
- Use `boolean` type
- Default to true or false

### Text Fields
- Use `string` for single line
- Use `multiline` for prompts/notes
- No min/max needed

### Special Fields
- `seed` - Auto-generates random button
- `color` - Shows color picker
- `file` - Shows file browser

## Validation

All node definitions should:
- Have unique IDs
- Match backend node names exactly
- Use correct data types
- Have sensible default values
- Include min/max for numeric fields
- Have clear descriptions

## Total Node Count

- **74 nodes** fully defined
- **60+ nodes** with backend implementation
- **140+ nodes** total (including Python bridge)

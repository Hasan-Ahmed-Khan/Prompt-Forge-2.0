# Preset Management System

## Overview

The Preset Management System provides a comprehensive UI for creating, organizing, and sharing generation presets in PromptForge. This system allows users to save their preferred model configurations, parameters, and settings for quick reuse.

## Features

### 1. Preset Manager (Main Interface)

The Preset Manager is the central hub for managing all presets.

**Key Features:**
- **Grid and List Views**: Toggle between visual grid cards and detailed list view
- **Category Organization**: Presets organized by categories (Anime, Realistic, Artistic, Portrait, Landscape, Cartoon, Custom)
- **Tag Filtering**: Filter presets by multiple tags
- **Search**: Full-text search across preset names, descriptions, and triggers
- **Sorting**: Sort by name, creation date, modification date, or priority
- **Batch Operations**: Select multiple presets for export

**Access:**
- Click the ⚙️ icon in the app header
- Or use keyboard shortcut (if configured)

### 2. Preset Editor

Comprehensive preset creation and editing interface with tabbed organization.

**Tabs:**

#### Basic Info
- **Name**: Unique identifier for the preset (cannot be changed after creation)
- **Description**: Detailed description of the preset's purpose
- **Category**: Classification (Anime, Realistic, Artistic, etc.)
- **Priority**: 1-10 scale for preset matching (higher = matched first)
- **Tags**: Searchable keywords for organization
- **Trigger Words**: Keywords that automatically select this preset

#### Model Settings
- **Checkpoint Model**: Primary Stable Diffusion model
- **Alternative Models**: Fallback models if primary is unavailable
- **VAE Model**: Optional VAE for improved quality
- **LoRA Models**: Multiple LoRAs with individual weight controls

#### Generation Parameters
- **Sampler**: Sampling algorithm (euler, dpm++_2m, etc.)
- **Scheduler**: Noise schedule (karras, normal, exponential, etc.)
- **CFG Scale**: Guidance scale (1-30, recommended 7-8)
- **Steps**: Number of sampling steps (1-150, recommended 20-40)
- **Resolution**: Width and height (must be multiples of 64)
- **Negative Prompt**: Things to avoid in generation
- **Enhance Prompt**: Use LLM to improve prompts

#### Advanced Settings
- **HiresFix**: High-resolution fix for improved quality
  - Upscaler method (Latent, Nearest, Bilinear, Bicubic)
  - Upscale factor (1-4x)
  - Denoising strength (0-1)
  - Additional sampling steps

### 3. Preset Import/Export

Share presets with the community or backup configurations.

**Export Features:**
- Select multiple presets for batch export
- Choose format: JSON or YAML
- Includes metadata (version, export date)
- One-click download

**Import Features:**
- Import from file or paste data
- Automatic validation before import
- Conflict detection (existing presets with same name)
- Invalid preset detection with detailed error messages
- Option to overwrite existing presets

**Validation:**
- ✅ Valid presets ready to import
- ⚠️ Conflicts with existing presets
- ❌ Invalid presets with error details

### 4. Preset Validation

Comprehensive validation ensures preset quality and compatibility.

**Validation Rules:**
- Required fields: name, checkpoint, sampler, CFG, steps, resolution
- CFG scale: 1-30
- Steps: 1-150
- Resolution: 64-2048, multiples of 64
- LoRA weights: 0-2
- HiresFix upscale: 1-4x
- HiresFix denoising: 0-1
- Priority: 1-10

**Dependency Checking:**
- Verifies model availability
- Checks for alternative models
- Identifies missing LoRAs and VAEs
- Suggests downloads for missing dependencies

## File Structure

```
src/
├── renderer/
│   ├── components/
│   │   ├── PresetManager.jsx       # Main preset management interface
│   │   ├── PresetEditor.jsx        # Preset creation/editing form
│   │   ├── PresetCard.jsx          # Preset display card
│   │   └── PresetImportExport.jsx  # Import/export functionality
│   └── utils/
│       └── presetValidator.js      # Validation and dependency checking
├── main/
│   └── presets/
│       └── PresetManager.js        # Backend preset management
```

## Preset File Format

Presets are stored as YAML files in the `workflows/presets/` directory.

### Example Preset (YAML)

```yaml
name: Anime Style
description: High-quality anime and manga style images
category: anime
priority: 10
tags:
  - anime
  - manga
  - japanese
triggers:
  - anime
  - manga
  - kawaii
  - chibi
model:
  checkpoint: anime-xl-v3.safetensors
  alternatives:
    - anything-v5.safetensors
    - counterfeit-xl.safetensors
  vae: vae-ft-mse-840000-ema-pruned.safetensors
loras:
  - name: anime-style-xl
    weight: 0.8
  - name: kawaii-v2
    weight: 0.6
sampler: dpm++_2m
scheduler: karras
cfg: 7.0
steps: 30
resolution:
  width: 1024
  height: 1024
negativePrompt: lowres, bad anatomy, bad hands, text, error, blurry
enhancePrompt: true
hiresfix: false
```

### Export Format (JSON)

```json
{
  "version": "1.0",
  "exported": "2024-01-15T10:30:00.000Z",
  "presets": [
    {
      "name": "Anime Style",
      "description": "High-quality anime and manga style images",
      "category": "anime",
      "priority": 10,
      "tags": ["anime", "manga", "japanese"],
      "triggers": ["anime", "manga", "kawaii"],
      "model": {
        "checkpoint": "anime-xl-v3.safetensors",
        "alternatives": ["anything-v5.safetensors"],
        "vae": "vae-ft-mse-840000-ema-pruned.safetensors"
      },
      "loras": [
        { "name": "anime-style-xl", "weight": 0.8 }
      ],
      "sampler": "dpm++_2m",
      "scheduler": "karras",
      "cfg": 7.0,
      "steps": 30,
      "resolution": { "width": 1024, "height": 1024 },
      "negativePrompt": "lowres, bad anatomy, bad hands",
      "enhancePrompt": true,
      "hiresfix": false
    }
  ]
}
```

## API Reference

### IPC Handlers

#### `get-presets`
Get all available presets.

**Returns:** `Array<Preset>`

```javascript
const presets = await window.electronAPI.getPresets();
```

#### `get-preset`
Get a specific preset by name.

**Parameters:**
- `name` (string): Preset name

**Returns:** `Preset | null`

```javascript
const preset = await window.electronAPI.getPreset('anime');
```

#### `save-preset`
Save a new or updated preset.

**Parameters:**
- `name` (string): Preset name
- `preset` (object): Preset configuration

**Returns:** `Preset`

```javascript
await window.electronAPI.savePreset('my-preset', {
  name: 'My Preset',
  model: { checkpoint: 'model.safetensors' },
  sampler: 'dpm++_2m',
  cfg: 7.0,
  steps: 30,
  resolution: { width: 1024, height: 1024 }
});
```

#### `delete-preset`
Delete a preset.

**Parameters:**
- `name` (string): Preset name

**Returns:** `boolean`

```javascript
await window.electronAPI.deletePreset('my-preset');
```

### Validation API

```javascript
import PresetValidator from './utils/presetValidator';

// Validate preset
const errors = PresetValidator.validate(preset);
if (errors.length > 0) {
  console.error('Validation errors:', errors);
}

// Check dependencies
const deps = PresetValidator.checkDependencies(preset, availableModels);
console.log('Missing:', deps.missing);
console.log('Available:', deps.available);
console.log('Alternatives:', deps.alternatives);

// Validate name
const isValid = PresetValidator.isValidName('My Preset');

// Sanitize name
const sanitized = PresetValidator.sanitizeName('My Preset!');
// Returns: 'my-preset'
```

## Usage Examples

### Creating a Custom Preset

1. Click the ⚙️ icon to open Preset Manager
2. Click "Create New Preset"
3. Fill in Basic Info:
   - Name: "My Custom Style"
   - Description: "Personal style for portraits"
   - Category: Portrait
   - Add tags: portrait, custom, realistic
4. Configure Model Settings:
   - Select checkpoint model
   - Add LoRAs if desired
5. Set Generation Parameters:
   - Sampler: dpm++_2m
   - CFG: 7.5
   - Steps: 30
   - Resolution: 768x1024
6. Click "Create Preset"

### Exporting Presets for Sharing

1. Open Preset Manager
2. Click "Import/Export"
3. Select "Export" tab
4. Check presets to export
5. Choose format (JSON or YAML)
6. Click "Export"
7. Share the downloaded file

### Importing Community Presets

1. Download preset file from community
2. Open Preset Manager
3. Click "Import/Export"
4. Select "Import" tab
5. Choose file or paste data
6. Click "Validate Import Data"
7. Review validation results
8. Click "Import" (or "Import & Overwrite" for conflicts)

## Best Practices

### Naming Conventions
- Use descriptive names: "Anime Portrait High Detail" vs "preset1"
- Avoid special characters: use hyphens or underscores
- Keep names under 50 characters

### Organization
- Use categories consistently
- Add relevant tags for easy searching
- Set appropriate priorities (10 for most specific, 1 for general)

### Trigger Words
- Add common variations: "anime", "manga", "japanese animation"
- Include style-specific terms
- Keep list focused (5-10 triggers)

### Model Configuration
- Always specify alternative models for fallback
- Test presets with different models
- Document model requirements in description

### Parameter Tuning
- Start with recommended values (CFG: 7-8, Steps: 25-35)
- Test with multiple prompts before saving
- Document special parameter choices in description

## Troubleshooting

### Preset Not Appearing
- Check if preset file exists in `workflows/presets/`
- Verify YAML syntax is valid
- Check console for loading errors
- Try refreshing preset list

### Validation Errors
- Review error messages in editor
- Check all required fields are filled
- Verify numeric values are in valid ranges
- Ensure resolution is multiple of 64

### Import Failures
- Verify file format (JSON or YAML)
- Check for syntax errors in file
- Ensure preset structure matches expected format
- Review validation results for specific errors

### Missing Models
- Check model registry for available models
- Download missing models from HuggingFace or CivitAI
- Use alternative models specified in preset
- Update preset to use available models

## Future Enhancements

- **Community Integration**: Browse and download presets from online repository
- **Preset Ratings**: Rate and review community presets
- **Auto-Update**: Automatically update presets when models are updated
- **Preset Templates**: Quick-start templates for common use cases
- **Batch Editing**: Edit multiple presets at once
- **Preset Analytics**: Track usage statistics and performance
- **Version Control**: Track preset changes over time
- **Preset Recommendations**: AI-powered preset suggestions based on prompts

## Related Documentation

- [Model Management](./MODEL_MANAGEMENT.md)
- [Workflow System](./WORKFLOW_SYSTEM.md)
- [Simple Mode Interface](./SIMPLE_MODE.md)
- [Advanced Workflow Editor](./WORKFLOW_EDITOR.md)

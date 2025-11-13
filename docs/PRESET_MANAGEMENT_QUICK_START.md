# Preset Management - Quick Start Guide

## For Users

### Creating Your First Preset

1. Click the ⚙️ icon in the app header
2. Click "Create New Preset"
3. Fill in the basic information:
   - Name: Give it a unique name
   - Description: What is this preset for?
   - Category: Choose the best fit
4. Configure your model settings
5. Set generation parameters
6. Click "Create Preset"

### Using a Preset

Presets are automatically selected based on your prompt keywords, or you can:
1. Click 🎨 to open the Preset Gallery
2. Browse or search for a preset
3. Click "Use Preset"

### Sharing Presets

1. Open Preset Manager (⚙️)
2. Click "Import/Export"
3. Select presets to export
4. Choose format (JSON or YAML)
5. Click "Export"
6. Share the file with others

## For Developers

### Adding Preset Support to a Component

```javascript
import React, { useState, useEffect } from 'react';

function MyComponent() {
  const [presets, setPresets] = useState([]);

  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    if (window.electronAPI?.getPresets) {
      const loadedPresets = await window.electronAPI.getPresets();
      setPresets(loadedPresets);
    }
  };

  const applyPreset = async (presetName) => {
    const preset = await window.electronAPI.getPreset(presetName);
    // Apply preset settings to your component
  };

  return (
    // Your component JSX
  );
}
```

### Creating a Preset Programmatically

```javascript
const newPreset = {
  name: 'My Custom Preset',
  description: 'Description here',
  category: 'custom',
  priority: 5,
  tags: ['custom', 'test'],
  triggers: ['custom'],
  model: {
    checkpoint: 'model.safetensors',
    alternatives: [],
    vae: ''
  },
  loras: [],
  sampler: 'dpm++_2m',
  scheduler: 'karras',
  cfg: 7.0,
  steps: 30,
  resolution: { width: 1024, height: 1024 },
  negativePrompt: '',
  enhancePrompt: false,
  hiresfix: false
};

await window.electronAPI.savePreset(newPreset.name, newPreset);
```

### Validating a Preset

```javascript
import PresetValidator from './utils/presetValidator';

const errors = PresetValidator.validate(preset);
if (errors.length > 0) {
  console.error('Validation errors:', errors);
  const suggestions = PresetValidator.suggestFixes(errors);
  console.log('Suggestions:', suggestions);
} else {
  console.log('Preset is valid!');
}
```

### Checking Dependencies

```javascript
import PresetValidator from './utils/presetValidator';

const availableModels = await window.electronAPI.scanModels();
const deps = PresetValidator.checkDependencies(preset, availableModels);

console.log('Available:', deps.available);
console.log('Missing:', deps.missing);
console.log('Alternatives:', deps.alternatives);

// Handle missing dependencies
if (deps.missing.length > 0) {
  // Offer to download or use alternatives
}
```

### Extending the Preset System

#### Adding a New Category

1. Update `PresetManager.jsx`:
```javascript
const categories = [
  // ... existing categories
  { id: 'mynewcategory', name: 'My New Category', icon: '🎯', count: 0 }
];
```

2. Update `PresetEditor.jsx`:
```javascript
const categories = [
  // ... existing categories
  { id: 'mynewcategory', name: 'My New Category' }
];
```

#### Adding Custom Validation Rules

1. Update `presetValidator.js`:
```javascript
static validate(preset) {
  const errors = [];
  
  // ... existing validation
  
  // Add your custom validation
  if (preset.myCustomField && preset.myCustomField < 0) {
    errors.push('My custom field must be positive');
  }
  
  return errors;
}
```

#### Adding New Preset Fields

1. Update the preset schema in `PresetEditor.jsx`
2. Add form fields in the appropriate tab
3. Update validation in `presetValidator.js`
4. Update the backend `PresetManager.js` if needed

## Common Patterns

### Preset Selection Based on Prompt

```javascript
function selectPresetForPrompt(prompt, presets) {
  const lowerPrompt = prompt.toLowerCase();
  
  // Find presets with matching triggers
  const matches = presets.filter(preset => 
    preset.triggers?.some(trigger => 
      lowerPrompt.includes(trigger.toLowerCase())
    )
  );
  
  // Sort by priority
  matches.sort((a, b) => (b.priority || 0) - (a.priority || 0));
  
  // Return highest priority match or default
  return matches[0] || presets.find(p => p.name === 'default');
}
```

### Preset to Workflow Conversion

```javascript
async function presetToWorkflow(preset, prompt, options = {}) {
  // Use the backend PresetManager's conversion
  const presetManager = require('./presets/PresetManager');
  return presetManager.presetToWorkflow(preset, prompt, options);
}
```

### Batch Preset Operations

```javascript
async function updateMultiplePresets(presetNames, updates) {
  for (const name of presetNames) {
    const preset = await window.electronAPI.getPreset(name);
    const updated = { ...preset, ...updates };
    await window.electronAPI.savePreset(name, updated);
  }
}
```

## Troubleshooting

### Preset Not Loading
```javascript
// Check if electronAPI is available
if (!window.electronAPI) {
  console.error('Electron API not available');
}

// Check if preset exists
const preset = await window.electronAPI.getPreset('mypreset');
if (!preset) {
  console.error('Preset not found');
}
```

### Validation Failing
```javascript
const errors = PresetValidator.validate(preset);
console.log('Validation errors:', errors);

// Get suggestions
const suggestions = PresetValidator.suggestFixes(errors);
console.log('Suggestions:', suggestions);
```

### Import Failing
```javascript
try {
  const data = JSON.parse(importData);
  if (!data.presets || !Array.isArray(data.presets)) {
    throw new Error('Invalid format');
  }
  // Process import
} catch (error) {
  console.error('Import error:', error.message);
}
```

## Best Practices

1. **Always validate** presets before saving
2. **Check dependencies** before using a preset
3. **Provide fallbacks** for missing models
4. **Use descriptive names** for presets
5. **Add relevant tags** for easy discovery
6. **Document special settings** in description
7. **Test presets** with multiple prompts
8. **Export regularly** for backup

## API Reference

### IPC Methods

```javascript
// Get all presets
const presets = await window.electronAPI.getPresets();

// Get specific preset
const preset = await window.electronAPI.getPreset('anime');

// Save preset
await window.electronAPI.savePreset('mypreset', presetData);

// Delete preset
await window.electronAPI.deletePreset('mypreset');
```

### Validation Methods

```javascript
// Validate preset
const errors = PresetValidator.validate(preset);

// Check dependencies
const deps = PresetValidator.checkDependencies(preset, models);

// Validate name
const isValid = PresetValidator.isValidName('My Preset');

// Sanitize name
const sanitized = PresetValidator.sanitizeName('My Preset!');

// Get fix suggestions
const suggestions = PresetValidator.suggestFixes(errors);
```

## Resources

- [Full Documentation](./PRESET_MANAGEMENT.md)
- [Implementation Summary](../TASK_12.5_PRESET_MANAGEMENT_SUMMARY.md)
- [Test Suite](../src/test/presetManagement.test.js)
- [Example Presets](../workflows/presets/)

## Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review the [Full Documentation](./PRESET_MANAGEMENT.md)
3. Check the console for error messages
4. Review validation errors and suggestions

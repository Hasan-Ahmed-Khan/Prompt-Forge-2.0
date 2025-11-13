# Onboarding System Documentation

## Overview

The onboarding system provides a comprehensive first-run experience for new users of PromptForge. It includes hardware detection, model discovery, mode selection, preference configuration, and interactive tutorials.

## Components

### 1. SetupWizard Component

**Location:** `src/renderer/components/SetupWizard.jsx`

The setup wizard guides users through initial configuration with the following steps:

#### Steps

1. **Welcome Step**
   - Introduces PromptForge
   - Shows key features
   - Sets expectations

2. **Hardware Detection Step**
   - Automatically detects GPU, CPU, and memory
   - Shows hardware capabilities
   - Warns about missing GPU acceleration

3. **Model Discovery Step**
   - Scans common model directories
   - Lists discovered models
   - Provides option to download models later

4. **Mode Selection Step**
   - Choose between Simple and Advanced mode
   - Explains differences
   - Can be changed later

5. **Preferences Step**
   - Configure auto-save
   - Enable/disable tutorials
   - Set telemetry preferences
   - Choose theme (light/dark)

6. **Complete Step**
   - Confirms setup completion
   - Shows quick tips
   - Provides keyboard shortcuts

### 2. OnboardingManager Component

**Location:** `src/renderer/components/OnboardingManager.jsx`

Manages the overall onboarding flow:

- Checks if setup is complete
- Shows setup wizard on first run
- Manages tutorial progression
- Tracks completed tutorials
- Persists onboarding state

### 3. TutorialOverlay Component

**Location:** `src/renderer/components/TutorialOverlay.jsx`

Provides interactive step-by-step tutorials:

- Spotlight effect on target elements
- Step-by-step guidance
- Progress tracking
- Skip functionality
- Tips and examples

### 4. ExampleWorkflowGallery Component

**Location:** `src/renderer/components/ExampleWorkflowGallery.jsx`

Displays pre-built workflow templates:

- Categorized workflows (txt2img, img2img, upscaling, etc.)
- Difficulty levels (beginner, intermediate, advanced)
- Search and filter functionality
- One-click workflow loading

### 5. PresetGallery Component

**Location:** `src/renderer/components/PresetGallery.jsx`

Shows style presets for quick generation:

- Style categories (anime, realistic, artistic, etc.)
- Visual previews
- Settings preview
- One-click preset application

## Data Files

### Tutorial Definitions

**Location:** `src/renderer/data/tutorials.js`

Contains tutorial definitions for both modes:

- **Simple Mode Tutorials:**
  - Introduction to Simple Mode
  - Advanced options in Simple Mode

- **Advanced Mode Tutorials:**
  - Introduction to Advanced Mode
  - Creating your first workflow
  - Using LoRA and ControlNet

### Example Workflows

**Location:** `src/renderer/data/exampleWorkflows.js`

Pre-built workflow templates:

- Basic text-to-image
- Anime style generation
- Photorealistic portraits
- Image-to-image transformation
- LoRA style transfer
- ControlNet pose control
- 4x upscaling
- Batch variations

### Style Presets

**Location:** `src/renderer/data/stylePresets.js`

Pre-configured style settings:

- Anime styles (vibrant, soft)
- Realistic styles (portrait, landscape)
- Artistic styles (oil painting, watercolor)
- Fantasy styles (epic, magical)
- 3D renders (realistic, stylized)
- Vintage styles (film, poster)
- Special styles (cyberpunk, minimalist, comic)

## Backend Services

### SetupManager

**Location:** `src/main/setupManager.js`

Manages setup state persistence:

- Loads/saves setup status
- Tracks completed tutorials
- Manages user preferences
- Provides setup reset functionality

#### Methods

```javascript
// Get current setup status
await setupManager.getSetupStatus();

// Save setup status
await setupManager.saveSetupStatus(data);

// Update setup status (partial)
await setupManager.updateSetupStatus(updates);

// Reset setup (for re-onboarding)
await setupManager.resetSetup();

// Check if setup is complete
await setupManager.isSetupComplete();

// Mark tutorial as completed
await setupManager.markTutorialComplete(tutorialId);

// Get completed tutorials
await setupManager.getCompletedTutorials();

// Update preferences
await setupManager.updatePreferences(preferences);

// Get preferences
await setupManager.getPreferences();
```

## IPC Handlers

The following IPC handlers are available for renderer-main communication:

### Setup Status

```javascript
// Get setup status
const status = await window.electron.ipcRenderer.invoke('get-setup-status');

// Save setup status
await window.electron.ipcRenderer.invoke('save-setup-status', data);

// Update setup status
await window.electron.ipcRenderer.invoke('update-setup-status', updates);

// Reset setup
await window.electron.ipcRenderer.invoke('reset-setup');
```

### Hardware Detection

```javascript
// Detect hardware
const hardware = await window.electron.ipcRenderer.invoke('detect-hardware');
```

### Model Scanning

```javascript
// Scan for models
const models = await window.electron.ipcRenderer.invoke('scan-models');
```

## Setup Data Structure

```javascript
{
  completed: true,
  timestamp: "2024-01-01T00:00:00.000Z",
  skipped: false,
  hardwareDetected: true,
  hardwareInfo: {
    gpu: { /* GPU info */ },
    cpu: { /* CPU info */ },
    memory: { /* Memory info */ },
    platform: { /* Platform info */ }
  },
  modelsDiscovered: true,
  discoveredModels: [
    { /* Model info */ }
  ],
  modeSelected: "simple", // or "advanced"
  preferences: {
    autoSave: true,
    showTutorials: true,
    enableTelemetry: false,
    theme: "dark" // or "light"
  },
  completedTutorials: [
    "simple-intro",
    "advanced-intro"
  ],
  lastUpdated: "2024-01-01T00:00:00.000Z"
}
```

## Usage

### Integrating Onboarding

The onboarding system is automatically integrated into the main App component:

```jsx
import OnboardingManager from './components/OnboardingManager';

function App() {
  return (
    <OnboardingManager>
      {/* Your app content */}
    </OnboardingManager>
  );
}
```

### Showing Tutorials Programmatically

```javascript
import { getTutorialById } from './data/tutorials';

// Get a specific tutorial
const tutorial = getTutorialById('simple-intro');

// Show tutorial overlay
setCurrentTutorial(tutorial);
```

### Accessing Setup Data

```javascript
// Check if setup is complete
const status = await window.electron.ipcRenderer.invoke('get-setup-status');
if (status && status.completed) {
  // Setup complete
  const mode = status.modeSelected;
  const preferences = status.preferences;
}
```

### Resetting Onboarding (for testing)

```javascript
// Reset setup to show wizard again
await window.electron.ipcRenderer.invoke('reset-setup');
// Reload the app
window.location.reload();
```

## Customization

### Adding New Tutorial Steps

Edit `src/renderer/data/tutorials.js`:

```javascript
{
  id: 'my-tutorial',
  title: 'My Tutorial',
  description: 'Learn something new',
  steps: [
    {
      title: 'Step Title',
      content: 'Step description',
      target: '.css-selector', // Element to highlight
      position: 'bottom', // Tooltip position
      tips: [
        'Tip 1',
        'Tip 2'
      ]
    }
  ]
}
```

### Adding New Workflows

Edit `src/renderer/data/exampleWorkflows.js`:

```javascript
{
  id: 'my-workflow',
  title: 'My Workflow',
  description: 'Description',
  category: 'txt2img',
  difficulty: 'beginner',
  icon: '🎨',
  tags: ['tag1', 'tag2'],
  nodeCount: 7,
  estimatedTime: '30s',
  workflow: {
    nodes: {
      // ComfyUI-compatible workflow definition
    }
  }
}
```

### Adding New Presets

Edit `src/renderer/data/stylePresets.js`:

```javascript
{
  id: 'my-preset',
  name: 'My Preset',
  description: 'Description',
  category: 'artistic',
  icon: '🎨',
  tags: ['tag1', 'tag2'],
  previewGradient: 'linear-gradient(135deg, #color1 0%, #color2 100%)',
  settings: {
    model: 'model.safetensors',
    sampler: 'dpm++_2m',
    scheduler: 'karras',
    steps: 30,
    cfg: 7.0,
    resolution: '1024x1024',
    negativePrompt: 'blurry, low quality',
    loras: ['lora1'],
    loraStrengths: [0.7]
  }
}
```

## Best Practices

1. **Keep tutorials concise** - Each step should focus on one concept
2. **Use clear target selectors** - Ensure CSS selectors are stable
3. **Provide helpful tips** - Include practical examples
4. **Test on first run** - Reset setup and test the complete flow
5. **Handle errors gracefully** - Setup should never block the app
6. **Make it skippable** - Users should always be able to skip
7. **Persist progress** - Save state frequently to avoid data loss

## Troubleshooting

### Setup wizard doesn't appear

- Check if `setup.json` exists in `~/PromptForge/`
- Delete the file to trigger first-run experience
- Check browser console for errors

### Hardware detection fails

- Ensure `hardwareUtils` is properly initialized
- Check if GPU drivers are installed
- Verify platform-specific detection code

### Tutorials don't show

- Check `preferences.showTutorials` setting
- Verify tutorial IDs in `completedTutorials` array
- Ensure target elements exist in DOM

### Models not discovered

- Check model directory paths in config
- Verify file permissions
- Ensure model files have correct extensions

## Future Enhancements

- [ ] Video tutorials
- [ ] Interactive playground
- [ ] Community workflow sharing
- [ ] Preset marketplace
- [ ] Advanced hardware benchmarking
- [ ] Guided workflow builder
- [ ] AI-powered tutorial recommendations
- [ ] Multi-language support

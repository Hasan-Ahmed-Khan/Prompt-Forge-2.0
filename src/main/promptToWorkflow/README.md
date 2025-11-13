# Prompt-to-Workflow Translation System

This system automatically converts simple text prompts into complete ComfyUI-compatible workflows with optimized parameters.

## Architecture

The system consists of four main components:

### 1. LLM Service (`llm/LLMService.js`)
- **Purpose**: Classifies prompts to understand user intent
- **Features**:
  - Ollama integration for local LLM inference
  - Rule-based fallback when Ollama is unavailable
  - Prompt enhancement capabilities
  - Style, content type, and quality detection

### 2. Preset Manager (`presets/PresetManager.js`)
- **Purpose**: Manages YAML-based preset configurations
- **Features**:
  - 7 default presets (anime, realistic, artistic, cartoon, landscape, portrait, default)
  - Automatic preset matching based on prompt analysis
  - ComfyUI workflow generation from presets
  - Support for LoRAs, VAE, and HiresFix

### 3. Parameter Optimizer (`optimization/ParameterOptimizer.js`)
- **Purpose**: Suggests optimal generation parameters
- **Features**:
  - Model-specific parameter databases
  - Quality profiles (draft, standard, high, ultra)
  - Resolution optimization for different aspect ratios
  - VRAM and generation time estimation
  - Hardware-aware optimization

### 4. Prompt-to-Workflow Service (`promptToWorkflow/PromptToWorkflowService.js`)
- **Purpose**: Main orchestrator that ties everything together
- **Features**:
  - End-to-end prompt to workflow conversion
  - Model selection from registry
  - Parameter optimization
  - Hardware compatibility checking

## Usage

### Basic Usage

```javascript
const PromptToWorkflowService = require('./promptToWorkflow/PromptToWorkflowService');
const ModelRegistry = require('./modelRegistry');

// Initialize
const modelRegistry = new ModelRegistry();
await modelRegistry.initialize();

const service = new PromptToWorkflowService(modelRegistry);
await service.initialize();

// Convert prompt to workflow
const result = await service.promptToWorkflow('anime girl with sword', {
  quality: 'high',
  aspectRatio: '1:1',
  batchSize: 1
});

console.log('Workflow:', result.workflow);
console.log('Metadata:', result.metadata);
```

### Advanced Options

```javascript
const result = await service.promptToWorkflow('photorealistic portrait', {
  quality: 'ultra',           // draft, standard, high, ultra
  aspectRatio: '9:16',        // 1:1, 16:9, 9:16, 4:3, 3:4
  batchSize: 4,               // Number of images to generate
  seed: 12345,                // Fixed seed for reproducibility
  negativePrompt: 'custom',   // Override preset negative prompt
  enhancePrompt: true,        // Use LLM to enhance prompt
  hardwareInfo: {             // For hardware optimization
    gpu: { vram: 8 }
  }
});
```

### Get Parameter Suggestions Only

```javascript
const suggestions = await service.getParameterSuggestions('anime character', {
  quality: 'high',
  aspectRatio: '16:9'
});

console.log('Suggested parameters:', suggestions);
```

### Manage Presets

```javascript
// List all presets
const presets = service.getAvailablePresets();

// Get specific preset
const animePreset = service.getPreset('anime');

// Save custom preset
await service.savePreset('my-custom-preset', {
  name: 'My Custom Preset',
  description: 'Custom configuration',
  triggers: ['custom', 'special'],
  model: {
    checkpoint: 'my-model.safetensors',
    vae: 'my-vae.safetensors'
  },
  sampler: 'dpm++_2m',
  scheduler: 'karras',
  cfg: 7.0,
  steps: 30,
  resolution: { width: 1024, height: 1024 },
  negativePrompt: 'low quality',
  enhancePrompt: true,
  hiresfix: false
});

// Delete preset
await service.deletePreset('my-custom-preset');
```

## Preset Configuration Format

Presets are stored as YAML files in `{workflows}/presets/`:

```yaml
name: Anime Style
description: High-quality anime and manga style images
triggers:
  - anime
  - manga
  - kawaii
priority: 10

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

negativePrompt: lowres, bad anatomy, bad hands, text, error, missing fingers

enhancePrompt: true
hiresfix: false
```

## Classification Output

The LLM service returns detailed classification:

```javascript
{
  style: 'anime',              // anime, realistic, artistic, cartoon, abstract
  contentType: 'character',    // portrait, landscape, object, scene, character
  quality: 'standard',         // draft, standard, high, ultra
  aspectRatio: '1:1',          // 1:1, 16:9, 9:16, 4:3, 3:4
  suggestedModels: ['anime-xl', 'anything-v5'],
  detectedElements: ['weapon', 'clothing'],
  needsControlNet: false,
  needsLoRA: true,
  suggestedLoRAs: ['anime-style-xl'],
  confidence: 0.85,
  method: 'llm'                // 'llm' or 'rule-based'
}
```

## Parameter Optimization

The optimizer provides comprehensive parameter suggestions:

```javascript
{
  width: 1024,
  height: 1024,
  steps: 30,
  cfg: 7.0,
  sampler: 'dpm++_2m',
  scheduler: 'karras',
  seed: 1234567890,
  batchSize: 1,
  clipSkip: 2,
  enableHiresFix: false,
  hiresfixOptions: null,
  styleModifiers: {
    enhanceColors: true,
    sharpness: 1.1
  },
  estimatedVRAM: 6.5,          // GB
  estimatedTime: 15,           // seconds
  qualityLevel: 'standard',
  modelType: 'anime'
}
```

## Hardware Optimization

When VRAM is insufficient, the optimizer suggests adjustments:

```javascript
const optimization = parameterOptimizer.optimizeForHardware(parameters, {
  gpu: { vram: 6 }
});

// Returns:
{
  original: { /* original parameters */ },
  suggestions: [
    {
      type: 'resolution',
      message: 'Reduce resolution to fit in available VRAM',
      adjustment: { width: 768, height: 768 }
    },
    {
      type: 'hiresfix',
      message: 'Disable HiresFix to reduce VRAM usage',
      adjustment: { enableHiresFix: false }
    }
  ]
}
```

## Workflow Output

The generated workflow is ComfyUI-compatible JSON:

```javascript
{
  "1": {
    "class_type": "CheckpointLoaderSimple",
    "inputs": { "ckpt_name": "anime-xl-v3.safetensors" }
  },
  "2": {
    "class_type": "CLIPTextEncode",
    "inputs": {
      "text": "anime girl with sword",
      "clip": ["1", 1]
    }
  },
  // ... more nodes
}
```

## Testing

Run the test suite:

```bash
node test-prompt-to-workflow.js
```

This will test:
- LLM classification (with and without Ollama)
- Preset matching and workflow generation
- Parameter optimization for different quality levels
- Hardware optimization suggestions
- End-to-end prompt-to-workflow conversion

## Requirements

### Required
- Node.js 18+
- js-yaml package

### Optional
- Ollama (for LLM-based classification)
  - If not available, falls back to rule-based classification
  - Recommended model: llama3.2:3b

## Integration with Main Application

To integrate with the main Electron app:

```javascript
// In main process
const { ipcMain } = require('electron');
const PromptToWorkflowService = require('./promptToWorkflow/PromptToWorkflowService');

let promptService;

ipcMain.handle('prompt-to-workflow', async (event, prompt, options) => {
  if (!promptService) {
    promptService = new PromptToWorkflowService(modelRegistry);
    await promptService.initialize();
  }
  
  return await promptService.promptToWorkflow(prompt, options);
});

ipcMain.handle('get-presets', async () => {
  return promptService.getAvailablePresets();
});
```

```javascript
// In renderer process
const result = await window.electron.invoke('prompt-to-workflow', 
  'anime girl with sword',
  { quality: 'high' }
);

console.log('Generated workflow:', result.workflow);
```

## Future Enhancements

- [ ] Support for more LLM backends (HuggingFace, OpenAI)
- [ ] Advanced prompt parsing (extract specific parameters)
- [ ] Learning from user preferences
- [ ] Community preset sharing
- [ ] Automatic preset creation from successful generations
- [ ] Multi-language prompt support
- [ ] Image-to-prompt analysis integration

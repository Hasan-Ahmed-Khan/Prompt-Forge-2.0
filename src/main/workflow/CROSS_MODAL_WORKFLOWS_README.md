# Cross-Modal Workflows

This document describes the cross-modal workflow system that enables conversion and processing between different content types (text, image, video, audio).

## Overview

The cross-modal workflow system consists of four main components:

1. **Cross-Modal Nodes** - Nodes for converting between content types
2. **Data Format Converter** - Automatic format conversion and validation
3. **Cross-Modal Resource Manager** - Intelligent resource allocation across model types
4. **Multi-Modal Gallery & Export** - Unified interface for managing and exporting content

## Cross-Modal Nodes

Located in `src/main/workflow/nodes/crossmodal/`, these nodes enable conversion between different content types:

### Available Nodes

#### TextToImageNode
Converts text prompts to images using text-to-image models.

**Inputs:**
- `text` (STRING, required): Text prompt
- `model` (STRING, required): Model to use (e.g., 'stable-diffusion')
- `negative_prompt` (STRING, optional): Negative prompt
- `width`, `height` (INT, optional): Image dimensions
- `steps` (INT, optional): Number of sampling steps
- `cfg_scale` (FLOAT, optional): CFG scale
- `seed` (INT, optional): Random seed

**Outputs:**
- `image` (IMAGE): Generated image

#### ImageToVideoNode
Converts images to videos using image-to-video models.

**Inputs:**
- `image` (IMAGE, required): Input image
- `model` (SELECT, required): Model to use ('animatediff', 'svd', 'runway')
- `duration` (FLOAT, optional): Video duration in seconds
- `fps` (INT, optional): Frames per second
- `motion_bucket_id` (INT, optional): Motion intensity (for SVD)
- `noise_aug_strength` (FLOAT, optional): Noise augmentation strength
- `seed` (INT, optional): Random seed

**Outputs:**
- `video` (VIDEO): Generated video

#### TextToSpeechNode
Converts text to speech audio.

**Inputs:**
- `text` (STRING, required): Text to convert
- `voice` (STRING, required): Voice to use
- `model` (SELECT, optional): TTS model ('bark', 'elevenlabs', 'openai-tts', 'google-tts')
- `language` (STRING, optional): Language code
- `speed` (FLOAT, optional): Speech speed
- `emotion` (SELECT, optional): Emotion ('neutral', 'happy', 'sad', 'angry', 'excited')

**Outputs:**
- `audio` (AUDIO): Generated audio

#### ImageToTextNode
Generates text descriptions from images (captioning).

**Inputs:**
- `image` (IMAGE, required): Input image
- `model` (SELECT, optional): Vision model ('blip', 'git', 'llava', 'gpt4v', 'gemini-vision')
- `max_length` (INT, optional): Maximum caption length
- `detail_level` (SELECT, optional): Detail level ('low', 'medium', 'high')

**Outputs:**
- `caption` (STRING): Generated caption

#### VideoToFramesNode
Extracts individual frames from video.

**Inputs:**
- `video` (VIDEO, required): Input video
- `frame_rate` (INT, optional): Frames to extract per second
- `start_time` (FLOAT, optional): Start time in seconds
- `end_time` (FLOAT, optional): End time in seconds
- `max_frames` (INT, optional): Maximum number of frames

**Outputs:**
- `frames` (IMAGE): Extracted frames
- `frame_count` (INT): Number of frames extracted

#### AudioToTextNode
Transcribes audio to text.

**Inputs:**
- `audio` (AUDIO, required): Input audio
- `model` (SELECT, optional): Speech recognition model ('whisper', 'whisper-large', 'google-stt', 'azure-stt')
- `language` (STRING, optional): Language code or 'auto'
- `task` (SELECT, optional): Task type ('transcribe', 'translate')
- `timestamp` (BOOLEAN, optional): Include timestamps

**Outputs:**
- `text` (STRING): Transcribed text

## Data Format Converter

The `DataFormatConverter` class provides automatic format conversion between node types.

### Features

- **Automatic Type Conversion**: Converts between compatible types (STRING ↔ INT ↔ FLOAT, IMAGE → MASK, etc.)
- **Data Validation**: Validates data against type specifications
- **Format Optimization**: Optimizes data for transfer (resize images, reduce frame rates, etc.)
- **Multi-Step Conversion**: Finds conversion paths through intermediate types

### Usage

```javascript
const DataFormatConverter = require('./DataFormatConverter');

const converter = new DataFormatConverter();

// Convert string to integer
const num = converter.convert('42', 'STRING', 'INT'); // 42

// Validate image data
const validation = converter.validate(imageData, 'IMAGE');
if (!validation.valid) {
  console.error('Invalid image:', validation.errors);
}

// Optimize image for transfer
const optimized = converter.optimize(largeImage, 'IMAGE', {
  maxWidth: 2048,
  maxHeight: 2048,
});

// Register custom converter
converter.registerConverter('CUSTOM_A', 'CUSTOM_B', (data) => {
  // Custom conversion logic
  return convertedData;
});
```

### Built-in Conversions

- STRING ↔ INT
- STRING ↔ FLOAT
- STRING ↔ BOOLEAN
- INT ↔ FLOAT
- IMAGE → MASK
- VIDEO → IMAGE (first frame)
- IMAGE[] → VIDEO

## Cross-Modal Resource Manager

The `CrossModalResourceManager` manages resources across different model types.

### Features

- **Intelligent Resource Allocation**: Allocates VRAM and RAM based on model requirements
- **Automatic Model Unloading**: Unloads least recently used models when limits are reached
- **Execution Scheduling**: Schedules executions with priority-based queuing
- **Progress Tracking**: Tracks progress for multi-stage workflows
- **Resource Monitoring**: Real-time monitoring of VRAM and RAM usage

### Usage

```javascript
const CrossModalResourceManager = require('./CrossModalResourceManager');

const resourceManager = new CrossModalResourceManager({
  hardwareUtils,
  modelRegistry,
  maxVRAM: 8192, // MB
  maxRAM: 16384, // MB
  maxConcurrentModels: 3,
  maxConcurrentExecutions: 2,
});

// Request resources for a model
const allocated = await resourceManager.requestResources('model-id', 'image');

// Schedule execution
await resourceManager.scheduleExecution('exec-id', 'video', {
  priority: 2,
  stages: ['load', 'process', 'save'],
});

// Update progress
resourceManager.updateProgress('exec-id', 50, { stage: 1 });

// Complete execution
await resourceManager.completeExecution('exec-id');

// Get statistics
const stats = await resourceManager.getStatistics();
console.log('VRAM usage:', stats.resources.vram.percentage + '%');
```

### Resource Estimates

Default VRAM/RAM estimates per model type:

- **Text**: 2GB VRAM, 4GB RAM
- **Image**: 4GB VRAM, 8GB RAM
- **Video**: 6GB VRAM, 12GB RAM
- **Audio**: 1GB VRAM, 2GB RAM

## Multi-Modal Gallery & Export

### MultiModalGallery Component

React component for displaying and managing multi-modal content.

**Features:**
- Filter by content type (image, video, audio, text)
- Search by name, prompt, or tags
- Sort by date, name, type, or size
- Grid and list view modes
- Batch selection and operations
- Export, share, and delete functionality

**Usage:**

```jsx
import MultiModalGallery from './components/MultiModalGallery';

<MultiModalGallery
  items={items}
  onExport={(items) => exportService.exportItems(items)}
  onDelete={(items) => deleteItems(items)}
  onShare={(items) => shareItems(items)}
/>
```

### MultiModalExportService

Service for exporting multi-modal content with metadata and dependencies.

**Features:**
- Export items organized by type
- Include metadata for each item
- Export workflows and model dependencies
- Create ZIP archives
- Preserve project structure

**Usage:**

```javascript
const MultiModalExportService = require('./services/MultiModalExportService');

const exportService = new MultiModalExportService({
  outputDir: './exports',
  modelRegistry,
  workflowTemplateManager,
});

// Export items
const archivePath = await exportService.exportItems(items, {
  includeWorkflows: true,
  includeModelInfo: true,
  createArchive: true,
});
```

### MultiModalProjectService

Service for organizing multi-modal content into projects.

**Features:**
- Create and manage projects
- Add/remove items from projects
- Reorder project items
- Search projects
- Project statistics

**Usage:**

```javascript
const MultiModalProjectService = require('./services/MultiModalProjectService');

const projectService = new MultiModalProjectService({
  projectsDir: './projects',
  database,
});

await projectService.initialize();

// Create project
const project = await projectService.createProject({
  name: 'My Project',
  description: 'A multi-modal project',
  tags: ['demo', 'test'],
});

// Add items
await projectService.addItemToProject(project.id, {
  id: 'item-1',
  type: 'image',
});

// Get project items
const items = await projectService.getProjectItems(project.id);

// Get statistics
const stats = await projectService.getProjectStatistics(project.id);
```

## Example Workflows

### Text-to-Video Pipeline

```json
{
  "1": {
    "class_type": "TextToImageNode",
    "inputs": {
      "text": "A beautiful sunset over mountains",
      "model": "stable-diffusion-xl",
      "width": 1024,
      "height": 576
    }
  },
  "2": {
    "class_type": "ImageToVideoNode",
    "inputs": {
      "image": ["1", 0],
      "model": "svd",
      "duration": 3.0,
      "fps": 24
    }
  },
  "3": {
    "class_type": "SaveVideo",
    "inputs": {
      "video": ["2", 0],
      "filename_prefix": "text_to_video"
    }
  }
}
```

### Image Captioning and TTS

```json
{
  "1": {
    "class_type": "LoadImage",
    "inputs": {
      "image_path": "input.jpg"
    }
  },
  "2": {
    "class_type": "ImageToTextNode",
    "inputs": {
      "image": ["1", 0],
      "model": "blip",
      "detail_level": "high"
    }
  },
  "3": {
    "class_type": "TextToSpeechNode",
    "inputs": {
      "text": ["2", 0],
      "voice": "default",
      "model": "bark"
    }
  },
  "4": {
    "class_type": "SaveAudio",
    "inputs": {
      "audio": ["3", 0],
      "filename_prefix": "image_caption_audio"
    }
  }
}
```

### Video Analysis Pipeline

```json
{
  "1": {
    "class_type": "LoadVideo",
    "inputs": {
      "video_path": "input.mp4"
    }
  },
  "2": {
    "class_type": "VideoToFramesNode",
    "inputs": {
      "video": ["1", 0],
      "frame_rate": 1,
      "max_frames": 10
    }
  },
  "3": {
    "class_type": "ImageToTextNode",
    "inputs": {
      "image": ["2", 0],
      "model": "llava",
      "detail_level": "high"
    }
  }
}
```

## Integration with WorkflowExecutor

The cross-modal system is integrated into the `WorkflowExecutor`:

1. **Automatic Format Conversion**: When connecting nodes with incompatible types, the executor automatically attempts conversion
2. **Resource Management**: The executor uses `CrossModalResourceManager` for intelligent resource allocation
3. **Progress Tracking**: Multi-stage cross-modal workflows report detailed progress

## Best Practices

1. **Resource Management**:
   - Monitor VRAM usage when using multiple models
   - Unload models when not needed
   - Use resource manager to schedule heavy operations

2. **Format Conversion**:
   - Validate data before conversion
   - Optimize large files before transfer
   - Handle conversion errors gracefully

3. **Workflow Design**:
   - Break complex workflows into stages
   - Use caching for intermediate results
   - Consider resource requirements when designing workflows

4. **Project Organization**:
   - Use projects to organize related content
   - Tag items for easy searching
   - Export projects with all dependencies

## Troubleshooting

### Insufficient Resources

If you encounter resource errors:
- Check VRAM usage with resource manager
- Reduce concurrent executions
- Use smaller models or lower resolutions
- Enable automatic model unloading

### Conversion Errors

If format conversion fails:
- Check if conversion path exists
- Validate source data format
- Register custom converter if needed
- Check for data corruption

### Performance Issues

To improve performance:
- Enable caching in WorkflowExecutor
- Optimize images/videos before processing
- Use appropriate model sizes
- Reduce concurrent operations

## Future Enhancements

- Support for more model types (3D, code, etc.)
- Advanced conversion options (style transfer, etc.)
- Cloud GPU integration for resource-intensive operations
- Real-time preview for cross-modal conversions
- Batch processing optimization

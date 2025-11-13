# ModelManager Frontend Integration Guide

## Overview

The ModelManager is now fully integrated with the frontend through IPC handlers and provides a comprehensive API for model management in the UI.

## Architecture

```
Frontend (Renderer Process)
    ↓
modelManagerAPI.js (IPC wrapper)
    ↓
IPC Communication
    ↓
modelManagerHandlers.js (Main Process)
    ↓
ModelManager.js (Core Logic)
```

## Setup

The ModelManager handlers are automatically registered when the application starts. No additional setup is required.

## Usage

### Option 1: Direct API Usage (JavaScript/TypeScript)

```javascript
const modelManagerAPI = require('./api/modelManagerAPI');

// Get all models
const models = await modelManagerAPI.getAllModels();

// Search models
const results = await modelManagerAPI.searchModels('anime', {
  types: ['checkpoints'],
  formats: ['safetensors']
});

// Download a model
await modelManagerAPI.downloadModel('https://example.com/model.safetensors', {
  filename: 'my-model.safetensors',
  type: 'checkpoints'
});

// Listen to events
modelManagerAPI.on('download-progress', (info) => {
  console.log(`Progress: ${info.progress}%`);
});
```

### Option 2: React Hooks (Recommended for React Components)

```jsx
import { useModels, useModelSearch, useModelDownloads } from './hooks/useModelManager';

function ModelBrowser() {
  // Get all models with auto-reload on scan
  const { models, loading, error, reload } = useModels();
  
  // Search functionality
  const { results, search } = useModelSearch();
  
  // Download management
  const { downloads, downloadModel, cancelDownload } = useModelDownloads();
  
  return (
    <div>
      <h1>Models ({models.length})</h1>
      
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      
      <button onClick={reload}>Refresh</button>
      
      <input 
        type="text" 
        onChange={(e) => search(e.target.value)}
        placeholder="Search models..."
      />
      
      <ul>
        {models.map(model => (
          <li key={model.id}>
            {model.displayName} - {model.sizeFormatted}
          </li>
        ))}
      </ul>
      
      <h2>Active Downloads</h2>
      <ul>
        {downloads.map(download => (
          <li key={download.id}>
            {download.filename} - {download.progress}%
            <button onClick={() => cancelDownload(download.id)}>Cancel</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## Available Hooks

### useModels(options)
Get all models or models by type with auto-reload on scan completion.

```jsx
const { models, loading, error, reload } = useModels({ 
  type: 'checkpoints',  // Optional: filter by type
  autoScan: true        // Optional: auto-scan on mount
});
```

### useModelSearch()
Search and filter models.

```jsx
const { results, loading, error, search, filter } = useModelSearch();

// Search by text
await search('anime', { types: ['checkpoints'] });

// Filter by criteria
await filter({ formats: ['safetensors'], baseModels: ['SDXL'] });
```

### useModelDownloads()
Manage model downloads.

```jsx
const { 
  downloads, 
  statistics, 
  downloadModel, 
  cancelDownload, 
  pauseDownload, 
  resumeDownload 
} = useModelDownloads();

// Start download
await downloadModel('https://example.com/model.safetensors', {
  filename: 'model.safetensors',
  type: 'checkpoints'
});
```

### useModelStatistics()
Get model statistics with auto-reload.

```jsx
const { statistics, loading, reload } = useModelStatistics();

console.log('Total models:', statistics.totalModels);
console.log('Total size:', statistics.totalSizeFormatted);
console.log('By type:', statistics.byType);
```

### useModelTags()
Manage model tags.

```jsx
const { tags, loading, addTag, removeTag } = useModelTags();

// Add tag
await addTag(modelId, 'favorite');

// Remove tag
await removeTag(modelId, 'favorite');
```

### useFavorites()
Manage favorite models.

```jsx
const { favorites, loading, toggleFavorite } = useFavorites();

// Toggle favorite status
await toggleFavorite(modelId);
```

### useScanStatus()
Monitor scan status and trigger scans.

```jsx
const { status, loading, scanModels } = useScanStatus();

console.log('Is scanning:', status.isScanning);
console.log('Last scan:', status.lastScanTime);

// Trigger scan
await scanModels({ types: ['checkpoints'] });
```

## API Reference

### Model Retrieval

```javascript
// Get all models
const models = await modelManagerAPI.getAllModels();

// Get models by type
const checkpoints = await modelManagerAPI.getModelsByType('checkpoints');

// Get model by ID
const model = await modelManagerAPI.getModelById('abc123');

// Get model by path
const model = await modelManagerAPI.getModelByPath('/path/to/model.safetensors');

// Get organized models
const organized = await modelManagerAPI.getModelsOrganized();
// Returns: { checkpoints: [...], loras: [...], ... }

// Get models by base model
const byBaseModel = await modelManagerAPI.getModelsByBaseModel();
// Returns: { 'SDXL': [...], 'SD 1.5': [...], ... }

// Get models by format
const byFormat = await modelManagerAPI.getModelsByFormat();
// Returns: { 'safetensors': [...], 'ckpt': [...], ... }
```

### Scanning

```javascript
// Scan all models
const models = await modelManagerAPI.scanModels();

// Scan specific types
const checkpoints = await modelManagerAPI.scanModels({ 
  types: ['checkpoints', 'loras'] 
});

// Force rescan
const models = await modelManagerAPI.scanModels({ force: true });

// Get scan status
const status = await modelManagerAPI.getScanStatus();
console.log('Is scanning:', status.isScanning);
console.log('Last scan:', status.lastScanTime);
```

### Search and Filter

```javascript
// Simple search
const results = await modelManagerAPI.searchModels('anime');

// Advanced search
const results = await modelManagerAPI.searchModels('landscape', {
  types: ['checkpoints'],
  formats: ['safetensors'],
  baseModels: ['SDXL'],
  tags: ['realistic'],
  minSize: 1024 * 1024 * 1024,  // 1GB
  maxSize: 10 * 1024 * 1024 * 1024,  // 10GB
  caseSensitive: false
});

// Filter without text search
const filtered = await modelManagerAPI.filterModels({
  types: ['checkpoints'],
  formats: ['safetensors']
});

// Sort models
const sorted = await modelManagerAPI.sortModels(models, 'size', 'desc');

// Get search options
const options = await modelManagerAPI.getSearchOptions();
console.log('Available types:', options.types);
console.log('Available formats:', options.formats);
console.log('Available base models:', options.baseModels);
console.log('Available tags:', options.tags);
```

### Tag Management

```javascript
// Get all tags
const tags = await modelManagerAPI.getAllTags();

// Get models by tag
const animeModels = await modelManagerAPI.getModelsByTag('anime');

// Add tag
await modelManagerAPI.addTag(modelId, 'favorite');

// Remove tag
await modelManagerAPI.removeTag(modelId, 'favorite');
```

### Favorites and Usage

```javascript
// Toggle favorite
const isFavorite = await modelManagerAPI.toggleFavorite(modelId);

// Get favorites
const favorites = await modelManagerAPI.getFavoriteModels();

// Mark as used
await modelManagerAPI.markModelAsUsed(modelId);

// Get recently used
const recent = await modelManagerAPI.getRecentlyUsedModels(10);

// Get recommendations
const recommendations = await modelManagerAPI.getRecommendedModels(baseModelId, 5);
```

### Metadata Management

```javascript
// Update metadata
await modelManagerAPI.updateModelMetadata(modelId, {
  description: 'A great model for landscapes',
  author: 'John Doe',
  license: 'MIT',
  triggerWords: ['landscape', 'nature']
});
```

### Preview Management

```javascript
// Extract preview
const preview = await modelManagerAPI.extractPreview(modelId);
console.log('Preview:', preview.preview);  // Buffer
console.log('Thumbnail:', preview.thumbnail);  // Buffer
console.log('Cached:', preview.cached);

// Get cache size
const cacheSize = await modelManagerAPI.getPreviewCacheSize();
console.log('Cache size:', cacheSize.sizeFormatted);

// Clear cache
await modelManagerAPI.clearPreviewCache();  // Clear all
await modelManagerAPI.clearPreviewCache(modelId);  // Clear specific
```

### Path Configuration

```javascript
// Get paths
const paths = await modelManagerAPI.getModelPaths();
console.log('Checkpoint paths:', paths.checkpoints);

// Add path
await modelManagerAPI.addModelPath('checkpoints', '/custom/path');

// Remove path
await modelManagerAPI.removeModelPath('checkpoints', '/custom/path');
```

### Download Management

```javascript
// Download model
const result = await modelManagerAPI.downloadModel(
  'https://example.com/model.safetensors',
  {
    filename: 'my-model.safetensors',
    type: 'checkpoints',
    resumable: true
  }
);

// Get active downloads
const downloads = await modelManagerAPI.getActiveDownloads();

// Get specific download
const download = await modelManagerAPI.getDownload(downloadId);

// Cancel download
await modelManagerAPI.cancelDownload(downloadId);

// Pause download
await modelManagerAPI.pauseDownload(downloadId);

// Resume download
await modelManagerAPI.resumeDownload(downloadId);

// Get statistics
const stats = await modelManagerAPI.getDownloadStatistics();
console.log('Active downloads:', stats.active);
console.log('Average speed:', stats.averageSpeed);
```

### Statistics

```javascript
// Get statistics
const stats = await modelManagerAPI.getStatistics();
console.log('Total models:', stats.totalModels);
console.log('Total size:', stats.totalSizeFormatted);
console.log('By type:', stats.byType);
console.log('By format:', stats.byFormat);
console.log('By base model:', stats.byBaseModel);
```

## Events

Listen to ModelManager events for real-time updates:

```javascript
// Initialization
modelManagerAPI.on('initialized', () => {
  console.log('ModelManager initialized');
});

// Configuration
modelManagerAPI.on('config-loaded', (paths) => {
  console.log('Configuration loaded');
});

modelManagerAPI.on('path-added', ({ type, path }) => {
  console.log(`Path added: ${type} -> ${path}`);
});

// Scanning
modelManagerAPI.on('scan-started', () => {
  console.log('Scan started');
});

modelManagerAPI.on('scan-completed', ({ models, stats }) => {
  console.log(`Scan completed: ${models.length} models`);
});

// Downloads
modelManagerAPI.on('download-started', (info) => {
  console.log(`Download started: ${info.filename}`);
});

modelManagerAPI.on('download-progress', (info) => {
  console.log(`Progress: ${info.progress}%`);
});

modelManagerAPI.on('download-completed', (info) => {
  console.log(`Download completed: ${info.filename}`);
});

// Tags and favorites
modelManagerAPI.on('tag-added', ({ modelId, tag }) => {
  console.log(`Tag added: ${tag}`);
});

modelManagerAPI.on('favorite-toggled', ({ modelId, favorite }) => {
  console.log(`Favorite: ${favorite}`);
});
```

## Example Components

### Model Card Component

```jsx
import React from 'react';
import modelManagerAPI from './api/modelManagerAPI';

function ModelCard({ model }) {
  const [isFavorite, setIsFavorite] = React.useState(model.metadata.favorite);
  
  const handleToggleFavorite = async () => {
    const newStatus = await modelManagerAPI.toggleFavorite(model.id);
    setIsFavorite(newStatus);
  };
  
  const handleAddTag = async (tag) => {
    await modelManagerAPI.addTag(model.id, tag);
  };
  
  return (
    <div className="model-card">
      <h3>{model.displayName}</h3>
      <p>Type: {model.type}</p>
      <p>Size: {model.sizeFormatted}</p>
      <p>Base Model: {model.metadata.baseModel}</p>
      <p>VRAM: {model.performance.vramUsage} GB</p>
      
      <div className="tags">
        {model.metadata.tags.map(tag => (
          <span key={tag} className="tag">{tag}</span>
        ))}
      </div>
      
      <button onClick={handleToggleFavorite}>
        {isFavorite ? '★' : '☆'} Favorite
      </button>
    </div>
  );
}
```

### Download Manager Component

```jsx
import React from 'react';
import { useModelDownloads } from './hooks/useModelManager';

function DownloadManager() {
  const { downloads, statistics, downloadModel, cancelDownload } = useModelDownloads();
  const [url, setUrl] = React.useState('');
  
  const handleDownload = async () => {
    await downloadModel(url, {
      type: 'checkpoints'
    });
    setUrl('');
  };
  
  return (
    <div className="download-manager">
      <h2>Download Models</h2>
      
      <div className="download-form">
        <input 
          type="text" 
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter model URL..."
        />
        <button onClick={handleDownload}>Download</button>
      </div>
      
      <div className="statistics">
        <p>Active Downloads: {statistics?.active || 0}</p>
        <p>Average Speed: {statistics?.averageSpeed || 0} B/s</p>
      </div>
      
      <div className="downloads-list">
        {downloads.map(download => (
          <div key={download.id} className="download-item">
            <p>{download.filename}</p>
            <progress value={download.progress} max="100" />
            <span>{download.progress}%</span>
            <button onClick={() => cancelDownload(download.id)}>Cancel</button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

## Best Practices

1. **Use React Hooks**: For React components, use the provided hooks for automatic state management and event handling
2. **Handle Loading States**: Always handle loading and error states in your UI
3. **Listen to Events**: Subscribe to relevant events for real-time updates
4. **Cleanup**: Remove event listeners when components unmount
5. **Error Handling**: Wrap API calls in try-catch blocks
6. **Debounce Search**: Debounce search input to avoid excessive API calls
7. **Cache Results**: Cache search results when appropriate
8. **Show Progress**: Always show download progress to users

## Migration from Old API

If you're using the old `ModelRegistry` API, here's how to migrate:

```javascript
// Old API
const models = await ipcRenderer.invoke('model:getAll');

// New API
const models = await modelManagerAPI.getAllModels();

// Old API
await ipcRenderer.invoke('model:scan');

// New API
await modelManagerAPI.scanModels();

// Old API
ipcRenderer.on('model:downloadProgress', (event, progress) => {
  console.log(progress);
});

// New API
modelManagerAPI.on('download-progress', (info) => {
  console.log(info);
});
```

## Troubleshooting

### Models not loading
- Check if ModelManager is initialized: `await modelManagerAPI.getScanStatus()`
- Trigger a manual scan: `await modelManagerAPI.scanModels()`

### Events not firing
- Make sure you're listening to the correct event name
- Check that event listeners are set up before the event occurs
- Verify that the main process handlers are registered

### Downloads failing
- Check network connectivity
- Verify the URL is valid
- Check disk space
- Look at console for error messages

## Performance Tips

1. **Lazy Load Previews**: Only extract previews when needed
2. **Paginate Results**: Don't render all models at once
3. **Virtual Scrolling**: Use virtual scrolling for large lists
4. **Debounce Search**: Wait for user to stop typing before searching
5. **Cache Aggressively**: Cache search results and statistics

## Support

For issues or questions:
1. Check the console for error messages
2. Review the ModelManager logs
3. Check the implementation in `src/main/models/ModelManager.js`
4. Review IPC handlers in `src/main/ipc/modelManagerHandlers.js`

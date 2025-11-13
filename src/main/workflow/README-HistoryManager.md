# HistoryManager

Comprehensive workflow execution history management system for PromptForge ComfyUI integration.

## Overview

The HistoryManager provides persistent storage and management of workflow execution history using SQLite. It tracks all workflow executions with complete metadata, including workflow JSON, execution parameters, results, thumbnails, and resource usage.

## Features

### Core Functionality (Requirement 18.1)
- **SQLite Database Storage**: Persistent history storage with WAL mode for better concurrency
- **Automatic History Creation**: Captures workflow executions on completion
- **Comprehensive Metadata**: Stores workflow JSON, parameters, results, thumbnails, and resource usage
- **Statistics Tracking**: Real-time statistics on executions (completed, failed, cancelled)

### History Retrieval (Requirement 18.2)
- **Filtered Queries**: Filter by status, date range, client ID
- **Pagination Support**: Efficient retrieval with limit/offset
- **Sorting Options**: Sort by queued time, completion time, execution time, or status
- **Single Item Retrieval**: Get complete history item with all metadata

### Metadata Management (Requirement 18.3)
- **Workflow JSON Storage**: Complete workflow definition with each history item
- **Execution Parameters**: Store and retrieve execution parameters
- **Results Storage**: Capture node execution results
- **Thumbnail Generation**: Store preview thumbnails from outputs
- **Resource Usage Tracking**: Track VRAM, RAM usage (current and peak)

### History Operations (Requirement 18.4, 18.6)
- **Load to Editor**: Restore workflow from history to editor
- **Item Deletion**: Delete single or multiple history items
- **Bulk Clearing**: Clear history with filters (status, date, keep recent N)
- **Export/Import**: Export history to JSON and import back

### Search Functionality (Requirement 18.5)
- **Full-Text Search**: Search across prompt IDs, workflow JSON, and error messages
- **Filtered Search**: Combine search with status filters
- **Pagination**: Efficient search result pagination

## Database Schema

### Tables

#### history
Main history table storing workflow execution records.

```sql
CREATE TABLE history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_id TEXT NOT NULL UNIQUE,
  workflow_json TEXT NOT NULL,
  status TEXT NOT NULL,
  queued_at INTEGER NOT NULL,
  started_at INTEGER,
  completed_at INTEGER,
  execution_time INTEGER,
  error TEXT,
  error_stack TEXT,
  client_id TEXT,
  priority INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
)
```

#### history_parameters
Stores execution parameters as key-value pairs.

```sql
CREATE TABLE history_parameters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  history_id INTEGER NOT NULL,
  parameter_key TEXT NOT NULL,
  parameter_value TEXT,
  FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
)
```

#### history_results
Stores node execution results.

```sql
CREATE TABLE history_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  history_id INTEGER NOT NULL,
  node_id TEXT NOT NULL,
  node_class TEXT NOT NULL,
  output_type TEXT,
  output_data TEXT,
  FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
)
```

#### history_thumbnails
Stores preview thumbnails.

```sql
CREATE TABLE history_thumbnails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  history_id INTEGER NOT NULL,
  thumbnail_data TEXT NOT NULL,
  mime_type TEXT DEFAULT 'image/png',
  width INTEGER,
  height INTEGER,
  FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
)
```

#### history_resources
Stores resource usage metrics.

```sql
CREATE TABLE history_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  history_id INTEGER NOT NULL,
  vram_used INTEGER,
  ram_used INTEGER,
  peak_vram INTEGER,
  peak_ram INTEGER,
  FOREIGN KEY (history_id) REFERENCES history(id) ON DELETE CASCADE
)
```

## Usage

### Initialization

```javascript
const HistoryManager = require('./src/main/workflow/HistoryManager');

const historyManager = new HistoryManager({
  dbPath: '/path/to/history.db',  // Optional, defaults to userData/workflow-history.db
  maxHistorySize: 10000,           // Maximum number of history items
  autoCleanup: true,               // Auto-cleanup when threshold reached
  cleanupThreshold: 0.9            // Clean when 90% full
});

await historyManager.initialize();
```

### Adding History Items

```javascript
const executionData = {
  prompt_id: 'unique-prompt-id',
  workflow: { /* ComfyUI workflow JSON */ },
  status: 'completed',  // 'completed', 'failed', 'cancelled'
  queuedAt: Date.now(),
  startedAt: Date.now(),
  completedAt: Date.now(),
  error: null,
  errorStack: null,
  results: { /* node outputs */ },
  options: {
    client_id: 'client-123',
    priority: 1,
    extra_data: {
      seed: 12345,
      steps: 30
    },
    resourceUsage: {
      vramUsed: 4096,
      ramUsed: 8192,
      peakVram: 5120,
      peakRam: 10240
    }
  }
};

const historyId = await historyManager.addHistoryItem(executionData);
```

### Retrieving History

```javascript
// Get recent history with filtering
const history = await historyManager.getHistory({
  limit: 50,
  offset: 0,
  status: 'completed',
  startDate: Date.now() - 86400000,  // Last 24 hours
  endDate: Date.now(),
  clientId: 'client-123',
  sortBy: 'completed_at',
  sortOrder: 'DESC'
});

// Get single item
const item = await historyManager.getHistoryItem('prompt-id');

// Get complete item with all metadata
const completeItem = await historyManager.getCompleteHistoryItem('prompt-id');
```

### Searching History

```javascript
const results = await historyManager.searchHistory('landscape', {
  limit: 50,
  offset: 0,
  status: 'completed'
});
```

### Managing Thumbnails

```javascript
// Add thumbnail
await historyManager.addThumbnail('prompt-id', base64ImageData, {
  mimeType: 'image/png',
  width: 256,
  height: 256
});

// Generate from outputs
await historyManager.generateThumbnailFromOutputs('prompt-id', outputImages);
```

### Loading to Editor

```javascript
const editorData = await historyManager.loadToEditor('prompt-id');
// Returns: { workflow, parameters, metadata }
```

### Deleting History

```javascript
// Delete single item
await historyManager.deleteHistoryItem('prompt-id');

// Delete multiple items
await historyManager.deleteHistoryItems(['id1', 'id2', 'id3']);

// Clear with filters
await historyManager.clearHistory({
  status: 'failed',           // Clear only failed items
  olderThan: Date.now() - 86400000,  // Older than 24 hours
  keepRecent: 100             // Keep 100 most recent
});
```

### Exporting and Importing

```javascript
// Export single item
const exportedItem = await historyManager.exportHistoryItem('prompt-id');

// Export all history
const exportedHistory = await historyManager.exportHistory();

// Export with filters
const filteredExport = await historyManager.exportHistory(null, {
  limit: 100,
  status: 'completed',
  startDate: Date.now() - 86400000
});

// Import history
const result = await historyManager.importHistory(exportedData);
// Returns: { success, imported, skipped, errors }
```

### Statistics

```javascript
const stats = historyManager.getStatistics();
// Returns:
// {
//   totalItems: 1000,
//   totalCompleted: 850,
//   totalFailed: 100,
//   totalCancelled: 50,
//   averageExecutionTime: 45000,
//   totalExecutionTime: 38250000
// }

// Get count with filters
const count = await historyManager.getHistoryCount({
  status: 'completed',
  startDate: Date.now() - 86400000
});
```

### Optimization

```javascript
// Optimize database (ANALYZE, VACUUM, WAL checkpoint)
await historyManager.optimize();
```

## Events

The HistoryManager extends EventEmitter and emits the following events:

- `initialized`: Database initialized
- `item-added`: History item added
- `thumbnail-added`: Thumbnail added to item
- `metadata-updated`: Item metadata updated
- `resource-usage-updated`: Resource usage updated
- `item-deleted`: Single item deleted
- `items-deleted`: Multiple items deleted
- `history-cleared`: History cleared
- `item-exported`: Item exported
- `history-exported`: History exported
- `history-imported`: History imported
- `load-to-editor`: Workflow loaded to editor
- `database-optimized`: Database optimized

### Event Usage

```javascript
historyManager.on('item-added', (data) => {
  console.log(`History item added: ${data.prompt_id}`);
});

historyManager.on('history-cleared', (data) => {
  console.log(`Cleared ${data.count} items`);
});
```

## Integration with QueueManager

The HistoryManager is designed to work seamlessly with QueueManager:

```javascript
// In QueueManager, after execution completes:
queueManager.on('execution-completed', async (data) => {
  const execution = queueManager.getQueueItem(data.prompt_id);
  
  await historyManager.addHistoryItem({
    prompt_id: execution.prompt_id,
    workflow: execution.workflow,
    status: 'completed',
    queuedAt: execution.queuedAt,
    startedAt: execution.startedAt,
    completedAt: execution.completedAt,
    results: data.results,
    options: execution.options
  });
  
  // Add thumbnail if available
  if (data.results.images && data.results.images.length > 0) {
    await historyManager.generateThumbnailFromOutputs(
      execution.prompt_id,
      data.results.images
    );
  }
});
```

## Performance Considerations

### Indexing
The database includes indexes on frequently queried columns:
- `prompt_id` (unique)
- `status`
- `queued_at` (descending)
- `completed_at` (descending)
- `client_id`

### Auto-Cleanup
When `autoCleanup` is enabled, the manager automatically removes old items when the history size reaches the threshold:
- Default threshold: 90% of `maxHistorySize`
- Removes oldest 10% of items
- Triggered after each `addHistoryItem()`

### WAL Mode
The database uses Write-Ahead Logging (WAL) mode for:
- Better concurrency
- Faster writes
- Reduced lock contention

### Optimization
Regular optimization recommended:
```javascript
// Run periodically (e.g., daily)
await historyManager.optimize();
```

## Error Handling

All async methods throw errors that should be caught:

```javascript
try {
  await historyManager.addHistoryItem(data);
} catch (error) {
  console.error('Failed to add history item:', error);
  // Handle error appropriately
}
```

## Testing

Unit tests are available in `src/main/workflow/__tests__/HistoryManager.test.js`.

Run tests:
```bash
npm test -- HistoryManager.test.js
```

## Requirements Coverage

- ✅ **18.1**: History storage (SQLite database) - `initialize()`, `addHistoryItem()`
- ✅ **18.2**: History retrieval with filtering - `getHistory()`, `getHistoryItem()`
- ✅ **18.3**: Metadata management - `addThumbnail()`, `updateMetadata()`, `updateResourceUsage()`
- ✅ **18.4**: Load to Editor functionality - `loadToEditor()`
- ✅ **18.5**: History search functionality - `searchHistory()`
- ✅ **18.6**: History operations - `deleteHistoryItem()`, `clearHistory()`, `exportHistory()`, `importHistory()`

## License

Part of PromptForge project.

# Workflow Template System

The Workflow Template System provides comprehensive management for ComfyUI-compatible workflow templates, including versioning, sharing, optimization, and analytics.

## Features

### 1. Template Management
- **Save/Load**: Save workflows as reusable templates with metadata
- **Categorization**: Organize templates by category (txt2img, img2img, inpainting, etc.)
- **Tagging**: Add multiple tags for easy discovery
- **Search**: Full-text search across template names and descriptions
- **Favorites**: Mark frequently used templates as favorites

### 2. Version Control
- **Version History**: Track all versions of a template
- **Changelog**: Document changes between versions
- **Version Comparison**: Visual diff between any two versions
- **Version Loading**: Load any specific version of a template

### 3. Template Sharing
- **Export**: Export templates as portable JSON packages
- **Import**: Import templates from other users
- **Community Integration**: Mark templates as community-shared
- **Metadata Embedding**: Include author, description, requirements in exports

### 4. Compatibility Checking
- **Model Requirements**: Automatically extract required models from workflows
- **Availability Check**: Verify all required models are installed
- **Missing Models**: List models that need to be downloaded
- **Compatibility Report**: Detailed compatibility analysis

### 5. Workflow Optimization
- **Redundant Node Removal**: Remove nodes that don't contribute to output
- **Node Consolidation**: Merge identical nodes to reduce complexity
- **Connection Optimization**: Suggest reroute nodes for better organization
- **Auto-Layout**: Automatically position nodes in hierarchical layout
- **Performance Suggestions**: Analyze workflows for optimization opportunities

### 6. Analytics & Tracking
- **Usage Tracking**: Count how many times each template is used
- **Event Logging**: Track all template-related events
- **Analytics Queries**: Query analytics by event type and date range
- **Popular Templates**: Sort by usage count to find most popular

### 7. Backup & Restore
- **Full Backup**: Export all templates to a single backup file
- **Selective Restore**: Import specific templates from backup
- **Cloud Sync Ready**: Backup format suitable for cloud storage
- **Migration Support**: Easy migration between installations

## API Reference

### Template Management

#### Save Template
```javascript
const result = workflowService.saveTemplate(workflow, {
  name: 'My Workflow',
  description: 'A custom workflow for...',
  author: 'Your Name',
  category: 'txt2img',
  tags: ['anime', 'portrait'],
  version: '1.0.0',
  thumbnail: '/path/to/image.png', // Optional
});
// Returns: { id, name, version, path }
```

#### Load Template
```javascript
const template = workflowService.loadTemplate(templateId, version);
// Returns: { id, name, workflow, compatibility, ... }
```

#### Get All Templates
```javascript
const templates = workflowService.getTemplates({
  category: 'txt2img',
  tags: ['anime'],
  search: 'portrait',
  sortBy: 'usage_count',
  sortOrder: 'DESC',
  limit: 50,
  offset: 0,
  isFavorite: true,
});
```

#### Delete Template
```javascript
const deleted = workflowService.deleteTemplate(templateId);
```

### Versioning

#### Get Versions
```javascript
const versions = workflowService.getTemplateVersions(templateId);
// Returns: [{ version, workflow_path, changelog, created_at }, ...]
```

#### Compare Versions
```javascript
const diff = workflowService.compareTemplateVersions(templateId, '1.0.0', '2.0.0');
// Returns: { added: [], removed: [], modified: [], unchanged: [] }
```

### Metadata Management

#### Update Metadata
```javascript
workflowService.updateTemplateMetadata(templateId, {
  name: 'Updated Name',
  description: 'New description',
  tags: ['updated', 'tags'],
});
```

#### Toggle Favorite
```javascript
const isFavorite = workflowService.toggleTemplateFavorite(templateId);
```

#### Generate Thumbnail
```javascript
workflowService.generateTemplateThumbnail(templateId, '/path/to/result.png');
```

### Import/Export

#### Export Template
```javascript
const templatePackage = workflowService.exportTemplate(templateId, version);
// Returns: Complete template package with workflow and metadata
```

#### Import Template
```javascript
const result = workflowService.importTemplate(templatePackage);
// Returns: { id, name, version, path }
```

### Backup/Restore

#### Backup All Templates
```javascript
const backupInfo = workflowService.backupTemplates('/path/to/backup.json');
// Returns: { count, path, size }
```

#### Restore Templates
```javascript
const restoreInfo = workflowService.restoreTemplates('/path/to/backup.json');
// Returns: { imported, failed, errors }
```

### Workflow Optimization

#### Optimize Workflow
```javascript
const result = workflowService.optimizeWorkflow(workflow, {
  removeRedundant: true,
  consolidateNodes: true,
  optimizeConnections: true,
  autoLayout: false,
});
// Returns: { workflow, suggestions, changes, stats }
```

#### Auto-Layout
```javascript
const layouted = workflowService.autoLayoutWorkflow(workflow);
// Returns: Workflow with updated node positions
```

#### Get Suggestions
```javascript
const suggestions = workflowService.getWorkflowSuggestions(workflow);
// Returns: [{ type, severity, message, ... }, ...]
```

### Analytics

#### Get Template Analytics
```javascript
const analytics = workflowService.getTemplateAnalytics(templateId, {
  eventType: 'loaded',
  startDate: Date.now() - 30 * 24 * 60 * 60 * 1000, // Last 30 days
  endDate: Date.now(),
  limit: 100,
});
```

#### Get Categories
```javascript
const categories = workflowService.getTemplateCategories();
// Returns: [{ category, count }, ...]
```

## REST API Endpoints

### Template Endpoints

- `GET /api/templates` - Get all templates with filters
- `GET /api/templates/categories` - Get template categories
- `GET /api/templates/:id` - Get specific template
- `POST /api/templates` - Save new template
- `PUT /api/templates/:id` - Update template metadata
- `DELETE /api/templates/:id` - Delete template
- `GET /api/templates/:id/versions` - Get template versions
- `GET /api/templates/:id/compare?version1=1.0.0&version2=2.0.0` - Compare versions
- `POST /api/templates/:id/favorite` - Toggle favorite status
- `POST /api/templates/:id/thumbnail` - Generate thumbnail
- `GET /api/templates/:id/analytics` - Get template analytics
- `POST /api/templates/export` - Export template
- `POST /api/templates/import` - Import template
- `POST /api/templates/backup` - Backup all templates
- `POST /api/templates/restore` - Restore from backup

### Optimization Endpoints

- `POST /api/workflow/optimize` - Optimize workflow
- `POST /api/workflow/auto-layout` - Auto-layout workflow
- `POST /api/workflow/suggestions` - Get optimization suggestions

## Database Schema

### Templates Table
```sql
CREATE TABLE templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  author TEXT,
  version TEXT NOT NULL,
  category TEXT,
  tags TEXT,
  thumbnail TEXT,
  workflow_path TEXT NOT NULL,
  model_requirements TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  usage_count INTEGER DEFAULT 0,
  is_favorite INTEGER DEFAULT 0,
  is_community INTEGER DEFAULT 0,
  community_url TEXT,
  rating REAL DEFAULT 0,
  downloads INTEGER DEFAULT 0
);
```

### Template Versions Table
```sql
CREATE TABLE template_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT NOT NULL,
  version TEXT NOT NULL,
  workflow_path TEXT NOT NULL,
  changelog TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (template_id) REFERENCES templates(id)
);
```

### Template Analytics Table
```sql
CREATE TABLE template_analytics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_data TEXT,
  timestamp INTEGER NOT NULL,
  FOREIGN KEY (template_id) REFERENCES templates(id)
);
```

## File Structure

```
workflow-data/
├── templates/
│   ├── {template-id}.json          # Workflow files
│   ├── {template-id}_thumb.png     # Thumbnails
│   └── versions/
│       └── {template-id}_v{version}.json  # Version files
├── workflow-templates.db           # SQLite database
└── execution-history.db            # Execution history
```

## Usage Examples

### Creating a Template Library

```javascript
// Save a basic txt2img template
const txt2imgTemplate = workflowService.saveTemplate(basicWorkflow, {
  name: 'Basic Text-to-Image',
  description: 'Simple SDXL text-to-image workflow',
  category: 'txt2img',
  tags: ['basic', 'sdxl'],
  author: 'System',
  version: '1.0.0',
});

// Save an img2img template
const img2imgTemplate = workflowService.saveTemplate(img2imgWorkflow, {
  name: 'Image-to-Image',
  description: 'Transform existing images',
  category: 'img2img',
  tags: ['basic', 'transform'],
  author: 'System',
  version: '1.0.0',
});

// Save an inpainting template
const inpaintTemplate = workflowService.saveTemplate(inpaintWorkflow, {
  name: 'Inpainting',
  description: 'Fill masked areas in images',
  category: 'inpainting',
  tags: ['basic', 'mask'],
  author: 'System',
  version: '1.0.0',
});
```

### Version Management

```javascript
// Load and modify a template
const template = workflowService.loadTemplate(templateId);
const modifiedWorkflow = { ...template.workflow };

// Modify workflow (e.g., change sampler settings)
modifiedWorkflow['5'].inputs.steps = 30;
modifiedWorkflow['5'].inputs.cfg = 8.0;

// Save as new version
workflowService.saveTemplate(modifiedWorkflow, {
  id: templateId,
  name: template.name,
  version: '1.1.0',
  changelog: 'Increased steps and CFG for better quality',
});

// Compare versions
const diff = workflowService.compareTemplateVersions(templateId, '1.0.0', '1.1.0');
console.log('Modified nodes:', diff.modified);
```

### Template Discovery

```javascript
// Find anime templates
const animeTemplates = workflowService.getTemplates({
  tags: ['anime'],
  sortBy: 'usage_count',
  sortOrder: 'DESC',
});

// Search for portrait workflows
const portraitTemplates = workflowService.getTemplates({
  search: 'portrait',
  category: 'txt2img',
});

// Get favorite templates
const favorites = workflowService.getTemplates({
  isFavorite: true,
  sortBy: 'updated_at',
  sortOrder: 'DESC',
});
```

### Workflow Optimization

```javascript
// Optimize a complex workflow
const result = workflowService.optimizeWorkflow(complexWorkflow, {
  removeRedundant: true,
  consolidateNodes: true,
  optimizeConnections: true,
  autoLayout: true,
});

console.log('Optimization results:');
console.log(`- Removed ${result.stats.nodesRemoved} redundant nodes`);
console.log(`- Reduced connections by ${result.stats.connectionsReduced}`);
console.log(`- Suggestions: ${result.suggestions.length}`);

// Apply optimized workflow
if (result.suggestions.length === 0) {
  // Save optimized version
  workflowService.saveTemplate(result.workflow, {
    id: templateId,
    name: 'Optimized Workflow',
    version: '2.0.0',
    changelog: 'Applied automatic optimization',
  });
}
```

### Community Sharing

```javascript
// Export template for sharing
const templatePackage = workflowService.exportTemplate(templateId);

// Share via file or API
fs.writeFileSync('my-workflow.json', JSON.stringify(templatePackage, null, 2));

// Import shared template
const sharedTemplate = JSON.parse(fs.readFileSync('shared-workflow.json'));
const imported = workflowService.importTemplate(sharedTemplate);

console.log(`Imported template: ${imported.name}`);
```

### Backup Strategy

```javascript
// Daily backup
const backupPath = `/backups/templates-${Date.now()}.json`;
const backup = workflowService.backupTemplates(backupPath);

console.log(`Backed up ${backup.count} templates (${backup.size} bytes)`);

// Restore from backup
const restore = workflowService.restoreTemplates(backupPath);

console.log(`Restored ${restore.imported} templates`);
if (restore.failed > 0) {
  console.error('Failed imports:', restore.errors);
}
```

## Best Practices

1. **Versioning**: Use semantic versioning (major.minor.patch) for templates
2. **Metadata**: Provide detailed descriptions and tags for discoverability
3. **Model Requirements**: Ensure all required models are documented
4. **Thumbnails**: Generate thumbnails from execution results for visual preview
5. **Optimization**: Run optimization before saving complex workflows
6. **Backup**: Regular backups of template library
7. **Categories**: Use consistent category names across templates
8. **Changelog**: Document changes between versions

## Integration with Frontend

The template system integrates seamlessly with the React frontend through the REST API:

```javascript
// React component example
const TemplateLibrary = () => {
  const [templates, setTemplates] = useState([]);
  
  useEffect(() => {
    fetch('/api/templates?category=txt2img')
      .then(res => res.json())
      .then(data => setTemplates(data.templates));
  }, []);
  
  const loadTemplate = async (templateId) => {
    const res = await fetch(`/api/templates/${templateId}`);
    const data = await res.json();
    // Load workflow into editor
    setWorkflow(data.template.workflow);
  };
  
  return (
    <div>
      {templates.map(template => (
        <TemplateCard
          key={template.id}
          template={template}
          onLoad={() => loadTemplate(template.id)}
        />
      ))}
    </div>
  );
};
```

## Performance Considerations

- **Caching**: Template metadata is cached for fast retrieval
- **Lazy Loading**: Workflow JSON is only loaded when needed
- **Indexing**: Database indexes on category, tags, and usage_count
- **Pagination**: Use limit/offset for large template libraries
- **Thumbnails**: Store thumbnails separately for fast preview loading

## Future Enhancements

- Cloud sync for template library
- Community marketplace integration
- Template ratings and reviews
- Automatic thumbnail generation from workflow execution
- Template recommendations based on usage patterns
- Collaborative editing and version control
- Template dependencies and composition
- A/B testing for workflow variations

# Storage and File Structure Convention

## Overview

This document defines the complete storage architecture, file formats, and directory structure for PromptForge. The design prioritizes ComfyUI compatibility while adding enhanced metadata, backup capabilities, and data portability.

---

## Directory Structure

```
PromptForge/                          # Application root
├── models/                           # Model storage
│   ├── checkpoints/                  # Stable Diffusion models
│   │   ├── sd15/                     # SD 1.5 models
│   │   ├── sdxl/                     # SDXL models
│   │   ├── flux/                     # Flux models
│   │   └── custom/                   # Custom checkpoints
│   ├── loras/                        # LoRA files
│   │   ├── character/                # Character LoRAs
│   │   ├── style/                    # Style LoRAs
│   │   └── concept/                  # Concept LoRAs
│   ├── controlnet/                   # ControlNet models
│   │   ├── canny/
│   │   ├── depth/
│   │   ├── openpose/
│   │   └── lineart/
│   ├── vae/                          # VAE models
│   ├── embeddings/                   # Textual inversions
│   ├── upscalers/                    # Upscaling models
│   ├── text/                         # Text generation models
│   │   ├── ollama/                   # Ollama models
│   │   └── huggingface/              # HuggingFace models
│   ├── video/                        # Video generation models
│   │   ├── animatediff/
│   │   └── svd/
│   └── audio/                        # Audio generation models
│       ├── bark/
│       ├── musicgen/
│       └── audioldm/
├── workflows/                        # User workflows
│   ├── templates/                    # Built-in templates
│   ├── community/                    # Community workflows
│   └── user/                         # User-created workflows
├── presets/                          # Style presets
│   ├── builtin/                      # Built-in presets
│   └── custom/                       # User presets
├── cache/                            # Temporary cache
│   ├── models/                       # Model cache
│   ├── thumbnails/                   # Workflow thumbnails
│   └── temp/                         # Temporary files
├── output/                           # Generated content
│   ├── images/                       # Generated images
│   │   └── YYYY-MM-DD/              # Date-based organization
│   ├── videos/                       # Generated videos
│   ├── audio/                        # Generated audio
│   └── text/                         # Generated text
├── logs/                             # Application logs
│   ├── app.log                       # Application log
│   ├── execution.log                 # Workflow execution log
│   └── error.log                     # Error log
├── database/                         # SQLite databases
│   ├── models.db                     # Model registry
│   ├── workflows.db                  # Workflow metadata
│   └── history.db                    # Execution history
└── config/                           # Configuration files
    ├── settings.json                 # Application settings
    ├── api-keys.encrypted            # Encrypted API keys
    └── preferences.json              # User preferences
```

---

## File Formats

### Workflow Format (ComfyUI-Compatible JSON)

```json
{
  "version": "1.0.0",
  "workflow": {
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": "sdxl_base.safetensors"
      }
    },
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "beautiful landscape",
        "clip": ["1", 0]
      }
    }
  },
  "metadata": {
    "id": "wf_abc123",
    "title": "Basic txt2img",
    "description": "Simple text to image workflow",
    "author": "user@example.com",
    "created": "2024-01-15T10:30:00Z",
    "modified": "2024-01-15T12:45:00Z",
    "tags": ["txt2img", "basic", "sdxl"],
    "category": "image-generation",
    "thumbnail": "data:image/png;base64,...",
    "version": "1.0.0",
    "promptforge": {
      "simpleMode": {
        "enabled": true,
        "prompt": "beautiful landscape",
        "style": "photorealistic"
      },
      "requirements": {
        "models": ["sdxl_base.safetensors"],
        "minVRAM": 8192,
        "estimatedTime": 30
      }
    }
  },
  "extra": {
    "ds": {
      "scale": 1.0,
      "offset": [0, 0]
    }
  }
}
```

**Key Features**:
- Core workflow structure matches ComfyUI exactly
- Extended metadata for PromptForge features
- Embedded thumbnail for quick preview
- Model requirements and resource estimates
- Simple mode configuration

### Preset Format (YAML with JSON Schema)

```yaml
# preset.yaml
name: "Photorealistic Portrait"
version: "1.0.0"
category: "portrait"
description: "High-quality photorealistic portrait generation"

# Trigger keywords
triggers:
  - "portrait"
  - "photo"
  - "realistic"
  - "headshot"

# Model configuration
model:
  checkpoint: "realistic-vision-v5.safetensors"
  vae: "vae-ft-mse-840000.safetensors"
  loras:
    - name: "detail-enhancer"
      strength: 0.7
    - name: "skin-texture"
      strength: 0.5

# Generation parameters
parameters:
  sampler: "DPM++ 2M Karras"
  steps: 30
  cfg_scale: 7.5
  resolution:
    width: 768
    height: 1024
  hires_fix:
    enabled: true
    upscaler: "4x-UltraSharp"
    denoise: 0.4

# Prompt templates
prompts:
  positive: |
    {prompt}, professional photography, studio lighting,
    high detail, sharp focus, 8k uhd, dslr
  negative: |
    blurry, low quality, distorted, deformed,
    cartoon, anime, illustration

# Metadata
metadata:
  author: "PromptForge Team"
  license: "MIT"
  tags: ["portrait", "realistic", "photography"]
```

**JSON Schema for Validation**:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["name", "version", "category", "model", "parameters"],
  "properties": {
    "name": { "type": "string" },
    "version": { "type": "string", "pattern": "^\\d+\\.\\d+\\.\\d+$" },
    "category": { "type": "string" },
    "triggers": { "type": "array", "items": { "type": "string" } },
    "model": {
      "type": "object",
      "required": ["checkpoint"],
      "properties": {
        "checkpoint": { "type": "string" },
        "vae": { "type": "string" },
        "loras": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["name", "strength"],
            "properties": {
              "name": { "type": "string" },
              "strength": { "type": "number", "minimum": 0, "maximum": 2 }
            }
          }
        }
      }
    }
  }
}
```

### Model Registry (SQLite Database)

**Schema: models.db**

```sql
-- Models table
CREATE TABLE models (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('checkpoint', 'lora', 'controlnet', 'vae', 'embedding', 'upscaler', 'text', 'video', 'audio')),
    format TEXT NOT NULL CHECK(format IN ('.ckpt', '.safetensors', '.gguf', '.pt', '.onnx', '.pth')),
    size INTEGER NOT NULL,
    hash TEXT,
    base_model TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    modified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_used DATETIME,
    use_count INTEGER DEFAULT 0
);

-- Model metadata
CREATE TABLE model_metadata (
    model_id TEXT PRIMARY KEY,
    description TEXT,
    author TEXT,
    license TEXT,
    source_url TEXT,
    thumbnail TEXT,
    version TEXT,
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
);

-- Model tags
CREATE TABLE model_tags (
    model_id TEXT,
    tag TEXT,
    PRIMARY KEY (model_id, tag),
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
);

-- Model performance metrics
CREATE TABLE model_performance (
    model_id TEXT PRIMARY KEY,
    vram_usage INTEGER,
    inference_time REAL,
    quality_score REAL,
    benchmark_date DATETIME,
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
);

-- Model compatibility
CREATE TABLE model_compatibility (
    model_id TEXT,
    backend TEXT,
    compatible BOOLEAN,
    notes TEXT,
    PRIMARY KEY (model_id, backend),
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_models_type ON models(type);
CREATE INDEX idx_models_last_used ON models(last_used DESC);
CREATE INDEX idx_model_tags_tag ON model_tags(tag);
```

**JSON Export Format**:
```json
{
  "version": "1.0.0",
  "exported": "2024-01-15T10:30:00Z",
  "models": [
    {
      "id": "model_abc123",
      "name": "SDXL Base 1.0",
      "path": "/models/checkpoints/sdxl/sdxl_base.safetensors",
      "type": "checkpoint",
      "format": ".safetensors",
      "size": 6938078208,
      "hash": "31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b",
      "metadata": {
        "description": "SDXL 1.0 base model",
        "author": "Stability AI",
        "license": "CreativeML Open RAIL++-M",
        "version": "1.0"
      },
      "tags": ["sdxl", "base", "1024x1024"],
      "performance": {
        "vram_usage": 8192,
        "inference_time": 12.5,
        "quality_score": 9.2
      }
    }
  ]
}
```

### Execution History (SQLite + JSONL)

**Schema: history.db**

```sql
-- Execution history
CREATE TABLE executions (
    id TEXT PRIMARY KEY,
    workflow_id TEXT,
    user_id TEXT,
    session_id TEXT,
    status TEXT CHECK(status IN ('queued', 'running', 'completed', 'failed', 'cancelled')),
    priority INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    duration REAL,
    error_message TEXT
);

-- Execution results
CREATE TABLE execution_results (
    execution_id TEXT,
    node_id TEXT,
    output_type TEXT,
    output_path TEXT,
    thumbnail TEXT,
    metadata TEXT,
    PRIMARY KEY (execution_id, node_id),
    FOREIGN KEY (execution_id) REFERENCES executions(id) ON DELETE CASCADE
);

-- Resource usage
CREATE TABLE execution_resources (
    execution_id TEXT PRIMARY KEY,
    peak_vram INTEGER,
    peak_ram INTEGER,
    cpu_time REAL,
    gpu_time REAL,
    FOREIGN KEY (execution_id) REFERENCES executions(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_executions_status ON executions(status);
CREATE INDEX idx_executions_created ON executions(created_at DESC);
CREATE INDEX idx_executions_workflow ON executions(workflow_id);
```

**Detailed Execution Log (JSONL)**

File: `logs/execution/{date}/{execution_id}.jsonl`

```jsonl
{"timestamp":"2024-01-15T10:30:00Z","event":"execution_start","execution_id":"exec_abc123","workflow_id":"wf_xyz789"}
{"timestamp":"2024-01-15T10:30:01Z","event":"node_start","node_id":"1","node_type":"CheckpointLoaderSimple"}
{"timestamp":"2024-01-15T10:30:05Z","event":"node_complete","node_id":"1","duration":4.2,"vram_used":6144}
{"timestamp":"2024-01-15T10:30:05Z","event":"node_start","node_id":"2","node_type":"CLIPTextEncode"}
{"timestamp":"2024-01-15T10:30:06Z","event":"node_complete","node_id":"2","duration":0.8}
{"timestamp":"2024-01-15T10:30:06Z","event":"node_start","node_id":"5","node_type":"KSampler"}
{"timestamp":"2024-01-15T10:30:06Z","event":"progress","node_id":"5","step":1,"total_steps":30}
{"timestamp":"2024-01-15T10:30:18Z","event":"node_complete","node_id":"5","duration":12.1}
{"timestamp":"2024-01-15T10:30:20Z","event":"execution_complete","execution_id":"exec_abc123","duration":20.5,"status":"completed"}
```

---

## Backup Strategy

### Automatic Backup System

```typescript
interface BackupConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'manual';
  retention: {
    daily: number;    // Keep last N daily backups
    weekly: number;   // Keep last N weekly backups
    monthly: number;  // Keep last N monthly backups
  };
  include: {
    workflows: boolean;
    presets: boolean;
    settings: boolean;
    history: boolean;
    models: boolean;  // Usually false due to size
  };
  destination: {
    local: string;
    cloud?: {
      provider: 'dropbox' | 'gdrive' | 's3';
      path: string;
      enabled: boolean;
    };
  };
}

class BackupManager {
  async createBackup(): Promise<BackupResult> {
    const timestamp = new Date().toISOString();
    const backupId = `backup_${timestamp}`;
    
    // Create backup directory
    const backupPath = path.join(this.config.destination.local, backupId);
    await fs.mkdir(backupPath, { recursive: true });
    
    // Backup workflows
    if (this.config.include.workflows) {
      await this.backupDirectory('workflows', backupPath);
    }
    
    // Backup presets
    if (this.config.include.presets) {
      await this.backupDirectory('presets', backupPath);
    }
    
    // Backup databases
    if (this.config.include.history) {
      await this.backupDatabases(backupPath);
    }
    
    // Backup settings
    if (this.config.include.settings) {
      await this.backupSettings(backupPath);
    }
    
    // Create manifest
    const manifest = {
      id: backupId,
      timestamp: timestamp,
      version: this.appVersion,
      contents: this.config.include,
      size: await this.calculateSize(backupPath)
    };
    
    await fs.writeFile(
      path.join(backupPath, 'manifest.json'),
      JSON.stringify(manifest, null, 2)
    );
    
    // Compress backup
    const archivePath = `${backupPath}.tar.gz`;
    await this.compress(backupPath, archivePath);
    
    // Upload to cloud if enabled
    if (this.config.destination.cloud?.enabled) {
      await this.uploadToCloud(archivePath);
    }
    
    // Clean old backups
    await this.cleanOldBackups();
    
    return {
      id: backupId,
      path: archivePath,
      size: await this.getFileSize(archivePath),
      timestamp: timestamp
    };
  }
  
  async restoreBackup(backupId: string): Promise<void> {
    const backupPath = this.findBackup(backupId);
    
    // Extract backup
    const extractPath = await this.extract(backupPath);
    
    // Read manifest
    const manifest = JSON.parse(
      await fs.readFile(path.join(extractPath, 'manifest.json'), 'utf-8')
    );
    
    // Restore workflows
    if (manifest.contents.workflows) {
      await this.restoreDirectory(
        path.join(extractPath, 'workflows'),
        'workflows'
      );
    }
    
    // Restore presets
    if (manifest.contents.presets) {
      await this.restoreDirectory(
        path.join(extractPath, 'presets'),
        'presets'
      );
    }
    
    // Restore databases
    if (manifest.contents.history) {
      await this.restoreDatabases(extractPath);
    }
    
    // Restore settings
    if (manifest.contents.settings) {
      await this.restoreSettings(extractPath);
    }
  }
}
```

### Cloud Sync Options

```typescript
interface CloudSyncProvider {
  name: string;
  authenticate(): Promise<void>;
  upload(localPath: string, remotePath: string): Promise<void>;
  download(remotePath: string, localPath: string): Promise<void>;
  list(remotePath: string): Promise<FileInfo[]>;
  delete(remotePath: string): Promise<void>;
}

class DropboxSync implements CloudSyncProvider {
  name = 'Dropbox';
  
  async upload(localPath: string, remotePath: string): Promise<void> {
    const content = await fs.readFile(localPath);
    await this.client.filesUpload({
      path: remotePath,
      contents: content,
      mode: { '.tag': 'overwrite' }
    });
  }
}

class GoogleDriveSync implements CloudSyncProvider {
  name = 'Google Drive';
  
  async upload(localPath: string, remotePath: string): Promise<void> {
    const fileMetadata = {
      name: path.basename(remotePath),
      parents: [this.getFolderId(path.dirname(remotePath))]
    };
    
    const media = {
      mimeType: 'application/gzip',
      body: fs.createReadStream(localPath)
    };
    
    await this.drive.files.create({
      requestBody: fileMetadata,
      media: media
    });
  }
}
```

---

## Migration Tools

### Import/Export Utilities

```typescript
class DataMigration {
  // Export all user data
  async exportAll(destination: string): Promise<ExportResult> {
    const exportData = {
      version: '1.0.0',
      exported: new Date().toISOString(),
      data: {
        workflows: await this.exportWorkflows(),
        presets: await this.exportPresets(),
        models: await this.exportModelRegistry(),
        settings: await this.exportSettings(),
        history: await this.exportHistory()
      }
    };
    
    // Write to file
    const exportPath = path.join(destination, 'promptforge-export.json');
    await fs.writeFile(
      exportPath,
      JSON.stringify(exportData, null, 2)
    );
    
    return {
      path: exportPath,
      size: await this.getFileSize(exportPath),
      itemCount: this.countItems(exportData)
    };
  }
  
  // Import from export file
  async importAll(sourcePath: string): Promise<ImportResult> {
    const exportData = JSON.parse(
      await fs.readFile(sourcePath, 'utf-8')
    );
    
    // Validate version compatibility
    if (!this.isCompatibleVersion(exportData.version)) {
      throw new Error('Incompatible export version');
    }
    
    const results = {
      workflows: await this.importWorkflows(exportData.data.workflows),
      presets: await this.importPresets(exportData.data.presets),
      models: await this.importModelRegistry(exportData.data.models),
      settings: await this.importSettings(exportData.data.settings),
      history: await this.importHistory(exportData.data.history)
    };
    
    return results;
  }
  
  // ComfyUI workflow import
  async importComfyUIWorkflow(workflowPath: string): Promise<string> {
    const comfyWorkflow = JSON.parse(
      await fs.readFile(workflowPath, 'utf-8')
    );
    
    // Convert to PromptForge format
    const pfWorkflow = {
      version: '1.0.0',
      workflow: comfyWorkflow,
      metadata: {
        id: this.generateId(),
        title: path.basename(workflowPath, '.json'),
        description: 'Imported from ComfyUI',
        created: new Date().toISOString(),
        tags: ['imported', 'comfyui']
      }
    };
    
    // Save workflow
    const workflowId = pfWorkflow.metadata.id;
    const savePath = path.join('workflows', 'user', `${workflowId}.json`);
    await fs.writeFile(savePath, JSON.stringify(pfWorkflow, null, 2));
    
    return workflowId;
  }
}
```

---

## Database Management

### Connection Pool

```typescript
class DatabaseManager {
  private pools: Map<string, sqlite3.Database>;
  
  async getConnection(dbName: string): Promise<sqlite3.Database> {
    if (!this.pools.has(dbName)) {
      const dbPath = path.join('database', `${dbName}.db`);
      const db = await this.openDatabase(dbPath);
      this.pools.set(dbName, db);
    }
    
    return this.pools.get(dbName)!;
  }
  
  async migrate(dbName: string, version: number): Promise<void> {
    const db = await this.getConnection(dbName);
    const currentVersion = await this.getSchemaVersion(db);
    
    if (currentVersion < version) {
      const migrations = this.getMigrations(dbName, currentVersion, version);
      
      for (const migration of migrations) {
        await this.runMigration(db, migration);
      }
      
      await this.setSchemaVersion(db, version);
    }
  }
  
  async vacuum(dbName: string): Promise<void> {
    const db = await this.getConnection(dbName);
    await db.run('VACUUM');
  }
  
  async backup(dbName: string, destination: string): Promise<void> {
    const db = await this.getConnection(dbName);
    await db.backup(destination);
  }
}
```

---

## Implementation Checklist

### Phase 1: Core Structure
- [ ] Create directory structure
- [ ] Implement file format parsers
- [ ] Build database schemas
- [ ] Create migration system

### Phase 2: Model Registry
- [ ] Implement model scanning
- [ ] Build metadata extraction
- [ ] Create performance tracking
- [ ] Add JSON export/import

### Phase 3: Workflow Management
- [ ] Implement workflow save/load
- [ ] Build thumbnail generation
- [ ] Create versioning system
- [ ] Add ComfyUI compatibility

### Phase 4: Backup System
- [ ] Implement automatic backups
- [ ] Build cloud sync
- [ ] Create restore functionality
- [ ] Add backup scheduling

### Phase 5: Migration Tools
- [ ] Build export utilities
- [ ] Create import system
- [ ] Add ComfyUI import
- [ ] Implement data validation

---

## Conclusion

This storage architecture provides:

1. ✅ **ComfyUI Compatibility**: Full workflow format compatibility
2. ✅ **Data Portability**: Easy export/import and migration
3. ✅ **Backup & Recovery**: Automatic backups with cloud sync
4. ✅ **Performance**: Efficient SQLite databases with indexes
5. ✅ **Extensibility**: Metadata extensions for PromptForge features
6. ✅ **Organization**: Clear directory structure and file formats

The system balances compatibility with existing tools while providing enhanced features for data management, backup, and portability.

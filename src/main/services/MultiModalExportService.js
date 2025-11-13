/**
 * MultiModalExportService - Export multi-modal content with metadata and dependencies
 */

const fs = require('fs').promises;
const path = require('path');
const archiver = require('archiver');
const { createWriteStream } = require('fs');

class MultiModalExportService {
  constructor(options = {}) {
    this.outputDir = options.outputDir || path.join(process.cwd(), 'exports');
    this.modelRegistry = options.modelRegistry;
    this.workflowTemplateManager = options.workflowTemplateManager;
  }

  /**
   * Export items with all outputs and metadata
   * @param {Array} items - Items to export
   * @param {Object} options - Export options
   * @returns {Promise<string>} Path to exported file
   */
  async exportItems(items, options = {}) {
    const exportId = `export-${Date.now()}`;
    const exportDir = path.join(this.outputDir, exportId);
    
    // Create export directory
    await fs.mkdir(exportDir, { recursive: true });

    // Organize items by type
    const itemsByType = this.organizeByType(items);

    // Export each type
    for (const [type, typeItems] of Object.entries(itemsByType)) {
      const typeDir = path.join(exportDir, type);
      await fs.mkdir(typeDir, { recursive: true });

      for (const item of typeItems) {
        await this.exportItem(item, typeDir);
      }
    }

    // Generate metadata file
    await this.generateMetadata(items, exportDir, options);

    // Export workflows if requested
    if (options.includeWorkflows) {
      await this.exportWorkflows(items, exportDir);
    }

    // Export model dependencies if requested
    if (options.includeModelInfo) {
      await this.exportModelInfo(items, exportDir);
    }

    // Create archive if requested
    if (options.createArchive !== false) {
      const archivePath = await this.createArchive(exportDir, exportId);
      
      // Clean up directory if archive created successfully
      if (options.cleanupAfterArchive !== false) {
        await this.cleanupDirectory(exportDir);
      }
      
      return archivePath;
    }

    return exportDir;
  }

  /**
   * Organize items by type
   * @param {Array} items - Items to organize
   * @returns {Object} Items grouped by type
   */
  organizeByType(items) {
    const organized = {};
    
    for (const item of items) {
      const type = item.type || 'other';
      if (!organized[type]) {
        organized[type] = [];
      }
      organized[type].push(item);
    }
    
    return organized;
  }

  /**
   * Export a single item
   * @param {Object} item - Item to export
   * @param {string} outputDir - Output directory
   */
  async exportItem(item, outputDir) {
    const filename = this.sanitizeFilename(item.name || item.id);
    
    switch (item.type) {
      case 'image':
        await this.exportImage(item, outputDir, filename);
        break;
      case 'video':
        await this.exportVideo(item, outputDir, filename);
        break;
      case 'audio':
        await this.exportAudio(item, outputDir, filename);
        break;
      case 'text':
        await this.exportText(item, outputDir, filename);
        break;
      default:
        console.warn(`Unknown item type: ${item.type}`);
    }

    // Export item metadata
    await this.exportItemMetadata(item, outputDir, filename);
  }

  /**
   * Export image
   * @param {Object} item - Image item
   * @param {string} outputDir - Output directory
   * @param {string} filename - Filename
   */
  async exportImage(item, outputDir, filename) {
    if (item.path) {
      const ext = path.extname(item.path) || '.png';
      const destPath = path.join(outputDir, `${filename}${ext}`);
      await fs.copyFile(item.path, destPath);
    } else if (item.data) {
      const destPath = path.join(outputDir, `${filename}.png`);
      await fs.writeFile(destPath, item.data);
    }
  }

  /**
   * Export video
   * @param {Object} item - Video item
   * @param {string} outputDir - Output directory
   * @param {string} filename - Filename
   */
  async exportVideo(item, outputDir, filename) {
    if (item.path) {
      const ext = path.extname(item.path) || '.mp4';
      const destPath = path.join(outputDir, `${filename}${ext}`);
      await fs.copyFile(item.path, destPath);
    } else if (item.data) {
      const destPath = path.join(outputDir, `${filename}.mp4`);
      await fs.writeFile(destPath, item.data);
    }
  }

  /**
   * Export audio
   * @param {Object} item - Audio item
   * @param {string} outputDir - Output directory
   * @param {string} filename - Filename
   */
  async exportAudio(item, outputDir, filename) {
    if (item.path) {
      const ext = path.extname(item.path) || '.mp3';
      const destPath = path.join(outputDir, `${filename}${ext}`);
      await fs.copyFile(item.path, destPath);
    } else if (item.data) {
      const destPath = path.join(outputDir, `${filename}.mp3`);
      await fs.writeFile(destPath, item.data);
    }
  }

  /**
   * Export text
   * @param {Object} item - Text item
   * @param {string} outputDir - Output directory
   * @param {string} filename - Filename
   */
  async exportText(item, outputDir, filename) {
    const destPath = path.join(outputDir, `${filename}.txt`);
    await fs.writeFile(destPath, item.content || '');
  }

  /**
   * Export item metadata
   * @param {Object} item - Item
   * @param {string} outputDir - Output directory
   * @param {string} filename - Filename
   */
  async exportItemMetadata(item, outputDir, filename) {
    const metadata = {
      id: item.id,
      type: item.type,
      name: item.name,
      createdAt: item.createdAt,
      prompt: item.prompt,
      negativePrompt: item.negativePrompt,
      model: item.model,
      workflow: item.workflow,
      parameters: item.parameters,
      tags: item.tags,
      size: item.size,
    };

    const metadataPath = path.join(outputDir, `${filename}.meta.json`);
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
  }

  /**
   * Generate export metadata
   * @param {Array} items - Exported items
   * @param {string} exportDir - Export directory
   * @param {Object} options - Export options
   */
  async generateMetadata(items, exportDir, options) {
    const metadata = {
      exportedAt: new Date().toISOString(),
      itemCount: items.length,
      itemsByType: this.getItemCountsByType(items),
      options,
      items: items.map(item => ({
        id: item.id,
        type: item.type,
        name: item.name,
        createdAt: item.createdAt,
      })),
    };

    const metadataPath = path.join(exportDir, 'export-metadata.json');
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
  }

  /**
   * Export workflows
   * @param {Array} items - Items
   * @param {string} exportDir - Export directory
   */
  async exportWorkflows(items, exportDir) {
    const workflowsDir = path.join(exportDir, 'workflows');
    await fs.mkdir(workflowsDir, { recursive: true });

    const workflows = new Set();
    
    // Collect unique workflows
    for (const item of items) {
      if (item.workflow) {
        workflows.add(item.workflow);
      }
    }

    // Export each workflow
    for (const workflowId of workflows) {
      if (this.workflowTemplateManager) {
        try {
          const workflow = await this.workflowTemplateManager.getTemplate(workflowId);
          if (workflow) {
            const workflowPath = path.join(workflowsDir, `${workflowId}.json`);
            await fs.writeFile(workflowPath, JSON.stringify(workflow, null, 2));
          }
        } catch (error) {
          console.warn(`Failed to export workflow ${workflowId}:`, error);
        }
      }
    }
  }

  /**
   * Export model information
   * @param {Array} items - Items
   * @param {string} exportDir - Export directory
   */
  async exportModelInfo(items, exportDir) {
    const modelsDir = path.join(exportDir, 'models');
    await fs.mkdir(modelsDir, { recursive: true });

    const models = new Set();
    
    // Collect unique models
    for (const item of items) {
      if (item.model) {
        models.add(item.model);
      }
    }

    const modelInfoList = [];

    // Export model information
    for (const modelId of models) {
      if (this.modelRegistry) {
        try {
          const modelInfo = this.modelRegistry.getModelInfo(modelId);
          if (modelInfo) {
            modelInfoList.push({
              id: modelId,
              name: modelInfo.name,
              type: modelInfo.type,
              format: modelInfo.format,
              size: modelInfo.size,
              source: modelInfo.source,
              version: modelInfo.version,
            });
          }
        } catch (error) {
          console.warn(`Failed to get model info for ${modelId}:`, error);
        }
      }
    }

    const modelInfoPath = path.join(modelsDir, 'models.json');
    await fs.writeFile(modelInfoPath, JSON.stringify(modelInfoList, null, 2));
  }

  /**
   * Create archive from directory
   * @param {string} sourceDir - Source directory
   * @param {string} archiveName - Archive name
   * @returns {Promise<string>} Path to archive
   */
  async createArchive(sourceDir, archiveName) {
    const archivePath = path.join(this.outputDir, `${archiveName}.zip`);
    
    return new Promise((resolve, reject) => {
      const output = createWriteStream(archivePath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        resolve(archivePath);
      });

      archive.on('error', (err) => {
        reject(err);
      });

      archive.pipe(output);
      archive.directory(sourceDir, false);
      archive.finalize();
    });
  }

  /**
   * Clean up directory
   * @param {string} dir - Directory to clean up
   */
  async cleanupDirectory(dir) {
    try {
      await fs.rm(dir, { recursive: true, force: true });
    } catch (error) {
      console.warn(`Failed to cleanup directory ${dir}:`, error);
    }
  }

  /**
   * Get item counts by type
   * @param {Array} items - Items
   * @returns {Object} Counts by type
   */
  getItemCountsByType(items) {
    const counts = {};
    
    for (const item of items) {
      const type = item.type || 'other';
      counts[type] = (counts[type] || 0) + 1;
    }
    
    return counts;
  }

  /**
   * Sanitize filename
   * @param {string} filename - Filename to sanitize
   * @returns {string} Sanitized filename
   */
  sanitizeFilename(filename) {
    return filename
      .replace(/[^a-z0-9_-]/gi, '_')
      .replace(/_+/g, '_')
      .substring(0, 200);
  }

  /**
   * Import from archive
   * @param {string} archivePath - Path to archive
   * @param {Object} options - Import options
   * @returns {Promise<Object>} Import result
   */
  async importFromArchive(archivePath, options = {}) {
    // This would be implemented to extract and import items
    // For now, just a placeholder
    throw new Error('Import not yet implemented');
  }
}

module.exports = MultiModalExportService;

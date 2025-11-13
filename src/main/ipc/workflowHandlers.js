/**
 * Workflow IPC Handlers
 * Handles workflow execution, saving, and loading
 */

const { ipcMain } = require('electron');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const NodeRegistry = require('../workflow/NodeRegistry');
const WorkflowQueue = require('../workflow/WorkflowQueue');
const config = require('../config');

class WorkflowHandlers {
  constructor() {
    this.registry = new NodeRegistry();
    this.queue = new WorkflowQueue({
      maxConcurrentExecutions: 1,
      enablePriorityScheduling: true,
    });
    this.workflowsPath = config.paths.workflows || path.join(require('os').homedir(), 'PromptForge', 'workflows');
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      // Ensure workflows directory exists
      await fs.mkdir(this.workflowsPath, { recursive: true });

      // Load built-in nodes
      const nodesPath = path.join(__dirname, '../nodes');
      if (await this.pathExists(nodesPath)) {
        this.registry.loadNodesFromDirectory(nodesPath);
      }

      // Set up queue event listeners
      this.setupQueueListeners();

      this.initialized = true;
      console.log('Workflow handlers initialized');
    } catch (error) {
      console.error('Failed to initialize workflow handlers:', error);
      throw error;
    }
  }

  async pathExists(path) {
    try {
      await fs.access(path);
      return true;
    } catch {
      return false;
    }
  }

  setupQueueListeners() {
    this.queue.on('execution-started', (data) => {
      console.log('Workflow execution started:', data.prompt_id);
    });

    this.queue.on('execution-progress', (data) => {
      // Send progress to renderer
      if (this.mainWindow) {
        this.mainWindow.webContents.send('workflow-progress', data);
      }
    });

    this.queue.on('execution-completed', (data) => {
      console.log('Workflow execution completed:', data.prompt_id);
      if (this.mainWindow) {
        this.mainWindow.webContents.send('workflow-complete', data);
      }
    });

    this.queue.on('execution-failed', (data) => {
      console.error('Workflow execution failed:', data.prompt_id, data.error);
      if (this.mainWindow) {
        this.mainWindow.webContents.send('workflow-error', data);
      }
    });
  }

  setMainWindow(mainWindow) {
    this.mainWindow = mainWindow;
  }

  registerHandlers() {
    // Note: 'get-node-definitions' and 'execute-workflow' are already registered in main.js
    // We use the global nodeRegistry and pythonBridge instead of creating duplicate handlers

    // Save workflow
    ipcMain.handle('save-workflow', async (event, { name, workflow }) => {
      await this.initialize();

      try {
        const id = uuidv4();
        const workflowFile = {
          id,
          name,
          workflow,
          created: new Date().toISOString(),
          modified: new Date().toISOString(),
        };

        const filePath = path.join(this.workflowsPath, `${id}.json`);
        await fs.writeFile(filePath, JSON.stringify(workflowFile, null, 2));

        return { success: true, id };
      } catch (error) {
        console.error('Failed to save workflow:', error);
        throw error;
      }
    });

    // Load workflow
    ipcMain.handle('load-workflow', async (event, workflowId) => {
      await this.initialize();

      try {
        const filePath = path.join(this.workflowsPath, `${workflowId}.json`);
        const data = await fs.readFile(filePath, 'utf8');
        const workflowFile = JSON.parse(data);

        return workflowFile.workflow;
      } catch (error) {
        console.error('Failed to load workflow:', error);
        throw error;
      }
    });

    // Get saved workflows
    ipcMain.handle('get-saved-workflows', async () => {
      await this.initialize();

      try {
        const files = await fs.readdir(this.workflowsPath);
        const workflows = [];

        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              const filePath = path.join(this.workflowsPath, file);
              const data = await fs.readFile(filePath, 'utf8');
              const workflowFile = JSON.parse(data);

              workflows.push({
                id: workflowFile.id,
                name: workflowFile.name,
                created: workflowFile.created,
                modified: workflowFile.modified,
              });
            } catch (error) {
              console.error(`Failed to read workflow file ${file}:`, error);
            }
          }
        }

        return workflows.sort((a, b) => 
          new Date(b.modified) - new Date(a.modified)
        );
      } catch (error) {
        console.error('Failed to get saved workflows:', error);
        return [];
      }
    });

    // Export workflow
    ipcMain.handle('export-workflow', async (event, workflow) => {
      const { dialog } = require('electron');

      try {
        const result = await dialog.showSaveDialog({
          title: 'Export Workflow',
          defaultPath: 'workflow.json',
          filters: [
            { name: 'JSON Files', extensions: ['json'] },
            { name: 'All Files', extensions: ['*'] },
          ],
        });

        if (!result.canceled && result.filePath) {
          await fs.writeFile(
            result.filePath,
            JSON.stringify(workflow, null, 2)
          );
          return { success: true, path: result.filePath };
        }

        return { success: false, cancelled: true };
      } catch (error) {
        console.error('Failed to export workflow:', error);
        throw error;
      }
    });

    // Import workflow
    ipcMain.handle('import-workflow', async () => {
      const { dialog } = require('electron');

      try {
        const result = await dialog.showOpenDialog({
          title: 'Import Workflow',
          filters: [
            { name: 'JSON Files', extensions: ['json'] },
            { name: 'All Files', extensions: ['*'] },
          ],
          properties: ['openFile'],
        });

        if (!result.canceled && result.filePaths.length > 0) {
          const data = await fs.readFile(result.filePaths[0], 'utf8');
          const workflow = JSON.parse(data);
          return workflow;
        }

        return null;
      } catch (error) {
        console.error('Failed to import workflow:', error);
        throw error;
      }
    });

    // Get queue status
    ipcMain.handle('get-queue-status', async () => {
      await this.initialize();
      return this.queue.getStatus();
    });

    // Cancel workflow execution
    ipcMain.handle('cancel-workflow', async (event, promptId) => {
      await this.initialize();
      return this.queue.cancel(promptId);
    });

    console.log('Workflow IPC handlers registered');
  }
}

module.exports = WorkflowHandlers;

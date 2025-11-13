const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const PythonBridge = require('./pythonBridge');
const ModelRegistry = require('./modelRegistry');
const HardwareUtils = require('./hardwareUtils');
const ResourceManager = require('./ResourceManager');
const CloudGPUService = require('./CloudGPUService');
const ModelDownloader = require('./modelDownloader');
const WorkflowQueue = require('./workflow/WorkflowQueue');
const WorkflowValidator = require('./workflow/WorkflowValidator');
const ExecutionHistory = require('./workflow/ExecutionHistory');
const NodeRegistry = require('./workflow/NodeRegistry');
const WorkflowExecutor = require('./workflow/WorkflowExecutor');
const WorkflowService = require('./workflow/WorkflowService');
const ErrorHandler = require('./errors/ErrorHandler');
const ErrorRecoveryService = require('./errors/ErrorRecoveryService');
const BackwardCompatibility = require('./integration/BackwardCompatibility');
const ConfigurationManager = require('./integration/ConfigurationManager');
const SessionManager = require('./integration/SessionManager');
const DatabaseManager = require('./database/DatabaseManager');
const { registerMigrations } = require('./database/migrations');
const setupManager = require('./setupManager');
const PresetManager = require('./presets/PresetManager');
const SecurityService = require('./security/SecurityService');
const ChatManager = require('./services/ChatManager');
const ModelManagementHandlers = require('./ipc/modelManagementHandlers');
const ModelManagerHandlers = require('./ipc/modelManagerHandlers');
const OllamaHandlers = require('./ipc/ollamaHandlers');
const { registerUpdateHandlers } = require('./ipc/updateHandlers');
const { getInstance: getNodesIntegration } = require('./integration/nodesIntegration');
const advancedWorkflowHandlers = require('./ipc/advancedWorkflowHandlers');
const WorkflowHandlers = require('./ipc/workflowHandlers');

let mainWindow;
let expressApp;
let wss;
let pythonBridge;
let modelRegistry;
let hardwareUtils;
let resourceManager;
let cloudGPUService;
let modelDownloader;
let workflowQueue;
let workflowValidator;
let executionHistory;
let nodeRegistry;
let workflowExecutor;
let workflowService;
let errorHandler;
let errorRecoveryService;
let backwardCompatibility;
let configurationManager;
let sessionManager;
let databaseManager;
let presetManager;
let securityService;
let chatManager;
let modelManagementHandlers;
let modelManagerHandlers;
let ollamaHandlers;
let nodesIntegration;
let workflowHandlers;

// Express server for backend API
function createExpressServer() {
  expressApp = express();
  expressApp.use(express.json());
  
  // Enable CORS for renderer process
  expressApp.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    
    next();
  });

  // Health check endpoint
  expressApp.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Prompt endpoint (ComfyUI-compatible)
  expressApp.post('/prompt', async (req, res) => {
    try {
      const { prompt, client_id, extra_data, front } = req.body;
      
      // Validate workflow
      const validation = workflowValidator.validate(prompt);
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Invalid workflow',
          details: validation.errors,
          warnings: validation.warnings,
        });
      }

      // Add to queue
      const priority = front ? 1 : 0;
      const queueResult = workflowQueue.enqueue(prompt, {
        priority,
        client_id,
        extra_data,
      });

      // Save to history
      const execution = {
        prompt_id: queueResult.prompt_id,
        workflow: prompt,
        status: 'queued',
        options: { priority, client_id, extra_data },
        queuedAt: Date.now(),
      };
      executionHistory.saveExecution(execution);

      res.json(queueResult);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Queue status endpoint
  expressApp.get('/queue', (req, res) => {
    try {
      const status = workflowQueue.getStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Cancel execution endpoint
  expressApp.post('/interrupt', (req, res) => {
    try {
      const { prompt_id } = req.body;
      const cancelled = workflowQueue.cancel(prompt_id);
      res.json({ cancelled });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Clear queue endpoint
  expressApp.post('/queue/clear', (req, res) => {
    try {
      workflowQueue.clear();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Clear cache endpoint
  expressApp.post('/cache/clear', (req, res) => {
    try {
      workflowExecutor.clearCache();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Queue management endpoints
  expressApp.get('/queue/statistics', (req, res) => {
    try {
      const stats = workflowQueue.getStatistics();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.get('/queue/position/:prompt_id', (req, res) => {
    try {
      const position = workflowQueue.getQueuePosition(req.params.prompt_id);
      const waitTime = workflowQueue.getEstimatedWaitTime(req.params.prompt_id);
      res.json({ 
        position, 
        estimated_wait_time: waitTime,
        in_queue: position !== -1,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.post('/queue/priority', (req, res) => {
    try {
      const { prompt_id, priority } = req.body;
      const changed = workflowQueue.changePriority(prompt_id, priority);
      res.json({ success: changed });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.post('/queue/config', (req, res) => {
    try {
      const { max_concurrent, priority_scheduling } = req.body;
      
      if (max_concurrent !== undefined) {
        workflowQueue.setMaxConcurrentExecutions(max_concurrent);
      }
      
      if (priority_scheduling !== undefined) {
        workflowQueue.setPriorityScheduling(priority_scheduling);
      }
      
      res.json({ success: true, status: workflowQueue.getStatus() });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.post('/queue/pause', (req, res) => {
    try {
      workflowQueue.pause();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.post('/queue/resume', (req, res) => {
    try {
      workflowQueue.resume();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Cache statistics endpoint
  expressApp.get('/cache/stats', (req, res) => {
    try {
      const stats = workflowExecutor.getCacheStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Node registry endpoints
  expressApp.get('/object_info', (req, res) => {
    try {
      const metadata = nodeRegistry.getAllNodeMetadata();
      const objectInfo = {};
      
      for (const node of metadata) {
        objectInfo[node.name] = {
          input: node.inputTypes,
          output: node.returnTypes,
          output_name: node.returnNames,
          name: node.displayName,
          display_name: node.displayName,
          description: node.description,
          category: node.category,
          output_node: node.outputNode,
        };
      }
      
      res.json(objectInfo);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  expressApp.get('/api/nodes', (req, res) => {
    try {
      const metadata = nodeRegistry.getAllNodeMetadata();
      res.json({ success: true, nodes: metadata });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/nodes/categories', (req, res) => {
    try {
      const categories = nodeRegistry.getCategories();
      res.json({ success: true, categories });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/nodes/category/:category', (req, res) => {
    try {
      const nodes = nodeRegistry.getNodesByCategory(req.params.category);
      res.json({ success: true, nodes });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/nodes/search/:query', (req, res) => {
    try {
      const results = nodeRegistry.searchNodes(req.params.query);
      res.json({ success: true, results });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // History endpoint
  expressApp.get('/history', (req, res) => {
    try {
      const { limit, offset, status } = req.query;
      const history = executionHistory.getHistory({
        limit: parseInt(limit) || 50,
        offset: parseInt(offset) || 0,
        status,
      });
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get specific execution history
  expressApp.get('/history/:prompt_id', (req, res) => {
    try {
      const execution = executionHistory.getExecution(req.params.prompt_id);
      if (!execution) {
        return res.status(404).json({ error: 'Execution not found' });
      }
      const results = executionHistory.getResults(req.params.prompt_id);
      res.json({ ...execution, results });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Model Registry API endpoints
  expressApp.get('/api/models', (req, res) => {
    try {
      const models = modelRegistry.getAllModels();
      res.json({ success: true, models });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/models/type/:type', (req, res) => {
    try {
      const models = modelRegistry.getModelsByType(req.params.type);
      res.json({ success: true, models });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/models/:id', (req, res) => {
    try {
      const model = modelRegistry.getModelById(req.params.id);
      if (model) {
        res.json({ success: true, model });
      } else {
        res.status(404).json({ success: false, error: 'Model not found' });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/models/scan', async (req, res) => {
    try {
      const models = await modelRegistry.scanModels();
      res.json({ success: true, models, count: models.length });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/models/search/:query', (req, res) => {
    try {
      const models = modelRegistry.searchModels(req.params.query);
      res.json({ success: true, models, count: models.length });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/models/statistics', (req, res) => {
    try {
      const stats = modelRegistry.getStatistics();
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Hardware API endpoints
  expressApp.get('/api/hardware', async (req, res) => {
    try {
      const info = await hardwareUtils.getHardwareInfo();
      res.json({ success: true, hardware: info });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/hardware/can-run-model', async (req, res) => {
    try {
      const { modelInfo } = req.body;
      const result = await hardwareUtils.canRunModel(modelInfo);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Resource Management API endpoints
  expressApp.get('/api/resources', async (req, res) => {
    try {
      const resources = await resourceManager.getCurrentResources();
      res.json({ success: true, resources });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/resources/status', async (req, res) => {
    try {
      const status = await resourceManager.getStatus();
      res.json({ success: true, status });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/resources/history', (req, res) => {
    try {
      const { limit } = req.query;
      const history = resourceManager.getResourceHistory(parseInt(limit) || 50);
      res.json({ success: true, history });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/resources/statistics', (req, res) => {
    try {
      const stats = resourceManager.getStatistics();
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/can-load-model', async (req, res) => {
    try {
      const { modelSize } = req.body;
      const result = await resourceManager.canLoadModel(modelSize);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/register-model', (req, res) => {
    try {
      const { modelId, size, priority } = req.body;
      resourceManager.registerLoadedModel(modelId, size, priority);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/unregister-model', (req, res) => {
    try {
      const { modelId } = req.body;
      const unregistered = resourceManager.unregisterLoadedModel(modelId);
      res.json({ success: true, unregistered });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/auto-unload', async (req, res) => {
    try {
      const { targetSize } = req.body;
      const result = await resourceManager.autoUnloadModels(targetSize);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/clear-models', (req, res) => {
    try {
      const result = resourceManager.clearAllModels();
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/monitoring/start', (req, res) => {
    try {
      const { interval } = req.body;
      resourceManager.startMonitoring(interval || 2000);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/resources/monitoring/stop', (req, res) => {
    try {
      resourceManager.stopMonitoring();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Cloud GPU API endpoints
  expressApp.get('/api/cloud-gpu/available', (req, res) => {
    try {
      const available = cloudGPUService.isAvailable();
      const providers = cloudGPUService.getAvailableProviders();
      res.json({ success: true, available, providers });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/cloud-gpu/estimate-cost', async (req, res) => {
    try {
      const { workflow, provider, requirements } = req.body;
      const estimate = await cloudGPUService.estimateCost(workflow, provider, requirements);
      res.json({ success: true, estimate });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/cloud-gpu/execute', async (req, res) => {
    try {
      const { workflow, options } = req.body;
      const result = await cloudGPUService.executeWorkflow(workflow, options);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/cloud-gpu/jobs', (req, res) => {
    try {
      const jobs = cloudGPUService.getActiveJobs();
      res.json({ success: true, jobs });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/cloud-gpu/jobs/:jobId', (req, res) => {
    try {
      const job = cloudGPUService.getJobStatus(req.params.jobId);
      if (job) {
        res.json({ success: true, job });
      } else {
        res.status(404).json({ success: false, error: 'Job not found' });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/cloud-gpu/jobs/:jobId', async (req, res) => {
    try {
      const cancelled = await cloudGPUService.cancelJob(req.params.jobId);
      res.json({ success: true, cancelled });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/cloud-gpu/cost-tracking', (req, res) => {
    try {
      const tracking = cloudGPUService.getCostTracking();
      res.json({ success: true, tracking });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // RunPod specific endpoints
  expressApp.get('/api/cloud-gpu/runpod/endpoints', async (req, res) => {
    try {
      const endpoints = await cloudGPUService.getRunPodEndpoints();
      res.json({ success: true, endpoints });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Vast.ai specific endpoints
  expressApp.get('/api/cloud-gpu/vastai/search', async (req, res) => {
    try {
      const { minVram, minGpus } = req.query;
      const requirements = {
        minVram: parseInt(minVram) || 8,
        minGpus: parseInt(minGpus) || 1,
      };
      const offers = await cloudGPUService.searchVastAiInstances(requirements);
      res.json({ success: true, offers });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/cloud-gpu/vastai/rent', async (req, res) => {
    try {
      const { offerId, image } = req.body;
      const result = await cloudGPUService.rentVastAiInstance(offerId, image);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/cloud-gpu/vastai/instances/:instanceId', async (req, res) => {
    try {
      const result = await cloudGPUService.stopVastAiInstance(req.params.instanceId);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Model Compatibility API endpoints
  expressApp.get('/api/models/:id/compatibility', async (req, res) => {
    try {
      const hardwareInfo = await hardwareUtils.getHardwareInfo();
      const result = await modelRegistry.validateModelCompatibility(req.params.id, hardwareInfo);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/models/:id/best-backend', async (req, res) => {
    try {
      const hardwareInfo = await hardwareUtils.getHardwareInfo();
      const backend = modelRegistry.selectBestBackend(req.params.id, hardwareInfo);
      res.json({ success: true, backend });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Model Download API endpoints
  expressApp.post('/api/download/huggingface', async (req, res) => {
    try {
      const { repoId, filename, type, token } = req.body;
      const result = await modelDownloader.downloadFromHuggingFace(repoId, filename, {
        type,
        token,
        onProgress: (progress) => {
          // Send progress via WebSocket
          wss.clients.forEach(client => {
            if (client.readyState === 1) {
              client.send(JSON.stringify({
                type: 'download-progress',
                data: progress
              }));
            }
          });
        }
      });
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/download/civitai', async (req, res) => {
    try {
      const { modelId, versionId, type, token } = req.body;
      const result = await modelDownloader.downloadFromCivitAI(modelId, versionId, {
        type,
        token,
        onProgress: (progress) => {
          wss.clients.forEach(client => {
            if (client.readyState === 1) {
              client.send(JSON.stringify({
                type: 'download-progress',
                data: progress
              }));
            }
          });
        }
      });
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/download/url', async (req, res) => {
    try {
      const { url, filename, type } = req.body;
      const result = await modelDownloader.downloadFromURL(url, filename, {
        type,
        onProgress: (progress) => {
          wss.clients.forEach(client => {
            if (client.readyState === 1) {
              client.send(JSON.stringify({
                type: 'download-progress',
                data: progress
              }));
            }
          });
        }
      });
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/download/ollama', async (req, res) => {
    try {
      const { modelName } = req.body;
      const result = await modelDownloader.installFromOllama(modelName);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/download/:downloadId', (req, res) => {
    try {
      const cancelled = modelDownloader.cancelDownload(req.params.downloadId);
      res.json({ success: true, cancelled });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/download/active', (req, res) => {
    try {
      const downloads = modelDownloader.getActiveDownloads();
      res.json({ success: true, downloads });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/search/huggingface', async (req, res) => {
    try {
      const { query, filter, limit } = req.query;
      const results = await modelDownloader.searchHuggingFace(query, { filter, limit: parseInt(limit) || 20 });
      res.json({ success: true, results });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/search/civitai', async (req, res) => {
    try {
      const { query, types, limit } = req.query;
      const results = await modelDownloader.searchCivitAI(query, { 
        types: types ? types.split(',') : ['Checkpoint'],
        limit: parseInt(limit) || 20 
      });
      res.json({ success: true, results });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Security API endpoints
  expressApp.post('/api/security/api-keys', async (req, res) => {
    try {
      const { provider, apiKey } = req.body;
      if (!provider || !apiKey) {
        return res.status(400).json({ success: false, error: 'Provider and apiKey are required' });
      }
      const result = await securityService.storeAPIKey(provider, apiKey);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/security/api-keys/:provider', async (req, res) => {
    try {
      const apiKey = await securityService.getAPIKey(req.params.provider);
      if (apiKey) {
        // Return masked key for security
        const masked = apiKey.substring(0, 4) + '****' + apiKey.substring(apiKey.length - 4);
        res.json({ success: true, provider: req.params.provider, apiKey: masked, hasKey: true });
      } else {
        res.json({ success: true, provider: req.params.provider, hasKey: false });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/security/api-keys/:provider', async (req, res) => {
    try {
      const result = await securityService.deleteAPIKey(req.params.provider);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/security/api-keys', async (req, res) => {
    try {
      const providers = await securityService.listAPIKeyProviders();
      res.json({ success: true, providers });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/api-keys/:provider/rotate', async (req, res) => {
    try {
      const { newApiKey } = req.body;
      if (!newApiKey) {
        return res.status(400).json({ success: false, error: 'newApiKey is required' });
      }
      const result = await securityService.rotateAPIKey(req.params.provider, newApiKey);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/verify-model', async (req, res) => {
    try {
      const { filePath, expectedHash } = req.body;
      if (!filePath || !expectedHash) {
        return res.status(400).json({ success: false, error: 'filePath and expectedHash are required' });
      }
      const verified = await securityService.verifyModelSignature(filePath, expectedHash);
      res.json({ success: true, verified });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/calculate-hash', async (req, res) => {
    try {
      const { filePath } = req.body;
      if (!filePath) {
        return res.status(400).json({ success: false, error: 'filePath is required' });
      }
      const hash = await securityService.calculateFileHash(filePath);
      res.json({ success: true, hash });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/cleanup-old-keys', async (req, res) => {
    try {
      const result = await securityService.cleanupOldKeys();
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Text Generation API endpoint (streaming)
  expressApp.post('/api/generate/text', async (req, res) => {
    try {
      const { model, prompt, options = {} } = req.body;
      
      console.log('[Text Generation] Request:', { model, prompt: prompt?.substring(0, 50) });
      
      if (!model || !prompt) {
        return res.status(400).json({ 
          success: false, 
          error: 'Model and prompt are required' 
        });
      }
      
      // Check if security service is initialized
      if (!securityService) {
        console.error('[Text Generation] Security service not initialized');
        return res.status(500).json({ 
          success: false, 
          error: 'Security service not initialized. Please restart the application.' 
        });
      }

      // Check if it's an Ollama model
      if (model.startsWith('ollama-')) {
        const modelName = model.replace('ollama-', '');
        const axios = require('axios');
        
        const requestData = {
          model: modelName,
          prompt: prompt,
          stream: true, // Enable streaming
          options: {
            temperature: options.temperature || 0.7,
            top_p: options.top_p || 0.9,
            top_k: options.top_k || 40,
            num_predict: options.max_tokens || 2048
          }
        };

        // Set headers for Server-Sent Events
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        // Stream from Ollama
        const ollamaResponse = await axios.post('http://127.0.0.1:11434/api/generate', requestData, {
          responseType: 'stream'
        });

        ollamaResponse.data.on('data', (chunk) => {
          const lines = chunk.toString().split('\n').filter(line => line.trim());
          
          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              // Send each token to the client
              res.write(`data: ${JSON.stringify(data)}\n\n`);
              
              if (data.done) {
                res.end();
              }
            } catch (e) {
              console.error('Error parsing Ollama response:', e);
            }
          }
        });

        ollamaResponse.data.on('error', (error) => {
          console.error('Ollama stream error:', error);
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.end();
        });

      } else if (model.startsWith('gemini-')) {
        // Google Gemini models
        const { GeminiClient } = require('./api');
        const apiKey = await securityService.getAPIKey('gemini');
        
        console.log('[Text Generation] Gemini API key:', apiKey ? 'Found' : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Gemini API key not configured' 
          });
        }

        const geminiClient = new GeminiClient({ apiKey });
        
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
          await geminiClient.generateStream(prompt, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens,
            topP: options.top_p,
            topK: options.top_k
          }, (token) => {
            res.write(`data: ${JSON.stringify({ response: token })}\n\n`);
          });
          
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        } catch (error) {
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.end();
        }

      } else if (model.startsWith('gpt-') || model.startsWith('o1')) {
        // OpenAI models
        const { OpenAIClient } = require('./api');
        const apiKey = await securityService.getAPIKey('openai');
        
        console.log('[Text Generation] OpenAI API key:', apiKey ? 'Found' : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'OpenAI API key not configured' 
          });
        }

        const openaiClient = new OpenAIClient({ apiKey });
        
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
          await openaiClient.generateStream(prompt, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens,
            topP: options.top_p
          }, (token) => {
            res.write(`data: ${JSON.stringify({ response: token })}\n\n`);
          });
          
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        } catch (error) {
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.end();
        }

      } else if (model.startsWith('claude-')) {
        // Anthropic Claude models
        const { ClaudeClient } = require('./api');
        const apiKey = await securityService.getAPIKey('anthropic');
        
        console.log('[Text Generation] Claude API key:', apiKey ? 'Found' : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Anthropic API key not configured' 
          });
        }

        const claudeClient = new ClaudeClient({ apiKey });
        
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
          await claudeClient.generateStream(prompt, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens,
            topP: options.top_p
          }, (token) => {
            res.write(`data: ${JSON.stringify({ response: token })}\n\n`);
          });
          
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        } catch (error) {
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.end();
        }

      } else if (model.startsWith('command-')) {
        // Cohere models
        const { CohereClient } = require('./api');
        const apiKey = await securityService.getAPIKey('cohere');
        
        console.log('[Text Generation] Cohere API key:', apiKey ? 'Found' : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Cohere API key not configured' 
          });
        }

        const cohereClient = new CohereClient({ apiKey });
        
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
          await cohereClient.generateStream(prompt, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens,
            topP: options.top_p,
            topK: options.top_k
          }, (token) => {
            res.write(`data: ${JSON.stringify({ response: token })}\n\n`);
          });
          
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        } catch (error) {
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.end();
        }

      } else {
        // Unknown model provider
        res.status(400).json({ 
          success: false, 
          error: `Unsupported model: ${model}. Please use Ollama, OpenAI, Gemini, Claude, or Cohere models.` 
        });
      }
    } catch (error) {
      console.error('[Text Generation] Error:', error);
      console.error('[Text Generation] Stack:', error.stack);
      
      // If headers already sent (streaming started), end the stream with error
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ 
          success: false, 
          error: error.message,
          details: error.stack
        });
      }
    }
  });

  // Chat API endpoint (with conversation history)
  expressApp.post('/api/chat', async (req, res) => {
    try {
      const { model, messages, options = {}, chatId } = req.body;
      
      console.log('[Chat] Request:', { model, messageCount: messages?.length, chatId });
      
      if (!model || !messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Model and messages array are required' 
        });
      }
      
      // Check if security service is initialized
      if (!securityService) {
        console.error('[Chat] Security service not initialized');
        return res.status(500).json({ 
          success: false, 
          error: 'Security service not initialized. Please restart the application.' 
        });
      }

      // No message limit check - unlimited messages allowed

      let result;

      if (model.startsWith('gemini-')) {
        // Google Gemini models
        const { GeminiClient } = require('./api');
        const apiKey = await securityService.getAPIKey('gemini');
        
        console.log('[Chat] Gemini API key:', apiKey ? `Found (${apiKey.substring(0, 10)}...)` : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Gemini API key not configured. Please add your API key in Settings.' 
          });
        }

        const geminiClient = new GeminiClient({ apiKey, defaultModel: model });
        
        try {
          result = await geminiClient.chat(messages, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens || options.maxTokens,
            topP: options.top_p || options.topP,
            topK: options.top_k || options.topK,
            systemInstruction: options.systemInstruction
          });
          
          res.json({
            success: true,
            message: result.message,
            finishReason: result.finishReason,
            usage: result.usage,
            cost: result.cost,
            model: result.model
          });
        } catch (error) {
          console.error('[Chat] Gemini error:', error);
          res.status(500).json({
            success: false,
            error: error.message,
            details: error.response?.data || error.stack
          });
        }

      } else if (model.startsWith('gpt-') || model.startsWith('o1')) {
        // OpenAI models
        const { OpenAIClient } = require('./api');
        const apiKey = await securityService.getAPIKey('openai');
        
        console.log('[Chat] OpenAI API key:', apiKey ? `Found (${apiKey.substring(0, 10)}...)` : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'OpenAI API key not configured. Please add your API key in Settings.' 
          });
        }

        const openaiClient = new OpenAIClient({ apiKey, defaultModel: model });
        
        try {
          result = await openaiClient.chat(messages, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens || options.maxTokens,
            topP: options.top_p || options.topP,
            presencePenalty: options.presence_penalty || options.presencePenalty,
            frequencyPenalty: options.frequency_penalty || options.frequencyPenalty
          });
          
          res.json({
            success: true,
            message: result.message,
            finishReason: result.finishReason,
            usage: result.usage,
            cost: result.cost,
            model: result.model
          });
        } catch (error) {
          console.error('[Chat] OpenAI error:', error);
          res.status(500).json({
            success: false,
            error: error.message,
            details: error.response?.data || error.stack
          });
        }

      } else if (model.startsWith('claude-')) {
        // Anthropic Claude models
        const { ClaudeClient } = require('./api');
        const apiKey = await securityService.getAPIKey('anthropic');
        
        console.log('[Chat] Claude API key:', apiKey ? `Found (${apiKey.substring(0, 10)}...)` : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Anthropic API key not configured. Please add your API key in Settings.' 
          });
        }

        const claudeClient = new ClaudeClient({ apiKey, defaultModel: model });
        
        try {
          result = await claudeClient.chat(messages, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens || options.maxTokens,
            topP: options.top_p || options.topP,
            topK: options.top_k || options.topK,
            systemPrompt: options.systemInstruction || options.systemPrompt
          });
          
          res.json({
            success: true,
            message: result.message,
            stopReason: result.stopReason,
            usage: result.usage,
            cost: result.cost,
            model: result.model
          });
        } catch (error) {
          console.error('[Chat] Claude error:', error);
          res.status(500).json({
            success: false,
            error: error.message,
            details: error.response?.data || error.stack
          });
        }

      } else if (model.startsWith('command-')) {
        // Cohere models
        const { CohereClient } = require('./api');
        const apiKey = await securityService.getAPIKey('cohere');
        
        console.log('[Chat] Cohere API key:', apiKey ? `Found (${apiKey.substring(0, 10)}...)` : 'Not found');
        
        if (!apiKey) {
          return res.status(401).json({ 
            success: false, 
            error: 'Cohere API key not configured. Please add your API key in Settings.' 
          });
        }

        const cohereClient = new CohereClient({ apiKey, defaultModel: model });
        
        try {
          result = await cohereClient.chat(messages, {
            model: model,
            temperature: options.temperature,
            maxTokens: options.max_tokens || options.maxTokens
          });
          
          res.json({
            success: true,
            message: result.message,
            finishReason: result.finishReason,
            usage: result.usage,
            cost: result.cost,
            model: result.model
          });
        } catch (error) {
          console.error('[Chat] Cohere error:', error);
          res.status(500).json({
            success: false,
            error: error.message,
            details: error.response?.data || error.stack
          });
        }

      } else if (model.startsWith('ollama-')) {
        // Ollama local/cloud models
        const modelName = model.replace('ollama-', '');
        
        // Convert messages to Ollama format
        const ollamaMessages = messages.map(msg => ({
          role: msg.role,
          content: msg.content
        }));
        
        let response = null;
        let clientType = 'unknown';
        
        // Try UnifiedOllamaClient first
        try {
          const UnifiedOllamaClient = require('./llm/UnifiedOllamaClient');
          const ollamaClient = new UnifiedOllamaClient();
          await ollamaClient.initialize();
          
          response = await ollamaClient.chat(
            modelName,
            ollamaMessages,
            {
              temperature: options.temperature || 0.7,
              top_p: options.top_p || options.topP || 0.9,
              top_k: options.top_k || options.topK || 40,
              max_tokens: options.max_tokens || options.maxTokens || 2048
            }
          );
          
          clientType = ollamaClient.getActiveClientType();
          console.log('[Chat] Used UnifiedOllamaClient:', clientType);
        } catch (unifiedError) {
          console.log('[Chat] UnifiedOllamaClient failed, trying direct local connection:', unifiedError.message);
          
          // Fallback: Try direct local Ollama connection
          try {
            const axios = require('axios');
            const localResponse = await axios.post('http://localhost:11434/api/chat', {
              model: modelName,
              messages: ollamaMessages,
              stream: false,
              options: {
                temperature: options.temperature || 0.7,
                top_p: options.top_p || options.topP || 0.9,
                top_k: options.top_k || options.topK || 40,
                num_predict: options.max_tokens || options.maxTokens || 2048
              }
            }, {
              timeout: 60000
            });
            
            response = {
              message: localResponse.data.message,
              promptEvalCount: localResponse.data.prompt_eval_count || 0,
              evalCount: localResponse.data.eval_count || 0
            };
            
            clientType = 'local-direct';
            console.log('[Chat] Used direct local Ollama connection');
          } catch (localError) {
            console.error('[Chat] Both UnifiedClient and direct local failed');
            console.error('[Chat] UnifiedClient error:', unifiedError);
            console.error('[Chat] Local error:', localError);
            console.error('[Chat] Local error code:', localError.code);
            console.error('[Chat] Local error response:', localError.response?.data);
            
            let errorMessage = 'Ollama is not available. Please make sure Ollama is running (ollama serve) or set OLLAMA_API_KEY for cloud access.';
            if (localError.code === 'ECONNREFUSED') {
              errorMessage = 'Local Ollama is not running. Start it with "ollama serve" or configure cloud API key.';
            } else if (localError.response) {
              errorMessage = `Ollama error: ${localError.response.data?.error || localError.response.statusText || 'Unknown error'}`;
            } else if (localError.code === 'ETIMEDOUT' || localError.code === 'ECONNABORTED') {
              errorMessage = 'Ollama request timed out. The model might be loading or the request is too complex.';
            }
            
            return res.status(500).json({
              success: false,
              error: errorMessage,
              details: `UnifiedClient: ${unifiedError.message}, Local: ${localError.message}`,
              errorCode: localError.code,
              errorResponse: localError.response?.data
            });
          }
        }
        
        // If we got a response, return it
        if (response) {
          res.json({
            success: true,
            message: {
              role: 'assistant',
              content: response.message.content
            },
            model: modelName,
            usage: {
              promptTokens: response.promptEvalCount || 0,
              completionTokens: response.evalCount || 0,
              totalTokens: (response.promptEvalCount || 0) + (response.evalCount || 0)
            },
            clientType: clientType
          });
        }

      } else {
        // Unknown model provider
        res.status(400).json({ 
          success: false, 
          error: `Unsupported model: ${model}. Please use Ollama, OpenAI, Gemini, Claude, or Cohere models.` 
        });
      }
    } catch (error) {
      console.error('[Chat] Error:', error);
      console.error('[Chat] Stack:', error.stack);
      
      res.status(500).json({ 
        success: false, 
        error: error.message,
        details: error.stack
      });
    }
  });

  // Chat Management Endpoints

  // Create new chat session
  expressApp.post('/api/chat/sessions', (req, res) => {
    try {
      const { model, title, tags } = req.body;
      
      if (!model) {
        return res.status(400).json({
          success: false,
          error: 'Model is required'
        });
      }

      const chat = chatManager.createChat(model, { title, tags });
      
      res.json({
        success: true,
        chat: {
          id: chat.id,
          model: chat.model,
          title: chat.metadata.title,
          messageCount: 0,
          messageLimit: chatManager.MESSAGE_LIMIT,
          remainingMessages: chatManager.MESSAGE_LIMIT
        }
      });
    } catch (error) {
      console.error('[Chat Sessions] Create error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Get chat session
  expressApp.get('/api/chat/sessions/:chatId', (req, res) => {
    try {
      const chat = chatManager.getChat(req.params.chatId);
      
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      res.json({
        success: true,
        chat: {
          id: chat.id,
          model: chat.model,
          title: chat.metadata.title,
          messages: chat.messages,
          messageCount: chat.messages.length,
          messageLimit: chatManager.MESSAGE_LIMIT,
          remainingMessages: chatManager.MESSAGE_LIMIT - chat.messages.length,
          createdAt: chat.metadata.createdAt,
          updatedAt: chat.metadata.updatedAt,
          totalCost: chat.metadata.totalCost,
          totalTokens: chat.metadata.totalTokens,
          summary: chat.summary
        }
      });
    } catch (error) {
      console.error('[Chat Sessions] Get error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // List all chat sessions
  expressApp.get('/api/chat/sessions', (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const chats = chatManager.listChats(limit);
      
      res.json({
        success: true,
        chats: chats,
        total: chats.length
      });
    } catch (error) {
      console.error('[Chat Sessions] List error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Generate chat summary
  expressApp.post('/api/chat/sessions/:chatId/summarize', async (req, res) => {
    try {
      const chat = chatManager.getChat(req.params.chatId);
      
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      // Get appropriate client for summarization
      let llmClient;
      const model = chat.model;

      if (model.startsWith('gemini-')) {
        const { GeminiClient } = require('./api');
        const apiKey = await securityService.getAPIKey('gemini');
        if (!apiKey) {
          throw new Error('Gemini API key not configured');
        }
        llmClient = new GeminiClient({ apiKey });
      } else if (model.startsWith('gpt-') || model.startsWith('o1')) {
        const { OpenAIClient } = require('./api');
        const apiKey = await securityService.getAPIKey('openai');
        if (!apiKey) {
          throw new Error('OpenAI API key not configured');
        }
        llmClient = new OpenAIClient({ apiKey });
      } else if (model.startsWith('claude-')) {
        const { ClaudeClient } = require('./api');
        const apiKey = await securityService.getAPIKey('anthropic');
        if (!apiKey) {
          throw new Error('Anthropic API key not configured');
        }
        llmClient = new ClaudeClient({ apiKey });
      } else {
        throw new Error('Summarization not supported for this model type');
      }

      const summary = await chatManager.generateSummary(req.params.chatId, llmClient);
      
      res.json({
        success: true,
        summary: summary
      });
    } catch (error) {
      console.error('[Chat Sessions] Summarize error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Continue from previous chat
  expressApp.post('/api/chat/sessions/:chatId/continue', async (req, res) => {
    try {
      const { model } = req.body;
      
      if (!model) {
        return res.status(400).json({
          success: false,
          error: 'Model is required'
        });
      }

      // Get appropriate client for summarization
      let llmClient;

      if (model.startsWith('gemini-')) {
        const { GeminiClient } = require('./api');
        const apiKey = await securityService.getAPIKey('gemini');
        if (!apiKey) {
          throw new Error('Gemini API key not configured');
        }
        llmClient = new GeminiClient({ apiKey });
      } else if (model.startsWith('gpt-') || model.startsWith('o1')) {
        const { OpenAIClient } = require('./api');
        const apiKey = await securityService.getAPIKey('openai');
        if (!apiKey) {
          throw new Error('OpenAI API key not configured');
        }
        llmClient = new OpenAIClient({ apiKey });
      } else if (model.startsWith('claude-')) {
        const { ClaudeClient } = require('./api');
        const apiKey = await securityService.getAPIKey('anthropic');
        if (!apiKey) {
          throw new Error('Anthropic API key not configured');
        }
        llmClient = new ClaudeClient({ apiKey });
      } else {
        throw new Error('Summarization not supported for this model type');
      }

      const newChat = await chatManager.continueFromChat(req.params.chatId, model, llmClient);
      
      res.json({
        success: true,
        chat: {
          id: newChat.id,
          model: newChat.model,
          title: newChat.metadata.title,
          messages: newChat.messages,
          messageCount: newChat.messages.length,
          messageLimit: chatManager.MESSAGE_LIMIT,
          remainingMessages: chatManager.MESSAGE_LIMIT - newChat.messages.length,
          continuedFrom: newChat.metadata.continuedFrom
        }
      });
    } catch (error) {
      console.error('[Chat Sessions] Continue error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Delete chat session
  expressApp.delete('/api/chat/sessions/:chatId', (req, res) => {
    try {
      const deleted = chatManager.deleteChat(req.params.chatId);
      
      res.json({
        success: true,
        deleted: deleted
      });
    } catch (error) {
      console.error('[Chat Sessions] Delete error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Export chat session
  expressApp.get('/api/chat/sessions/:chatId/export', (req, res) => {
    try {
      const format = req.query.format || 'json';
      const exported = chatManager.exportChat(req.params.chatId, format);
      
      let contentType;
      let filename;
      
      switch (format) {
        case 'markdown':
          contentType = 'text/markdown';
          filename = `chat_${req.params.chatId}.md`;
          break;
        case 'text':
          contentType = 'text/plain';
          filename = `chat_${req.params.chatId}.txt`;
          break;
        default:
          contentType = 'application/json';
          filename = `chat_${req.params.chatId}.json`;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(exported);
    } catch (error) {
      console.error('[Chat Sessions] Export error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Get chat statistics
  expressApp.get('/api/chat/stats', (req, res) => {
    try {
      const stats = chatManager.getStats();
      
      res.json({
        success: true,
        stats: stats
      });
    } catch (error) {
      console.error('[Chat Stats] Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // Image Generation API endpoint
  expressApp.post('/api/generate/image', async (req, res) => {
    try {
      const { model, prompt, negativePrompt, width, height, steps, cfgScale, seed, batchSize, provider } = req.body;
      
      if (!model || !prompt) {
        return res.status(400).json({ 
          success: false, 
          error: 'Model and prompt are required' 
        });
      }

      console.log('[Image Generation] Request:', { model, provider, prompt: prompt.substring(0, 50) + '...' });

      // For now, return a placeholder response
      // TODO: Implement actual image generation with different providers
      res.json({
        success: true,
        message: 'Image generation endpoint is ready. Actual generation will be implemented based on the provider.',
        images: Array.from({ length: batchSize || 1 }, (_, i) => ({
          id: `${Date.now()}-${i}`,
          url: null,
          data: null,
          status: 'pending',
          message: 'Image generation is not yet fully implemented. This is a placeholder response.'
        })),
        provider,
        model
      });
      
    } catch (error) {
      console.error('Image generation error:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  });

  // Video Generation API endpoint
  expressApp.post('/api/generate/video', async (req, res) => {
    try {
      const { model, prompt, duration, fps, width, height } = req.body;
      
      if (!model || !prompt) {
        return res.status(400).json({ 
          success: false, 
          error: 'Model and prompt are required' 
        });
      }

      console.log('[Video Generation] Request:', { model, prompt: prompt.substring(0, 50) + '...' });

      // Placeholder response
      res.json({
        success: true,
        message: 'Video generation endpoint is ready. Actual generation will be implemented.',
        video: {
          id: Date.now().toString(),
          url: null,
          status: 'pending',
          message: 'Video generation is not yet fully implemented. This is a placeholder response.'
        },
        model
      });
      
    } catch (error) {
      console.error('Video generation error:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  });

  expressApp.get('/api/security/trusted-sources', (req, res) => {
    try {
      const sources = securityService.getTrustedSources();
      res.json({ success: true, sources });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/trusted-sources', (req, res) => {
    try {
      const { domain } = req.body;
      if (!domain) {
        return res.status(400).json({ success: false, error: 'domain is required' });
      }
      securityService.addTrustedSource(domain);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/security/trusted-sources/:domain', (req, res) => {
    try {
      securityService.removeTrustedSource(req.params.domain);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/config/store', async (req, res) => {
    try {
      const { config } = req.body;
      if (!config) {
        return res.status(400).json({ success: false, error: 'config is required' });
      }
      const result = await securityService.storeEncryptedConfig(config);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/security/config/load', async (req, res) => {
    try {
      const config = await securityService.loadEncryptedConfig();
      res.json({ success: true, config });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/credentials/export', async (req, res) => {
    try {
      const encrypted = await securityService.exportCredentials();
      res.json({ success: true, encrypted });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/security/credentials/import', async (req, res) => {
    try {
      const { encrypted } = req.body;
      if (!encrypted) {
        return res.status(400).json({ success: false, error: 'encrypted data is required' });
      }
      const result = await securityService.importCredentials(encrypted);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Privacy API endpoints
  expressApp.get('/api/privacy/settings', (req, res) => {
    try {
      const settings = securityService.getPrivacySettings();
      res.json({ success: true, settings });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/privacy/mode', async (req, res) => {
    try {
      const { mode } = req.body;
      if (!mode) {
        return res.status(400).json({ success: false, error: 'mode is required' });
      }
      await securityService.setPrivacyMode(mode);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/privacy/consent', async (req, res) => {
    try {
      const { consent } = req.body;
      if (typeof consent !== 'boolean') {
        return res.status(400).json({ success: false, error: 'consent must be a boolean' });
      }
      await securityService.setConsent(consent);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/privacy/consent/granular', async (req, res) => {
    try {
      const { dataType, consent } = req.body;
      if (!dataType || typeof consent !== 'boolean') {
        return res.status(400).json({ success: false, error: 'dataType and consent (boolean) are required' });
      }
      await securityService.setGranularConsent(dataType, consent);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/privacy/event', async (req, res) => {
    try {
      const { eventType, data } = req.body;
      if (!eventType) {
        return res.status(400).json({ success: false, error: 'eventType is required' });
      }
      await securityService.recordEvent(eventType, data || {});
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/privacy/analytics/summary', async (req, res) => {
    try {
      const summary = await securityService.getAnalyticsSummary();
      res.json({ success: true, summary });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/privacy/transparency', async (req, res) => {
    try {
      const report = await securityService.getTransparencyReport();
      res.json({ success: true, report });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/privacy/data/export', async (req, res) => {
    try {
      const data = await securityService.exportAllData();
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/privacy/data', async (req, res) => {
    try {
      const result = await securityService.deleteAllData();
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Workflow Template API endpoints
  expressApp.get('/api/templates', (req, res) => {
    try {
      const { category, tags, search, sortBy, sortOrder, limit, offset, isFavorite, isCommunity } = req.query;
      const templates = workflowService.getTemplates({
        category,
        tags: tags ? tags.split(',') : [],
        search,
        sortBy,
        sortOrder,
        limit: parseInt(limit) || 100,
        offset: parseInt(offset) || 0,
        isFavorite: isFavorite === 'true' ? true : isFavorite === 'false' ? false : null,
        isCommunity: isCommunity === 'true' ? true : isCommunity === 'false' ? false : null,
      });
      res.json({ success: true, templates });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/templates/categories', (req, res) => {
    try {
      const categories = workflowService.getTemplateCategories();
      res.json({ success: true, categories });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/templates/:id', (req, res) => {
    try {
      const { version } = req.query;
      const template = workflowService.loadTemplate(req.params.id, version);
      res.json({ success: true, template });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates', (req, res) => {
    try {
      const { workflow, metadata } = req.body;
      const result = workflowService.saveTemplate(workflow, metadata);
      res.json({ success: true, template: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.put('/api/templates/:id', (req, res) => {
    try {
      const { metadata } = req.body;
      workflowService.updateTemplateMetadata(req.params.id, metadata);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/templates/:id', (req, res) => {
    try {
      const deleted = workflowService.deleteTemplate(req.params.id);
      res.json({ success: true, deleted });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/templates/:id/versions', (req, res) => {
    try {
      const versions = workflowService.getTemplateVersions(req.params.id);
      res.json({ success: true, versions });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/templates/:id/compare', (req, res) => {
    try {
      const { version1, version2 } = req.query;
      if (!version1 || !version2) {
        return res.status(400).json({ success: false, error: 'Both version1 and version2 are required' });
      }
      const diff = workflowService.compareTemplateVersions(req.params.id, version1, version2);
      res.json({ success: true, diff });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/:id/favorite', (req, res) => {
    try {
      const isFavorite = workflowService.toggleTemplateFavorite(req.params.id);
      res.json({ success: true, isFavorite });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/:id/thumbnail', (req, res) => {
    try {
      const { imagePath } = req.body;
      workflowService.generateTemplateThumbnail(req.params.id, imagePath);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/templates/:id/analytics', (req, res) => {
    try {
      const { eventType, startDate, endDate, limit } = req.query;
      const analytics = workflowService.getTemplateAnalytics(req.params.id, {
        eventType,
        startDate: startDate ? parseInt(startDate) : null,
        endDate: endDate ? parseInt(endDate) : null,
        limit: parseInt(limit) || 100,
      });
      res.json({ success: true, analytics });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/export', (req, res) => {
    try {
      const { templateId, version } = req.body;
      const templatePackage = workflowService.exportTemplate(templateId, version);
      res.json({ success: true, template: templatePackage });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/import', (req, res) => {
    try {
      const { templatePackage } = req.body;
      const result = workflowService.importTemplate(templatePackage);
      res.json({ success: true, template: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/backup', (req, res) => {
    try {
      const { backupPath } = req.body;
      const result = workflowService.backupTemplates(backupPath);
      res.json({ success: true, backup: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/templates/restore', (req, res) => {
    try {
      const { backupPath } = req.body;
      const result = workflowService.restoreTemplates(backupPath);
      res.json({ success: true, restore: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Configuration API endpoints
  expressApp.get('/api/config', (req, res) => {
    try {
      const { key, defaultValue } = req.query;
      const value = configurationManager.get(key, defaultValue);
      res.json({ success: true, value });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/config', (req, res) => {
    try {
      const { key, value } = req.body;
      configurationManager.set(key, value);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/config/all', (req, res) => {
    try {
      const config = configurationManager.getAll();
      res.json({ success: true, config });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Session API endpoints
  expressApp.get('/api/sessions', (req, res) => {
    try {
      const sessions = sessionManager.getAllSessions();
      res.json({ success: true, sessions });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/sessions', (req, res) => {
    try {
      const { name } = req.body;
      const session = sessionManager.createSession(name);
      res.json({ success: true, session });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/sessions/active', (req, res) => {
    try {
      const session = sessionManager.getActiveSession();
      res.json({ success: true, session });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/sessions/:id', (req, res) => {
    try {
      const session = sessionManager.getSession(req.params.id);
      if (session) {
        res.json({ success: true, session });
      } else {
        res.status(404).json({ success: false, error: 'Session not found' });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/sessions/:id/messages', (req, res) => {
    try {
      const { message } = req.body;
      const result = sessionManager.addMessage(req.params.id, message);
      res.json({ success: true, message: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/sessions/:id', (req, res) => {
    try {
      const deleted = sessionManager.deleteSession(req.params.id);
      res.json({ success: true, deleted });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Workflow Optimization API endpoints
  expressApp.post('/api/workflow/optimize', (req, res) => {
    try {
      const { workflow, options } = req.body;
      const result = workflowService.optimizeWorkflow(workflow, options);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/workflow/auto-layout', (req, res) => {
    try {
      const { workflow } = req.body;
      const optimized = workflowService.autoLayoutWorkflow(workflow);
      res.json({ success: true, workflow: optimized });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/workflow/suggestions', (req, res) => {
    try {
      const { workflow } = req.body;
      const suggestions = workflowService.getWorkflowSuggestions(workflow);
      res.json({ success: true, suggestions });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Error Handling API endpoints
  expressApp.post('/api/errors/handle', async (req, res) => {
    try {
      const { error, context } = req.body;
      const result = await errorHandler.handleError(error, context);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/errors/recover', async (req, res) => {
    try {
      const { error, context } = req.body;
      const result = await errorRecoveryService.attemptRecovery(error, context);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/errors/execute-strategy', async (req, res) => {
    try {
      const { strategyId, error, context } = req.body;
      const result = await errorRecoveryService.executeStrategy(strategyId, error, context);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/errors/history', (req, res) => {
    try {
      const { limit } = req.query;
      const history = errorHandler.getErrorHistory(parseInt(limit) || 50);
      res.json({ success: true, history });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/errors/statistics', (req, res) => {
    try {
      const stats = errorHandler.getErrorStatistics();
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/errors/recovery-stats', (req, res) => {
    try {
      const stats = errorRecoveryService.getStatistics();
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/errors/clear-attempts', (req, res) => {
    try {
      errorRecoveryService.clearAllAttempts();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Debugging API endpoints
  expressApp.get('/api/debug/logs/:promptId', (req, res) => {
    try {
      const logs = executionLogger.getExecutionLogs(req.params.promptId);
      res.json({ success: true, logs });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/logs/recent', (req, res) => {
    try {
      const { limit } = req.query;
      const logs = executionLogger.getRecentLogs(parseInt(limit) || 100);
      res.json({ success: true, logs });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/debug/logs/search', (req, res) => {
    try {
      const { query, options } = req.body;
      const logs = executionLogger.searchLogs(query, options);
      res.json({ success: true, logs });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/debug/logs', (req, res) => {
    try {
      executionLogger.clearLogs();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/profile/:promptId', (req, res) => {
    try {
      const profile = performanceProfiler.getExecutionProfile(req.params.promptId);
      res.json({ success: true, profile });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/profile/statistics', (req, res) => {
    try {
      const stats = performanceProfiler.getAggregateStatistics();
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/profile/bottlenecks', (req, res) => {
    try {
      const { limit } = req.query;
      const bottlenecks = performanceProfiler.getBottlenecks(parseInt(limit) || 10);
      res.json({ success: true, bottlenecks });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/profile/recommendations', (req, res) => {
    try {
      const recommendations = performanceProfiler.getRecommendations();
      res.json({ success: true, recommendations });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/profile/export', (req, res) => {
    try {
      const data = performanceProfiler.exportProfiles();
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/debug/profile', (req, res) => {
    try {
      performanceProfiler.clearProfiles();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/current', (req, res) => {
    try {
      const snapshot = resourceMonitor.getCurrentSnapshot();
      res.json({ success: true, resources: snapshot });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/:promptId', (req, res) => {
    try {
      // For now, return current snapshot
      // In a full implementation, we'd track per-execution resources
      const snapshot = resourceMonitor.getCurrentSnapshot();
      res.json({ success: true, resources: snapshot });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/history', (req, res) => {
    try {
      const { limit } = req.query;
      const history = resourceMonitor.getHistory(parseInt(limit) || null);
      res.json({ success: true, history });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/statistics', (req, res) => {
    try {
      const { startTime, endTime } = req.query;
      const stats = resourceMonitor.getStatistics(
        startTime ? parseInt(startTime) : null,
        endTime ? parseInt(endTime) : null
      );
      res.json({ success: true, statistics: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/peak', (req, res) => {
    try {
      const peak = resourceMonitor.getPeakUsage();
      res.json({ success: true, peak });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/debug/resources/export', (req, res) => {
    try {
      const { format } = req.query;
      const data = resourceMonitor.exportData(format || 'json');
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=resource-monitor.csv');
        res.send(data);
      } else {
        res.json({ success: true, data });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/debug/resources/history', (req, res) => {
    try {
      resourceMonitor.clearHistory();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/debug/resources/thresholds', (req, res) => {
    try {
      const { thresholds } = req.body;
      resourceMonitor.setThresholds(thresholds);
      res.json({ success: true, thresholds: resourceMonitor.getThresholds() });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Database Management API endpoints
  expressApp.get('/api/database/status', (req, res) => {
    try {
      const stats = databaseManager.getStatistics();
      res.json({ success: true, status: stats });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/backup', async (req, res) => {
    try {
      const { label } = req.body;
      const result = await databaseManager.createBackup(label);
      res.json({ success: true, backup: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/database/backups', (req, res) => {
    try {
      const backups = databaseManager.listBackups();
      res.json({ success: true, backups });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/restore', async (req, res) => {
    try {
      const { backupPath } = req.body;
      const result = await databaseManager.restoreFromBackup(backupPath);
      res.json({ success: true, restore: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/integrity-check', async (req, res) => {
    try {
      const result = await databaseManager.checkIntegrity();
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/repair', async (req, res) => {
    try {
      const result = await databaseManager.repairDatabase();
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/export', async (req, res) => {
    try {
      const { outputPath } = req.body;
      const result = await databaseManager.exportToJSON(outputPath);
      res.json({ success: true, export: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/import', async (req, res) => {
    try {
      const { inputPath } = req.body;
      const result = await databaseManager.importFromJSON(inputPath);
      res.json({ success: true, import: result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/database/optimize', async (req, res) => {
    try {
      const result = await databaseManager.optimize();
      res.json(result);
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.delete('/api/database/backups/:backupName', (req, res) => {
    try {
      const backups = databaseManager.listBackups();
      const backup = backups.find(b => b.name === req.params.backupName);
      
      if (!backup) {
        return res.status(404).json({ success: false, error: 'Backup not found' });
      }

      const fs = require('fs');
      fs.unlinkSync(backup.path);
      
      // Also delete WAL and SHM files
      const walPath = `${backup.path}-wal`;
      const shmPath = `${backup.path}-shm`;
      if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
      if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);

      res.json({ success: true, deleted: backup.name });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Ollama Installation API endpoints
  const activeInstallations = {};

  expressApp.post('/api/ollama/install', async (req, res) => {
    try {
      const { modelName } = req.body;
      
      if (!modelName) {
        return res.status(400).json({ success: false, error: 'modelName is required' });
      }

      // Check if Ollama is installed
      const ollamaInstalled = await hardwareUtils.isOllamaInstalled();
      if (!ollamaInstalled) {
        return res.status(400).json({ 
          success: false, 
          error: 'Ollama is not installed. Please install Ollama first.' 
        });
      }

      const installId = Date.now().toString();
      const child = require('child_process').spawn('ollama', ['pull', modelName]);
      
      activeInstallations[installId] = {
        process: child,
        modelName,
        status: 'running',
        progress: 0,
        startTime: Date.now()
      };

      res.json({
        success: true,
        message: `Started installing model ${modelName}. This may take some time.`,
        installId
      });

      // Parse stdout for progress
      child.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(`Ollama install output: ${output}`);
        
        // Extract percentage from output (e.g., "pulling manifest... 23.45%")
        const percentMatch = output.match(/(\d+(?:\.\d+)?)\s*%/);
        if (percentMatch) {
          const progress = parseFloat(percentMatch[1]);
          activeInstallations[installId].progress = progress;
        }
      });

      child.stderr.on('data', (data) => {
        console.error(`Ollama install error: ${data.toString()}`);
      });

      child.on('close', (code) => {
        if (code === 0) {
          activeInstallations[installId].status = 'completed';
          activeInstallations[installId].progress = 100;
          activeInstallations[installId].exitCode = code;
        } else {
          activeInstallations[installId].status = 'failed';
          activeInstallations[installId].exitCode = code;
        }
      });

    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.get('/api/ollama/install/:installId', (req, res) => {
    try {
      const installation = activeInstallations[req.params.installId];
      
      if (!installation) {
        return res.status(404).json({ 
          success: false, 
          error: 'Installation not found' 
        });
      }

      res.json({
        success: true,
        modelName: installation.modelName,
        status: installation.status,
        progress: installation.progress || 0,
        exitCode: installation.exitCode
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/ollama/install/:installId/cancel', (req, res) => {
    try {
      const installation = activeInstallations[req.params.installId];
      
      if (!installation) {
        return res.status(404).json({ 
          success: false, 
          error: 'Installation not found' 
        });
      }

      if (installation.status === 'running' && installation.process) {
        installation.process.kill();
        installation.status = 'cancelled';
        return res.json({
          success: true,
          message: `Installation of ${installation.modelName} has been cancelled`
        });
      }

      return res.status(400).json({
        success: false,
        error: `Installation is ${installation.status} and cannot be cancelled`
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  expressApp.post('/api/ollama/uninstall', async (req, res) => {
    try {
      const { modelName } = req.body;
      
      if (!modelName) {
        return res.status(400).json({ success: false, error: 'modelName is required' });
      }

      // Check if Ollama is installed
      const ollamaInstalled = await hardwareUtils.isOllamaInstalled();
      if (!ollamaInstalled) {
        return res.status(400).json({ 
          success: false, 
          error: 'Ollama is not installed' 
        });
      }

      const util = require('util');
      const exec = util.promisify(require('child_process').exec);
      
      await exec(`ollama rm ${modelName}`);
      
      res.json({
        success: true,
        message: `Model ${modelName} has been uninstalled`
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // HuggingFace Download API endpoint
  expressApp.post('/api/huggingface/download', async (req, res) => {
    try {
      const { modelId, downloadPath, useOllama } = req.body;
      
      if (!modelId) {
        return res.status(400).json({ success: false, error: 'modelId is required' });
      }

      const path = require('path');
      const os = require('os');
      
      // Default download path
      const modelPath = downloadPath || path.join(os.homedir(), '.cache', 'huggingface', 'models');
      
      const result = await hardwareUtils.downloadHuggingFaceModel(
        modelId,
        modelPath,
        useOllama !== false
      );

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error || 'Failed to download model'
        });
      }

      res.json({
        success: true,
        message: result.message,
        warning: result.warning
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  const PORT = process.env.PORT || 3000;
  const server = expressApp.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Trying alternative port...`);
      const altPort = PORT + 1;
      expressApp.listen(altPort, () => {
        console.log(`Backend server running on port ${altPort}`);
      });
    } else {
      console.error('Failed to start backend server:', err);
    }
  });
}

// WebSocket server for real-time updates
function createWebSocketServer() {
  try {
    wss = new WebSocketServer({ port: 3001 });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    // Send initial queue status
    ws.send(JSON.stringify({
      type: 'status',
      data: workflowQueue.getStatus(),
    }));

    // Send initial resource status
    resourceManager.getCurrentResources().then(resources => {
      ws.send(JSON.stringify({
        type: 'resource-update',
        data: resources,
      }));
    });

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('Received:', data);
        
        // Handle client messages if needed
        if (data.type === 'subscribe') {
          ws.clientId = data.client_id;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  // Broadcast queue events to all connected clients
  workflowQueue.on('queue-updated', (data) => {
    broadcast({ type: 'queue-updated', data });
  });

  workflowQueue.on('execution-started', (data) => {
    broadcast({ type: 'execution-started', data });
    executionHistory.updateExecution(data.prompt_id, {
      status: 'running',
      startedAt: Date.now(),
    });
  });

  // Handle workflow execution
  workflowQueue.on('ready-for-execution', async (item) => {
    try {
      // Execute workflow
      const results = await workflowExecutor.execute(item.workflow, {
        promptId: item.prompt_id,
        metadata: item.options.extra_data,
        progressCallback: (progress, currentNode) => {
          workflowQueue.updateProgress(progress, currentNode, item.prompt_id);
        },
      });

      // Mark as complete
      workflowQueue.completeExecution(results, item.prompt_id);
    } catch (error) {
      console.error('Workflow execution error:', error);
      workflowQueue.failExecution(error, item.prompt_id);
    }
  });

  workflowQueue.on('execution-progress', (data) => {
    broadcast({ type: 'execution-progress', data });
    executionHistory.updateExecution(data.prompt_id, {
      progress: data.progress,
      currentNode: data.currentNode,
    });
  });

  workflowQueue.on('execution-completed', (data) => {
    broadcast({ type: 'execution-completed', data });
    executionHistory.updateExecution(data.prompt_id, {
      status: 'completed',
      completedAt: Date.now(),
    });
    executionHistory.saveResults(data.prompt_id, data.results);
  });

  workflowQueue.on('execution-failed', (data) => {
    broadcast({ type: 'execution-failed', data });
    executionHistory.updateExecution(data.prompt_id, {
      status: 'failed',
      completedAt: Date.now(),
      error: data.error,
    });
  });

  workflowQueue.on('execution-cancelled', (data) => {
    broadcast({ type: 'execution-cancelled', data });
  });

  // Resource manager events
  resourceManager.on('resource-update', (data) => {
    broadcast({ type: 'resource-update', data });
  });

    console.log('WebSocket server running on port 3001');
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      console.error('Port 3001 is already in use. WebSocket server not started.');
      console.warn('Some real-time features may not work.');
    } else {
      console.error('Failed to start WebSocket server:', error);
    }
  }
}

// Configuration IPC handlers
ipcMain.handle('get-config', async (event, key, defaultValue) => {
  try {
    return configurationManager.get(key, defaultValue);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('set-config', async (event, key, value) => {
  try {
    configurationManager.set(key, value);
    return true;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-all-config', async () => {
  try {
    return configurationManager.getAll();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('reset-config', async () => {
  try {
    configurationManager.reset();
    return true;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('export-config', async (event, filePath) => {
  try {
    return configurationManager.export(filePath);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('import-config', async (event, filePath) => {
  try {
    return configurationManager.import(filePath);
  } catch (error) {
    throw error;
  }
});

// Session IPC handlers
ipcMain.handle('create-session', async (event, name) => {
  try {
    return sessionManager.createSession(name);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-session', async (event, sessionId) => {
  try {
    return sessionManager.getSession(sessionId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-all-sessions', async () => {
  try {
    return sessionManager.getAllSessions();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-active-session', async () => {
  try {
    return sessionManager.getActiveSession();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('set-active-session', async (event, sessionId) => {
  try {
    return sessionManager.setActiveSession(sessionId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('add-message', async (event, sessionId, message) => {
  try {
    return sessionManager.addMessage(sessionId, message);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('update-session-name', async (event, sessionId, name) => {
  try {
    return sessionManager.updateSessionName(sessionId, name);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('delete-session', async (event, sessionId) => {
  try {
    return sessionManager.deleteSession(sessionId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('clear-session', async (event, sessionId) => {
  try {
    return sessionManager.clearSession(sessionId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('export-session', async (event, sessionId, exportPath) => {
  try {
    return sessionManager.exportSession(sessionId, exportPath);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('import-session', async (event, importPath) => {
  try {
    return sessionManager.importSession(importPath);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-session-statistics', async (event, sessionId) => {
  try {
    return sessionManager.getSessionStatistics(sessionId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('search-sessions', async (event, query) => {
  try {
    return sessionManager.searchSessions(query);
  } catch (error) {
    throw error;
  }
});

// Backward compatibility IPC handlers
ipcMain.handle('convert-chat-to-workflow', async (event, message) => {
  try {
    return backwardCompatibility.convertChatMessageToWorkflow(message);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-compatibility-info', async () => {
  try {
    return backwardCompatibility.getCompatibilityInfo();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('is-feature-available', async (event, featureName) => {
  try {
    return backwardCompatibility.isFeatureAvailable(featureName);
  } catch (error) {
    throw error;
  }
});

// Broadcast message to all connected WebSocket clients
function broadcast(message) {
  if (!wss || !wss.clients) {
    // WebSocket server not initialized yet
    return;
  }
  
  try {
    const messageStr = JSON.stringify(message);
    wss.clients.forEach(client => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(messageStr);
      }
    });
  } catch (error) {
    console.error('Broadcast error:', error);
  }
}

// Create main Electron window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Load React app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../build/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Initialize Python bridge
// Initialize database
async function initializeDatabase() {
  try {
    databaseManager = new DatabaseManager();
    registerMigrations(databaseManager);
    await databaseManager.initialize();
    console.log('Database initialized');
  } catch (error) {
    console.error('Failed to initialize database:', error.message);
    console.warn('Running without database support. Some features may be limited.');
    // Create a mock database manager for development
    databaseManager = {
      isInitialized: false,
      saveWorkflow: async () => console.warn('Database not available'),
      getWorkflow: async () => null,
      listWorkflows: async () => [],
      deleteWorkflow: async () => console.warn('Database not available'),
      savePromptHistory: async () => console.warn('Database not available'),
      getPromptHistory: async () => [],
      close: async () => {},
    };
  }
}

async function initializePythonBridge() {
  // Skip Python bridge if explicitly disabled or if Python is not available
  if (process.env.SKIP_PYTHON === 'true') {
    console.log('Python bridge skipped (SKIP_PYTHON=true)');
    pythonBridge = null;
    return;
  }

  try {
    console.log('Attempting to initialize Python bridge...');
    pythonBridge = new PythonBridge();
    
    // Set a shorter timeout for initialization
    const initPromise = pythonBridge.initialize();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Python initialization timeout')), 5000)
    );
    
    await Promise.race([initPromise, timeoutPromise]);
    console.log('Python bridge initialized successfully');
  } catch (error) {
    console.warn('Python bridge initialization failed (optional):', error.message);
    console.log('Workflow editor will work without Python bridge');
    pythonBridge = null;
    // Don't throw - Python bridge is optional for workflow editor
  }
}

// Initialize model registry
async function initializeModelRegistry() {
  modelRegistry = new ModelRegistry();
  await modelRegistry.initialize();
  console.log('Model registry initialized');
}

// Initialize hardware utils
function initializeHardwareUtils() {
  hardwareUtils = new HardwareUtils();
  console.log('Hardware utilities initialized');
}

// Initialize resource manager
async function initializeResourceManager() {
  resourceManager = new ResourceManager(hardwareUtils);
  await resourceManager.initialize();
  
  // Start monitoring
  resourceManager.startMonitoring(2000); // Every 2 seconds
  
  // Listen for resource warnings
  resourceManager.on('resource-warning', (warning) => {
    console.warn('Resource warning:', warning);
    try {
      broadcast({ type: 'resource-warning', data: warning });
    } catch (error) {
      console.error('Resource monitoring error:', error.message);
    }
  });
  
  resourceManager.on('model-loaded', (data) => {
    try {
      broadcast({ type: 'model-loaded', data });
    } catch (error) {
      console.error('Resource monitoring error:', error.message);
    }
  });
  
  resourceManager.on('model-unloaded', (data) => {
    try {
      broadcast({ type: 'model-unloaded', data });
    } catch (error) {
      console.error('Resource monitoring error:', error.message);
    }
  });
  
  console.log('Resource manager initialized');
}

// Initialize cloud GPU service
function initializeCloudGPUService() {
  cloudGPUService = new CloudGPUService();
  
  const config = {
    runpod: {
      apiKey: process.env.RUNPOD_API_KEY,
    },
    vastai: {
      apiKey: process.env.VASTAI_API_KEY,
    },
  };
  
  cloudGPUService.initialize(config);
  
  // Listen for cloud GPU events
  cloudGPUService.on('job-started', (data) => {
    console.log('Cloud GPU job started:', data);
    broadcast({ type: 'cloud-job-started', data });
  });
  
  cloudGPUService.on('job-completed', (data) => {
    console.log('Cloud GPU job completed:', data);
    broadcast({ type: 'cloud-job-completed', data });
  });
  
  cloudGPUService.on('job-failed', (data) => {
    console.error('Cloud GPU job failed:', data);
    broadcast({ type: 'cloud-job-failed', data });
  });
  
  console.log('Cloud GPU service initialized');
}

// Initialize model downloader
function initializeModelDownloader() {
  modelDownloader = new ModelDownloader(modelRegistry);
  console.log('Model downloader initialized');
}

// Initialize security service
async function initializeSecurityService() {
  securityService = new SecurityService();
  await securityService.initialize();
  console.log('Security service initialized');

  try {
    const ollamaKey = await securityService.getAPIKey('ollama');
    if (ollamaKey) {
      process.env.OLLAMA_API_KEY = ollamaKey;
      console.log('OLLAMA_API_KEY configured from secure storage');
    }
  } catch (e) {
    console.warn('Unable to load Ollama API key from secure storage:', e.message);
  }
}

// Initialize chat manager
function initializeChatManager() {
  chatManager = new ChatManager();
  console.log('Chat manager initialized');
}

// Initialize workflow queue
function initializeWorkflowQueue() {
  workflowQueue = new WorkflowQueue({
    maxConcurrentExecutions: parseInt(process.env.MAX_CONCURRENT_EXECUTIONS) || 1,
    enablePriorityScheduling: process.env.ENABLE_PRIORITY_SCHEDULING !== 'false',
    maxQueueSize: parseInt(process.env.MAX_QUEUE_SIZE) || 100,
    maxHistorySize: parseInt(process.env.MAX_HISTORY_SIZE) || 100,
  });
  console.log('Workflow queue initialized with max concurrent:', workflowQueue.maxConcurrentExecutions);
}

// Initialize node registry
function initializeNodeRegistry() {
  nodeRegistry = new NodeRegistry();
  
  // Register ComfyUI core nodes first
  nodeRegistry.registerComfyUINodes();
  
  // Load built-in nodes
  const nodesPath = path.join(__dirname, 'workflow', 'nodes');
  nodeRegistry.loadNodesFromDirectory(nodesPath);
  
  console.log('Node registry initialized with', nodeRegistry.getStatistics().totalNodes, 'nodes');
  console.log('Categories:', nodeRegistry.getCategories().map(c => c.name).join(', '));
}

// Initialize workflow validator
function initializeWorkflowValidator() {
  workflowValidator = new WorkflowValidator(nodeRegistry);
  console.log('Workflow validator initialized');
}

// Initialize execution history
function initializeExecutionHistory() {
  executionHistory = new ExecutionHistory();
  executionHistory.initialize();
  console.log('Execution history initialized');
}

// Initialize workflow executor
function initializeWorkflowExecutor() {
  workflowExecutor = new WorkflowExecutor(nodeRegistry, {
    modelRegistry,
    hardwareUtils,
    pythonBridge,
    enableCaching: true,
  });
  console.log('Workflow executor initialized');
}

// Initialize workflow service
function initializeWorkflowService() {
  workflowService = new WorkflowService(nodeRegistry, {
    modelRegistry,
    hardwareUtils,
    pythonBridge,
    enableCaching: true,
    enableProfiling: true,
  });
  console.log('Workflow service initialized');
}

// Initialize error handling
function initializeErrorHandling() {
  errorHandler = new ErrorHandler({
    cloudGPUService,
    modelRegistry,
    modelDownloader,
    resourceManager,
    logger: console,
  });
  
  errorRecoveryService = new ErrorRecoveryService(errorHandler);
  
  console.log('Error handling system initialized');
}

// Initialize integration services
async function initializeIntegrationServices() {
  // Initialize configuration manager
  configurationManager = new ConfigurationManager();
  console.log('Configuration manager initialized');
  
  // Initialize backward compatibility layer
  const services = {
    modelRegistry,
    workflowService,
    resourceManager,
  };
  backwardCompatibility = new BackwardCompatibility(services);
  console.log('Backward compatibility layer initialized');
  
  // Initialize session manager
  const sessionServices = {
    workflowService,
    backwardCompatibility,
  };
  sessionManager = new SessionManager(sessionServices);
  console.log('Session manager initialized with', sessionManager.getAllSessions().length, 'sessions');
  
  // Auto-save sessions periodically
  const saveInterval = configurationManager.get('sessions.saveInterval', 30000);
  setInterval(() => {
    sessionManager.autoSaveAll();
  }, saveInterval);
  
  // Initialize preset manager
  presetManager = new PresetManager();
  await presetManager.initialize();
  console.log('Preset manager initialized');
  
  // Initialize model management handlers (legacy)
  modelManagementHandlers = new ModelManagementHandlers();
  modelManagementHandlers.registerHandlers();
  console.log('Model management handlers initialized');
  
  // Initialize new ModelManager handlers
  modelManagerHandlers = new ModelManagerHandlers();
  modelManagerHandlers.registerHandlers();
  console.log('ModelManager handlers initialized');
  
  // Initialize Ollama handlers
  ollamaHandlers = new OllamaHandlers();
  ollamaHandlers.registerHandlers();
  console.log('Ollama handlers initialized');
  
  // Initialize workflow handlers
  workflowHandlers = new WorkflowHandlers();
  workflowHandlers.setMainWindow(mainWindow);
  workflowHandlers.registerHandlers();
  console.log('Workflow handlers initialized');
  
  // Initialize advanced workflow handlers
  advancedWorkflowHandlers.initialize(nodeRegistry, workflowExecutor);
  console.log('Advanced workflow handlers initialized');
  
  // Initialize update handlers
  registerUpdateHandlers();
  console.log('Update handlers initialized');
}

// Initialize debugging tools
const ExecutionLogger = require('./debugging/ExecutionLogger');
const PerformanceProfiler = require('./debugging/PerformanceProfiler');
const ResourceMonitor = require('./debugging/ResourceMonitor');

let executionLogger;
let performanceProfiler;
let resourceMonitor;

function initializeDebuggingTools() {
  executionLogger = new ExecutionLogger({
    logLevel: process.env.LOG_LEVEL || 'info',
    enableConsole: process.env.ENABLE_CONSOLE_LOGS !== 'false',
  });
  
  performanceProfiler = new PerformanceProfiler({
    enabled: process.env.ENABLE_PROFILING !== 'false',
  });
  
  resourceMonitor = new ResourceMonitor(hardwareUtils, {
    interval: parseInt(process.env.RESOURCE_MONITOR_INTERVAL) || 1000,
    historySize: parseInt(process.env.RESOURCE_HISTORY_SIZE) || 300,
  });
  
  // Start resource monitoring
  resourceMonitor.start();
  
  // Listen for resource warnings
  resourceMonitor.on('threshold-exceeded', (data) => {
    console.warn('Resource threshold exceeded:', data);
    broadcast({ type: 'resource-threshold-exceeded', data });
  });
  
  console.log('Debugging tools initialized');
}

// Setup Manager IPC handlers
ipcMain.handle('get-setup-status', async () => {
  try {
    return await setupManager.getSetupStatus();
  } catch (error) {
    console.error('Failed to get setup status:', error);
    return null;
  }
});

ipcMain.handle('save-setup-status', async (event, data) => {
  try {
    return await setupManager.saveSetupStatus(data);
  } catch (error) {
    console.error('Failed to save setup status:', error);
    throw error;
  }
});

ipcMain.handle('update-setup-status', async (event, updates) => {
  try {
    return await setupManager.updateSetupStatus(updates);
  } catch (error) {
    console.error('Failed to update setup status:', error);
    throw error;
  }
});

ipcMain.handle('reset-setup', async () => {
  try {
    return await setupManager.resetSetup();
  } catch (error) {
    console.error('Failed to reset setup:', error);
    return false;
  }
});

ipcMain.handle('detect-hardware', async () => {
  try {
    return await hardwareUtils.getHardwareInfo();
  } catch (error) {
    console.error('Failed to detect hardware:', error);
    throw error;
  }
});

// Settings IPC handlers
ipcMain.handle('get-settings', async () => {
  try {
    return configurationManager.getAll();
  } catch (error) {
    console.error('Failed to get settings:', error);
    return null;
  }
});

ipcMain.handle('save-settings', async (event, settings) => {
  try {
    // Merge the new settings with existing config
    const currentConfig = configurationManager.getAll();
    const updatedConfig = { ...currentConfig, ...settings };
    return configurationManager.saveConfiguration(updatedConfig);
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
});

ipcMain.handle('save-api-key', async (event, { provider, key }) => {
  try {
    await securityService.storeAPIKey(provider, key);
    return true;
  } catch (error) {
    console.error(`Failed to save API key for ${provider}:`, error);
    throw error;
  }
});

ipcMain.handle('get-api-key', async (event, provider) => {
  try {
    return await securityService.getAPIKey(provider);
  } catch (error) {
    console.error(`Failed to get API key for ${provider}:`, error);
    return null;
  }
});

ipcMain.handle('get-api-config', async () => {
  try {
    // Get all API configurations
    const providers = ['openai', 'anthropic', 'gemini', 'cohere', 'stabilityAI', 'midjourney', 'replicate', 'vertex', 'ollama'];
    const config = {};
    
    for (const provider of providers) {
      const apiKey = await securityService.getAPIKey(provider);
      if (apiKey) {
        config[provider] = { apiKey: '***' }; // Don't send actual key, just indicate it exists
      }
    }
    
    return config;
  } catch (error) {
    console.error('Failed to get API config:', error);
    return {};
  }
});

// Initialize nodes integration
async function initializeNodesIntegration() {
  try {
    nodesIntegration = getNodesIntegration();
    await nodesIntegration.initialize();
    console.log('✓ Nodes integration initialized');
  } catch (error) {
    console.error('Failed to initialize nodes integration:', error);
    throw error;
  }
}

// App lifecycle
app.whenReady().then(async () => {
  await setupManager.initialize();
  await initializeDatabase();
  await initializeSecurityService();
  initializeChatManager();
  await initializePythonBridge();
  await initializeModelRegistry();
  initializeHardwareUtils();
  await initializeResourceManager();
  initializeCloudGPUService();
  initializeModelDownloader();
  initializeNodeRegistry();
  initializeWorkflowQueue();
  initializeWorkflowValidator();
  initializeExecutionHistory();
  initializeWorkflowExecutor();
  initializeWorkflowService();
  initializeErrorHandling();
  await initializeIntegrationServices();
  await initializeNodesIntegration(); // Initialize new node system
  initializeDebuggingTools();
  createExpressServer();
  createWebSocketServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  if (process.platform !== 'darwin') {
    if (nodesIntegration) {
      await nodesIntegration.shutdown();
    }
    if (pythonBridge) {
      pythonBridge.cleanup();
    }
    if (executionHistory) {
      executionHistory.close();
    }
    if (resourceManager) {
      resourceManager.stopMonitoring();
    }
    if (databaseManager) {
      databaseManager.close();
    }
    app.quit();
  }
});

// IPC handlers
ipcMain.handle('execute-workflow', async (event, workflow, options) => {
  try {
    return await pythonBridge.executeWorkflow(workflow, options);
  } catch (error) {
    throw error;
  }
});

// Model Registry IPC handlers
ipcMain.handle('scan-models', async () => {
  try {
    return await modelRegistry.scanModels();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-all-models', async () => {
  try {
    return modelRegistry.getAllModels();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-models-by-type', async (event, type) => {
  try {
    return modelRegistry.getModelsByType(type);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-model-by-id', async (event, id) => {
  try {
    return modelRegistry.getModelById(id);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('search-models', async (event, query) => {
  try {
    return modelRegistry.searchModels(query);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-model-statistics', async () => {
  try {
    return modelRegistry.getStatistics();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('update-model', async (event, id, updates) => {
  try {
    return await modelRegistry.updateModel(id, updates);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('remove-model', async (event, id) => {
  try {
    return await modelRegistry.removeModel(id);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('validate-model-compatibility', async (event, modelId) => {
  try {
    const hardwareInfo = await hardwareUtils.getHardwareInfo();
    return await modelRegistry.validateModelCompatibility(modelId, hardwareInfo);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('select-best-backend', async (event, modelId) => {
  try {
    const hardwareInfo = await hardwareUtils.getHardwareInfo();
    return modelRegistry.selectBestBackend(modelId, hardwareInfo);
  } catch (error) {
    throw error;
  }
});

// Model Downloader IPC handlers
ipcMain.handle('download-from-huggingface', async (event, repoId, filename, options) => {
  try {
    return await modelDownloader.downloadFromHuggingFace(repoId, filename, options);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('download-from-civitai', async (event, modelId, versionId, options) => {
  try {
    return await modelDownloader.downloadFromCivitAI(modelId, versionId, options);
  } catch (error) {
    const statusCode = error.response?.status;
    let errorMessage = error.message;
    
    if (statusCode === 404) {
      errorMessage = `Model not found on CivitAI. The model may be private, deleted, or the ID may be incorrect.`;
    } else if (statusCode === 403) {
      errorMessage = `Access denied. This model may require authentication or be restricted.`;
    }
    
    console.error('CivitAI download error:', errorMessage);
    return { 
      success: false, 
      error: errorMessage,
      code: statusCode || 'UNKNOWN'
    };
  }
});

ipcMain.handle('download-from-url', async (event, url, filename, options) => {
  try {
    return await modelDownloader.downloadFromURL(url, filename, options);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('install-from-ollama', async (event, modelName) => {
  try {
    return await modelDownloader.installFromOllama(modelName);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('cancel-download', async (event, downloadId) => {
  try {
    return modelDownloader.cancelDownload(downloadId);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-active-downloads', async () => {
  try {
    return modelDownloader.getActiveDownloads();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('search-huggingface', async (event, query, options) => {
  try {
    return await modelDownloader.searchHuggingFace(query, options);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('search-civitai', async (event, query, options) => {
  try {
    return await modelDownloader.searchCivitAI(query, options);
  } catch (error) {
    throw error;
  }
});

// Get trending/popular models
ipcMain.handle('get-trending-huggingface', async (event, options) => {
  try {
    return await modelDownloader.getTrendingHuggingFace(options);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-popular-civitai', async (event, options) => {
  try {
    return await modelDownloader.getPopularCivitAI(options);
  } catch (error) {
    throw error;
  }
});

// Get model details
ipcMain.handle('get-huggingface-model-details', async (event, modelId, token) => {
  try {
    return await modelDownloader.getHuggingFaceModelDetails(modelId, token);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-civitai-model-details', async (event, modelId, token) => {
  try {
    return await modelDownloader.getCivitAIModelDetails(modelId, token);
  } catch (error) {
    throw error;
  }
});

// Hardware Utils IPC handlers
ipcMain.handle('get-hardware-info', async () => {
  try {
    return await hardwareUtils.getHardwareInfo();
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('can-run-model', async (event, modelInfo) => {
  try {
    return await hardwareUtils.canRunModel(modelInfo);
  } catch (error) {
    throw error;
  }
});

// Ollama handlers are now managed by OllamaHandlers class (see initializeIntegrationServices)

// Additional Ollama handlers for progress tracking
ipcMain.handle('get-ollama-install-progress', async (event, installId) => {
  try {
    // This would track Ollama model installation progress
    // For now, return a placeholder
    return { progress: 0, status: 'unknown' };
  } catch (error) {
    console.error('Error getting Ollama install progress:', error);
    throw error;
  }
});

ipcMain.handle('cancel-ollama-install', async (event, installId) => {
  try {
    // This would cancel an ongoing Ollama installation
    // For now, return a placeholder
    return { success: false, message: 'Not implemented' };
  } catch (error) {
    console.error('Error cancelling Ollama install:', error);
    throw error;
  }
});

ipcMain.handle('download-huggingface-model', async (event, modelId, downloadPath, useOllama) => {
  try {
    // Provide default download path if not specified
    const defaultPath = path.join(require('os').homedir(), '.cache', 'huggingface', 'models');
    const finalPath = downloadPath || defaultPath;
    
    // Alias for download-from-huggingface to maintain compatibility
    return await hardwareUtils.downloadHuggingFaceModel(modelId, finalPath, useOllama);
  } catch (error) {
    console.error('Error downloading HuggingFace model:', error);
    throw error;
  }
});

// Contextual Help System handlers
ipcMain.handle('get-recent-errors', async () => {
  try {
    // TODO: Implement error tracking system
    return [];
  } catch (error) {
    console.error('Error getting recent errors:', error);
    return [];
  }
});

ipcMain.handle('get-installed-models', async () => {
  try {
    return await modelRegistry.getAllModels();
  } catch (error) {
    console.error('Error getting installed models:', error);
    return [];
  }
});

// Note: 'get-saved-workflows' is implemented in WorkflowHandlers
// The actual implementation is in src/main/ipc/workflowHandlers.js

// Helper function to deep serialize objects
function deepSerialize(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'function') return undefined;
  if (typeof obj === 'symbol') return undefined;
  if (typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepSerialize(item)).filter(item => item !== undefined);
  }
  
  const serialized = {};
  for (const [key, value] of Object.entries(obj)) {
    const serializedValue = deepSerialize(value);
    if (serializedValue !== undefined) {
      serialized[key] = serializedValue;
    }
  }
  return serialized;
}

ipcMain.handle('get-node-definitions', async () => {
  try {
    if (!nodeRegistry) {
      console.error('Node registry not initialized');
      return {};
    }
    
    const allNodesMap = nodeRegistry.getAllNodes();
    console.log('Getting node definitions, found', allNodesMap.size, 'nodes');
    
    // Serialize node definitions to remove non-cloneable objects
    const serializedNodes = {};
    
    // Convert Map to object and serialize
    for (const [nodeName, nodeClass] of allNodesMap.entries()) {
      try {
        // Get node metadata
        const inputTypes = typeof nodeClass.INPUT_TYPES === 'function' 
          ? nodeClass.INPUT_TYPES() 
          : nodeClass.INPUT_TYPES || {};
        
        serializedNodes[nodeName] = {
          name: nodeName,
          display_name: nodeClass.DISPLAY_NAME || nodeName,
          category: nodeClass.CATEGORY || 'utility',
          description: nodeClass.DESCRIPTION || '',
          input_types: deepSerialize(inputTypes),
          output: Array.isArray(nodeClass.RETURN_TYPES) ? nodeClass.RETURN_TYPES : [],
          output_names: Array.isArray(nodeClass.RETURN_NAMES) ? nodeClass.RETURN_NAMES : [],
        };
      } catch (err) {
        console.error(`Error serializing node ${nodeName}:`, err.message);
      }
    }
    
    console.log('Returning', Object.keys(serializedNodes).length, 'serialized nodes');
    return serializedNodes;
  } catch (error) {
    console.error('Error getting node definitions:', error);
    return {};
  }
});

ipcMain.handle('get-local-llm-models', async () => {
  try {
    // Get Ollama models
    const ollamaModels = await hardwareUtils.getOllamaModels();
    return ollamaModels || [];
  } catch (error) {
    console.error('Error getting local LLM models:', error);
    return [];
  }
});

ipcMain.handle('open-feature', async (event, feature) => {
  try {
    console.log(`Opening feature: ${feature}`);
    // Send event to renderer to open feature
    if (mainWindow) {
      mainWindow.webContents.send('open-feature', feature);
    }
    return { success: true, feature };
  } catch (error) {
    console.error('Error opening feature:', error);
    return { success: false, error: error.message };
  }
});

// System resources handler
ipcMain.handle('get-system-resources', async () => {
  try {
    return await hardwareUtils.getHardwareInfo();
  } catch (error) {
    console.error('Error getting system resources:', error);
    throw error;
  }
});

// Navigation handlers
ipcMain.handle('navigate-to-section', async (event, section) => {
  try {
    console.log(`Navigating to section: ${section}`);
    // Send navigation event to renderer
    if (mainWindow) {
      mainWindow.webContents.send('navigate-to', section);
      mainWindow.webContents.send('navigate-to-section', section);
    }
    return { success: true, section };
  } catch (error) {
    console.error('Error navigating to section:', error);
    return { success: false, error: error.message };
  }
});

// URL opening handler
ipcMain.handle('open-url', async (event, url) => {
  try {
    const { shell } = require('electron');
    await shell.openExternal(url);
    return { success: true };
  } catch (error) {
    console.error('Error opening URL:', error);
    return { success: false, error: error.message };
  }
});

// App control handlers
ipcMain.handle('restart-app', async () => {
  try {
    app.relaunch();
    app.exit(0);
    return { success: true };
  } catch (error) {
    console.error('Error restarting app:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('open-logs', async () => {
  try {
    const { shell } = require('electron');
    const logsPath = path.join(app.getPath('userData'), 'logs');
    await shell.openPath(logsPath);
    return { success: true };
  } catch (error) {
    console.error('Error opening logs:', error);
    return { success: false, error: error.message };
  }
});

// LLM configuration handler
ipcMain.handle('get-configured-llm-models', async () => {
  const allModels = [];
  
  try {
    // Try UnifiedOllamaClient first (handles both local and cloud)
    const UnifiedOllamaClient = require('./llm/UnifiedOllamaClient');
    const client = new UnifiedOllamaClient();
    
    try {
      await client.initialize();
      const models = await client.listModels();
      
      if (models && Array.isArray(models)) {
        const formattedModels = models.map(model => ({
          id: model.name,
          name: model.name,
          provider: 'ollama',
          type: client.getActiveClientType(), // 'local' or 'cloud'
          size: model.size
        }));
        allModels.push(...formattedModels);
        console.log(`Found ${formattedModels.length} Ollama models via UnifiedClient`);
      }
    } catch (error) {
      console.log('UnifiedOllamaClient not available:', error.message);
    }
    
    // If no models found, try direct local Ollama connection
    if (allModels.length === 0) {
      try {
        const axios = require('axios');
        const response = await axios.get('http://localhost:11434/api/tags', {
          timeout: 5000
        });
        
        if (response.data && response.data.models) {
          const localModels = response.data.models.map(model => ({
            id: model.name,
            name: model.name,
            provider: 'ollama',
            type: 'local',
            size: model.size
          }));
          allModels.push(...localModels);
          console.log(`Found ${localModels.length} local Ollama models`);
        }
      } catch (error) {
        console.log('Local Ollama not available:', error.message);
      }
    }
    
    return allModels;
  } catch (error) {
    console.error('Error getting configured LLM models:', error);
    return [];
  }
});

// LLM response generation handlers
ipcMain.handle('generate-llm-response', async (event, { model, prompt, options, stream }) => {
  try {
    const UnifiedOllamaClient = require('./llm/UnifiedOllamaClient');
    const client = new UnifiedOllamaClient();
    await client.initialize();
    
    const response = await client.generate(model, prompt, {
      temperature: options?.temperature || 0.7,
      max_tokens: options?.maxTokens || options?.max_tokens || 2048,
      top_p: options?.topP || options?.top_p,
      top_k: options?.topK || options?.top_k
    });
    
    return { text: response.text, success: true };
  } catch (error) {
    console.error('Error generating LLM response:', error);
    throw new Error(`Failed to generate response: ${error.message}`);
  }
});

ipcMain.handle('generate-api-response', async (event, { provider, model, prompt, options }) => {
  try {
    // Use Ollama Cloud if available
    const UnifiedOllamaClient = require('./llm/UnifiedOllamaClient');
    const client = new UnifiedOllamaClient({ preferCloud: true });
    await client.initialize();
    
    const response = await client.generate(model, prompt, {
      temperature: options?.temperature || 0.7,
      max_tokens: options?.maxTokens || options?.max_tokens || 2048,
      top_p: options?.topP || options?.top_p,
      top_k: options?.topK || options?.top_k
    });
    
    return { text: response.text, success: true };
  } catch (error) {
    console.error('Error generating API response:', error);
    throw new Error(`Failed to generate response: ${error.message}`);
  }
});

// Chatbot feedback handler
ipcMain.handle('submit-chatbot-feedback', async (event, feedback) => {
  try {
    console.log('Chatbot feedback received:', feedback);
    // Store feedback in database or send to analytics
    // For now, just log it
    return { success: true };
  } catch (error) {
    console.error('Error submitting chatbot feedback:', error);
    return { success: false, error: error.message };
  }
});

// Model file upload handlers
ipcMain.handle('select-model-file', async () => {
  const { dialog, BrowserWindow } = require('electron');
  try {
    // Get the focused window or the first window
    const window = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    
    const result = await dialog.showOpenDialog(window, {
      title: 'Select Model File',
      filters: [
        { name: 'Model Files', extensions: ['safetensors', 'ckpt', 'pt', 'pth', 'bin', 'gguf'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });
    return result;
  } catch (error) {
    console.error('Failed to open file dialog:', error);
    return { canceled: true };
  }
});

ipcMain.handle('copy-model-file', async (event, sourcePath) => {
  const fs = require('fs');
  const path = require('path');
  
  try {
    // Determine model type from extension
    const ext = path.extname(sourcePath).toLowerCase();
    const fileName = path.basename(sourcePath);
    
    let modelType = 'checkpoints';
    if (fileName.toLowerCase().includes('lora')) {
      modelType = 'loras';
    } else if (fileName.toLowerCase().includes('controlnet')) {
      modelType = 'controlnet';
    } else if (fileName.toLowerCase().includes('vae')) {
      modelType = 'vae';
    }
    
    // Get models directory from config or use default
    const userDataPath = app.getPath('userData');
    const modelsDir = path.join(userDataPath, 'models', modelType);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(modelsDir)) {
      fs.mkdirSync(modelsDir, { recursive: true });
    }
    
    const destPath = path.join(modelsDir, fileName);
    
    // Check if file already exists
    if (fs.existsSync(destPath)) {
      return {
        success: false,
        error: 'A model with this name already exists'
      };
    }
    
    // Copy file
    fs.copyFileSync(sourcePath, destPath);
    
    return {
      success: true,
      destination: destPath,
      type: modelType
    };
  } catch (error) {
    console.error('Failed to copy model file:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Open settings handler
ipcMain.handle('open-settings', async (event, tab) => {
  try {
    console.log('Opening settings, tab:', tab);
    // Send event to renderer to open settings
    if (mainWindow) {
      mainWindow.webContents.send('open-settings-tab', tab);
    }
    return { success: true };
  } catch (error) {
    console.error('Error opening settings:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('load-model', async (event, modelPath, backend) => {
  try {
    return await pythonBridge.loadModel(modelPath, backend);
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('unload-model', async (event, modelId) => {
  try {
    // Unload a model from memory
    if (pythonBridge && pythonBridge.unloadModel) {
      return await pythonBridge.unloadModel(modelId);
    }
    return { success: false, message: 'Unload not implemented' };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('get-system-info', async () => {
  try {
    return await hardwareUtils.getHardwareInfo();
  } catch (error) {
    throw error;
  }
});

// Preset Manager IPC handlers
ipcMain.handle('get-presets', async () => {
  try {
    return presetManager.getAllPresets();
  } catch (error) {
    console.error('Get presets error:', error);
    throw error;
  }
});

ipcMain.handle('get-preset', async (event, name) => {
  try {
    return presetManager.getPreset(name);
  } catch (error) {
    console.error('Get preset error:', error);
    throw error;
  }
});

ipcMain.handle('save-preset', async (event, name, preset) => {
  try {
    return await presetManager.savePreset(name, preset);
  } catch (error) {
    console.error('Save preset error:', error);
    throw error;
  }
});

ipcMain.handle('delete-preset', async (event, name) => {
  try {
    return await presetManager.deletePreset(name);
  } catch (error) {
    console.error('Delete preset error:', error);
    throw error;
  }
});

// Export for testing
module.exports = { createWindow, createExpressServer };

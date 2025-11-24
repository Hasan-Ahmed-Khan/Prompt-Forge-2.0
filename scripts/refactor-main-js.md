# Main.js Refactoring Guide

## Overview
This guide provides step-by-step instructions for refactoring main.js to eliminate redundancy and improve maintainability.

## Phase 1: Add New Imports (Top of File)

Add these imports after existing requires:

```javascript
const apiClientFactory = require('./api/ApiClientFactory');
const OllamaFallbackHandler = require('./llm/OllamaFallbackHandler');
const axios = require('axios'); // Move to top instead of inline
```

## Phase 2: Initialize New Services

In the initialization section, add:

```javascript
let apiClientFactory;
let ollamaFallbackHandler;

// In app.whenReady() or initialization function:
async function initializeAPIServices() {
  apiClientFactory = require('./api/ApiClientFactory');
  apiClientFactory.setSecurityService(securityService);
  
  ollamaFallbackHandler = new OllamaFallbackHandler();
  console.log('API services initialized');
}
```

## Phase 3: Remove Duplicate IPC Handlers

### Handlers to REMOVE from main.js (lines ~3703-3800):

```javascript
// DELETE THESE - They duplicate ModelManagerHandlers
ipcMain.handle('scan-models', async () => { ... });
ipcMain.handle('get-all-models', async () => { ... });
ipcMain.handle('get-models-by-type', async (event, type) => { ... });
ipcMain.handle('get-model-by-id', async (event, id) => { ... });
ipcMain.handle('search-models', async (event, query) => { ... });
```

### Keep Only Unique Handlers

Keep handlers that are NOT duplicated in ModelManagerHandlers.

## Phase 4: Refactor Text Generation Endpoint

### Current Code (lines ~900-1100):

Replace the entire if-else chain with:

```javascript
expressApp.post('/api/generate', async (req, res) => {
  try {
    const { model, prompt, options = {} } = req.body;

    if (!model || !prompt) {
      return res.status(400).json({
        success: false,
        error: 'Model and prompt are required'
      });
    }

    // Handle Ollama models
    if (model.startsWith('ollama-')) {
      const modelName = model.replace('ollama-', '');
      
      const requestData = {
        model: modelName,
        prompt: prompt,
        stream: true,
        options: {
          temperature: options.temperature || 0.7,
          top_p: options.top_p || 0.9,
          top_k: options.top_k || 40,
          num_predict: options.max_tokens || 2048
        }
      };

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const ollamaResponse = await axios.post('http://127.0.0.1:11434/api/generate', requestData, {
        responseType: 'stream'
      });

      ollamaResponse.data.on('data', (chunk) => {
        const lines = chunk.toString().split('\n').filter(line => line.trim());
        
        for (const line of lines) {
          try {
            const data = JSON.parse(line);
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

      return;
    }

    // Handle API-based models (Gemini, OpenAI, Claude, Cohere)
    try {
      const client = await apiClientFactory.getClientForModel(model);
      
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      await client.generateStream(prompt, {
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
      if (error.message.includes('API key not configured')) {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }
      
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  } catch (error) {
    console.error('[Text Generation] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
```

**Lines Reduced**: From ~200 lines to ~80 lines (60% reduction)

## Phase 5: Refactor Chat Endpoint

### Current Code (lines ~1150-1450):

Replace Ollama section with:

```javascript
expressApp.post('/api/chat', async (req, res) => {
  try {
    const { model, messages, options = {} } = req.body;

    if (!model || !messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'Model and messages array are required'
      });
    }

    // Handle Ollama models
    if (model.startsWith('ollama-')) {
      const modelName = model.replace('ollama-', '');
      const result = await ollamaFallbackHandler.handleChat(modelName, messages, options);
      
      if (!result.success) {
        return res.status(500).json({
          success: false,
          error: result.error.message,
          details: result.error
        });
      }
      
      return res.json({
        success: true,
        message: {
          role: 'assistant',
          content: result.response.message.content
        },
        model: modelName,
        usage: {
          promptTokens: result.response.promptEvalCount || 0,
          completionTokens: result.response.evalCount || 0,
          totalTokens: (result.response.promptEvalCount || 0) + (result.response.evalCount || 0)
        },
        clientType: result.clientType
      });
    }

    // Handle API-based models
    try {
      const client = await apiClientFactory.getClientForModel(model);
      
      const result = await client.chat(messages, {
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
      if (error.message.includes('API key not configured')) {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }
      
      throw error;
    }
  } catch (error) {
    console.error('[Chat] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.stack
    });
  }
});
```

**Lines Reduced**: From ~300 lines to ~70 lines (77% reduction)

## Phase 6: Consolidate Model Management

### Remove ModelManagementHandlers

In initialization section (around line 3455):

```javascript
// DELETE THIS BLOCK:
modelManagementHandlers = new ModelManagementHandlers();
modelManagementHandlers.registerHandlers();
console.log('Model management handlers initialized');
```

### Keep Only ModelManagerHandlers

```javascript
// KEEP THIS:
modelManagerHandlers = new ModelManagerHandlers();
await modelManagerHandlers.initialize(); // Add await!
modelManagerHandlers.registerHandlers();
console.log('ModelManager handlers initialized');
```

## Phase 7: Update Frontend IPC Calls

### Files to Update:

1. `src/renderer/services/api.js`
2. `src/renderer/components/ModelManagement.jsx` (if exists)
3. Any component using model-related IPC

### Change IPC Channel Names:

```javascript
// Before:
window.electron.invoke('scan-models')
window.electron.invoke('get-all-models')
window.electron.invoke('get-models-by-type', type)

// After:
window.electron.invoke('modelManager:scanModels')
window.electron.invoke('modelManager:getAllModels')
window.electron.invoke('modelManager:getModelsByType', type)
```

## Phase 8: Testing Checklist

After refactoring:

- [ ] App starts without errors
- [ ] Model scanning works
- [ ] Text generation works (all providers)
- [ ] Chat works (all providers)
- [ ] Ollama fallback works
- [ ] API key validation works
- [ ] No duplicate model entries
- [ ] Memory usage reduced
- [ ] No console errors

## Phase 9: Cleanup

After successful testing:

1. Delete `src/main/ipc/modelManagementHandlers.js`
2. Run cleanup script: `node scripts/cleanup-redundant-code.js`
3. Update imports in any files referencing removed directories
4. Run linter: `npm run lint:fix`
5. Run tests: `npm test`

## Estimated Impact

### Before Refactoring:
- main.js: ~4000 lines
- Duplicate handlers: 2 systems
- API client creation: 12+ times
- Complex Ollama logic: 120+ lines

### After Refactoring:
- main.js: ~3200 lines (20% reduction)
- Duplicate handlers: 0
- API client creation: 1 factory
- Ollama logic: Extracted to class

### Benefits:
- 800 lines removed
- Single source of truth for models
- Reusable API clients
- Testable Ollama logic
- Faster startup
- Lower memory usage

## Rollback Plan

1. Keep backup: `cp src/main/main.js src/main/main.js.backup`
2. Git commit before changes
3. Test incrementally
4. If issues: `git revert` or restore backup

## Support

If issues arise during refactoring:
1. Check console for errors
2. Verify all imports are correct
3. Ensure initialization order is maintained
4. Test each endpoint individually
5. Check IPC channel names match frontend calls

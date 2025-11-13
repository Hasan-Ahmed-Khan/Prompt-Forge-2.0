/**
 * AI Workflow Generation IPC Handlers
 */

const { ipcMain } = require('electron');

class AIWorkflowHandlers {
  constructor(scraperService, generatorService) {
    this.scraperService = scraperService;
    this.generatorService = generatorService;
  }

  registerHandlers() {
    // Scrape workflows and models
    ipcMain.handle('scrape-workflows', async (event, forceRefresh = false) => {
      try {
        const workflows = await this.scraperService.scrapeWorkflows(forceRefresh);
        return { success: true, workflows };
      } catch (error) {
        console.error('Failed to scrape workflows:', error);
        return { success: false, error: error.message };
      }
    });

    ipcMain.handle('scrape-models', async (event, forceRefresh = false) => {
      try {
        const models = await this.scraperService.scrapeModels(forceRefresh);
        return { success: true, models };
      } catch (error) {
        console.error('Failed to scrape models:', error);
        return { success: false, error: error.message };
      }
    });

    // Get cached data
    ipcMain.handle('get-scraped-data', async () => {
      try {
        const data = this.scraperService.getCachedData();
        return { success: true, data };
      } catch (error) {
        console.error('Failed to get scraped data:', error);
        return { success: false, error: error.message };
      }
    });

    // Search workflows
    ipcMain.handle('search-workflows', async (event, query) => {
      try {
        const workflows = this.scraperService.searchWorkflows(query);
        return { success: true, workflows };
      } catch (error) {
        console.error('Failed to search workflows:', error);
        return { success: false, error: error.message };
      }
    });

    // Search models
    ipcMain.handle('search-models', async (event, query) => {
      try {
        const models = this.scraperService.searchModels(query);
        return { success: true, models };
      } catch (error) {
        console.error('Failed to search models:', error);
        return { success: false, error: error.message };
      }
    });

    // Configure AI generator
    ipcMain.handle('configure-ai-generator', async (event, config) => {
      try {
        this.generatorService.configure(config);
        return { success: true };
      } catch (error) {
        console.error('Failed to configure AI generator:', error);
        return { success: false, error: error.message };
      }
    });

    // Generate workflow from prompt
    ipcMain.handle('generate-workflow-from-prompt', async (event, prompt, options = {}) => {
      try {
        const result = await this.generatorService.generateWorkflow(prompt, options);
        return { success: true, result };
      } catch (error) {
        console.error('Failed to generate workflow:', error);
        return { success: false, error: error.message };
      }
    });

    // Get available LLM providers
    ipcMain.handle('get-llm-providers', async () => {
      try {
        const providers = this.generatorService.getAvailableProviders();
        return { success: true, providers };
      } catch (error) {
        console.error('Failed to get LLM providers:', error);
        return { success: false, error: error.message };
      }
    });

    // Get workflow system prompt
    ipcMain.handle('get-workflow-system-prompt', async () => {
      try {
        const prompt = this.generatorService.systemPrompt;
        return { success: true, prompt };
      } catch (error) {
        console.error('Failed to get system prompt:', error);
        return { success: false, error: error.message };
      }
    });

    // Update workflow system prompt
    ipcMain.handle('update-workflow-system-prompt', async (event, newPrompt) => {
      try {
        this.generatorService.systemPrompt = newPrompt;
        return { success: true };
      } catch (error) {
        console.error('Failed to update system prompt:', error);
        return { success: false, error: error.message };
      }
    });

    console.log('AI Workflow IPC handlers registered');
  }
}

module.exports = AIWorkflowHandlers;

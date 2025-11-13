/**
 * Workflow Scraper Service
 * Scrapes web sources for ComfyUI workflows and model information
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;
const path = require('path');

class WorkflowScraperService {
  constructor() {
    this.sources = {
      workflows: [
        'https://openart.ai/workflows',
        'https://civitai.com/models?type=Workflow',
        'https://comfyworkflows.com',
      ],
      models: [
        'https://civitai.com/models',
        'https://huggingface.co/models',
      ],
    };
    
    this.cache = {
      workflows: [],
      models: [],
      lastUpdate: null,
    };
    
    this.cacheFile = path.join(require('os').homedir(), 'PromptForge', 'cache', 'scraped-data.json');
  }

  /**
   * Initialize service and load cache
   */
  async initialize() {
    try {
      await this.loadCache();
      console.log('Workflow scraper service initialized');
    } catch (error) {
      console.error('Failed to initialize workflow scraper:', error);
    }
  }

  /**
   * Load cached data
   */
  async loadCache() {
    try {
      const data = await fs.readFile(this.cacheFile, 'utf8');
      this.cache = JSON.parse(data);
      console.log(`Loaded cache: ${this.cache.workflows.length} workflows, ${this.cache.models.length} models`);
    } catch (error) {
      // Cache doesn't exist yet
      console.log('No cache found, will create on first scrape');
    }
  }

  /**
   * Save cache to disk
   */
  async saveCache() {
    try {
      const dir = path.dirname(this.cacheFile);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(this.cacheFile, JSON.stringify(this.cache, null, 2));
      console.log('Cache saved successfully');
    } catch (error) {
      console.error('Failed to save cache:', error);
    }
  }

  /**
   * Scrape workflows from web sources
   */
  async scrapeWorkflows(forceRefresh = false) {
    // Check if cache is recent (less than 24 hours old)
    if (!forceRefresh && this.cache.lastUpdate) {
      const hoursSinceUpdate = (Date.now() - this.cache.lastUpdate) / (1000 * 60 * 60);
      if (hoursSinceUpdate < 24) {
        console.log('Using cached workflow data');
        return this.cache.workflows;
      }
    }

    console.log('Scraping workflows from web sources...');
    const workflows = [];

    try {
      // Scrape OpenArt.ai
      const openArtWorkflows = await this.scrapeOpenArt();
      workflows.push(...openArtWorkflows);

      // Scrape CivitAI
      const civitAiWorkflows = await this.scrapeCivitAI();
      workflows.push(...civitAiWorkflows);

      // Update cache
      this.cache.workflows = workflows;
      this.cache.lastUpdate = Date.now();
      await this.saveCache();

      console.log(`Scraped ${workflows.length} workflows`);
      return workflows;
    } catch (error) {
      console.error('Failed to scrape workflows:', error);
      return this.cache.workflows; // Return cached data on error
    }
  }

  /**
   * Scrape models from web sources
   */
  async scrapeModels(forceRefresh = false) {
    // Check cache
    if (!forceRefresh && this.cache.lastUpdate) {
      const hoursSinceUpdate = (Date.now() - this.cache.lastUpdate) / (1000 * 60 * 60);
      if (hoursSinceUpdate < 24) {
        console.log('Using cached model data');
        return this.cache.models;
      }
    }

    console.log('Scraping models from web sources...');
    const models = [];

    try {
      // Scrape CivitAI models
      const civitAiModels = await this.scrapeCivitAIModels();
      models.push(...civitAiModels);

      // Scrape HuggingFace models
      const hfModels = await this.scrapeHuggingFaceModels();
      models.push(...hfModels);

      // Update cache
      this.cache.models = models;
      this.cache.lastUpdate = Date.now();
      await this.saveCache();

      console.log(`Scraped ${models.length} models`);
      return models;
    } catch (error) {
      console.error('Failed to scrape models:', error);
      return this.cache.models;
    }
  }

  /**
   * Scrape OpenArt.ai workflows
   */
  async scrapeOpenArt() {
    const workflows = [];
    
    try {
      // Note: This is a simplified example. Real implementation would need proper API access
      // or more sophisticated scraping with rate limiting and error handling
      
      // For now, return example structure
      workflows.push({
        source: 'openart.ai',
        name: 'Text to Image - SDXL',
        description: 'Basic text to image workflow using SDXL',
        tags: ['text2img', 'sdxl', 'basic'],
        category: 'generation',
        workflow: null, // Would contain actual workflow JSON
        url: 'https://openart.ai/workflows/example',
      });
    } catch (error) {
      console.error('Failed to scrape OpenArt:', error);
    }

    return workflows;
  }

  /**
   * Scrape CivitAI workflows
   */
  async scrapeCivitAI() {
    const workflows = [];
    
    try {
      // Simplified example - real implementation would use CivitAI API
      workflows.push({
        source: 'civitai.com',
        name: 'ControlNet Workflow',
        description: 'Advanced workflow with ControlNet',
        tags: ['controlnet', 'advanced', 'img2img'],
        category: 'controlnet',
        workflow: null,
        url: 'https://civitai.com/models/example',
      });
    } catch (error) {
      console.error('Failed to scrape CivitAI:', error);
    }

    return workflows;
  }

  /**
   * Scrape CivitAI models
   */
  async scrapeCivitAIModels() {
    const models = [];
    
    try {
      // Simplified example
      models.push({
        source: 'civitai.com',
        name: 'SDXL Base 1.0',
        type: 'checkpoint',
        description: 'Stable Diffusion XL base model',
        tags: ['sdxl', 'base', 'general'],
        size: '6.94 GB',
        downloadUrl: 'https://civitai.com/api/download/models/example',
        useCase: ['text2img', 'img2img', 'general'],
      });
    } catch (error) {
      console.error('Failed to scrape CivitAI models:', error);
    }

    return models;
  }

  /**
   * Scrape HuggingFace models
   */
  async scrapeHuggingFaceModels() {
    const models = [];
    
    try {
      // Simplified example
      models.push({
        source: 'huggingface.co',
        name: 'stabilityai/stable-diffusion-xl-base-1.0',
        type: 'checkpoint',
        description: 'SDXL base model from Stability AI',
        tags: ['sdxl', 'diffusion', 'text2img'],
        size: '6.94 GB',
        downloadUrl: 'https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0',
        useCase: ['text2img', 'general'],
      });
    } catch (error) {
      console.error('Failed to scrape HuggingFace models:', error);
    }

    return models;
  }

  /**
   * Get all cached data
   */
  getCachedData() {
    return {
      workflows: this.cache.workflows,
      models: this.cache.models,
      lastUpdate: this.cache.lastUpdate,
    };
  }

  /**
   * Search workflows by query
   */
  searchWorkflows(query) {
    const lowerQuery = query.toLowerCase();
    return this.cache.workflows.filter(workflow => 
      workflow.name.toLowerCase().includes(lowerQuery) ||
      workflow.description.toLowerCase().includes(lowerQuery) ||
      workflow.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Search models by query
   */
  searchModels(query) {
    const lowerQuery = query.toLowerCase();
    return this.cache.models.filter(model => 
      model.name.toLowerCase().includes(lowerQuery) ||
      model.description.toLowerCase().includes(lowerQuery) ||
      model.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }
}

module.exports = WorkflowScraperService;

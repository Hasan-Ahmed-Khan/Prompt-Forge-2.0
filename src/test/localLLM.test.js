/**
 * Local LLM Integration Tests
 * Tests for Ollama, HuggingFace, and unified backend
 */

import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from 'vitest';
import { LLMService, LocalLLMBackend, OllamaClient, HuggingFaceClient } from '../main/llm/index.js';

// Mock axios to avoid actual network calls in tests
vi.mock('axios');

describe('Local LLM Integration', () => {
  describe('OllamaClient', () => {
    let client;

    beforeEach(() => {
      client = new OllamaClient({
        baseUrl: 'http://localhost:11434',
        timeout: 5000
      });
    });

    afterEach(() => {
      if (client) {
        client.cancelAllStreams();
      }
    });

    it('should create OllamaClient instance', () => {
      expect(client).toBeDefined();
      expect(client.baseUrl).toBe('http://localhost:11434');
      expect(client.timeout).toBe(5000);
    });

    it('should have required methods', () => {
      expect(typeof client.initialize).toBe('function');
      expect(typeof client.checkHealth).toBe('function');
      expect(typeof client.listModels).toBe('function');
      expect(typeof client.getModelInfo).toBe('function');
      expect(typeof client.pullModel).toBe('function');
      expect(typeof client.deleteModel).toBe('function');
      expect(typeof client.generate).toBe('function');
      expect(typeof client.generateStream).toBe('function');
      expect(typeof client.chat).toBe('function');
      expect(typeof client.loadModel).toBe('function');
      expect(typeof client.unloadModel).toBe('function');
      expect(typeof client.getRunningModels).toBe('function');
      expect(typeof client.createEmbeddings).toBe('function');
    });

    it('should track resource stats', () => {
      const stats = client.getResourceStats();
      expect(stats).toHaveProperty('loadedModels');
      expect(stats).toHaveProperty('activeStreams');
      expect(stats).toHaveProperty('isAvailable');
      expect(Array.isArray(stats.loadedModels)).toBe(true);
      expect(typeof stats.activeStreams).toBe('number');
    });

    it('should emit events', () => {
      return new Promise((resolve) => {
        client.once('token', (data) => {
          expect(data).toHaveProperty('model');
          expect(data).toHaveProperty('token');
          resolve();
        });

        // Simulate event emission
        client.emit('token', { model: 'test', token: 'hello' });
      });
    });
  });

  describe('HuggingFaceClient', () => {
    let client;

    beforeEach(() => {
      client = new HuggingFaceClient({
        timeout: 5000
      });
    });

    afterEach(async () => {
      if (client) {
        await client.cleanup();
      }
    });

    it('should create HuggingFaceClient instance', () => {
      expect(client).toBeDefined();
      expect(client.apiUrl).toBe('https://huggingface.co');
      expect(client.timeout).toBe(5000);
    });

    it('should have required methods', () => {
      expect(typeof client.initialize).toBe('function');
      expect(typeof client.searchModels).toBe('function');
      expect(typeof client.getModelInfo).toBe('function');
      expect(typeof client.downloadModel).toBe('function');
      expect(typeof client.listCachedModels).toBe('function');
      expect(typeof client.deleteCachedModel).toBe('function');
      expect(typeof client.loadModel).toBe('function');
      expect(typeof client.generate).toBe('function');
      expect(typeof client.unloadModel).toBe('function');
      expect(typeof client.getModelCard).toBe('function');
    });

    it('should format model info correctly', () => {
      const rawModel = {
        id: 'meta-llama/Llama-2-7b-hf',
        author: 'meta-llama',
        downloads: 1000000,
        likes: 5000,
        tags: ['text-generation', 'llama'],
        pipeline_tag: 'text-generation'
      };

      const formatted = client.formatModelInfo(rawModel);
      expect(formatted).toHaveProperty('id');
      expect(formatted).toHaveProperty('name');
      expect(formatted).toHaveProperty('author');
      expect(formatted).toHaveProperty('downloads');
      expect(formatted).toHaveProperty('likes');
      expect(formatted).toHaveProperty('tags');
      expect(formatted.id).toBe('meta-llama/Llama-2-7b-hf');
    });

    it('should track resource stats', () => {
      const stats = client.getResourceStats();
      expect(stats).toHaveProperty('loadedModels');
      expect(stats).toHaveProperty('activeDownloads');
      expect(stats).toHaveProperty('cacheDir');
      expect(Array.isArray(stats.loadedModels)).toBe(true);
      expect(typeof stats.activeDownloads).toBe('number');
    });
  });

  describe('LocalLLMBackend', () => {
    let backend;

    beforeEach(() => {
      backend = new LocalLLMBackend({
        timeout: 5000
      });
    });

    afterEach(async () => {
      if (backend) {
        await backend.cleanup();
      }
    });

    it('should create LocalLLMBackend instance', () => {
      expect(backend).toBeDefined();
      expect(backend.ollamaClient).toBeDefined();
      expect(backend.huggingFaceClient).toBeDefined();
    });

    it('should have required methods', () => {
      expect(typeof backend.initialize).toBe('function');
      expect(typeof backend.listModels).toBe('function');
      expect(typeof backend.getModelInfo).toBe('function');
      expect(typeof backend.selectBackend).toBe('function');
      expect(typeof backend.loadModel).toBe('function');
      expect(typeof backend.unloadModel).toBe('function');
      expect(typeof backend.generate).toBe('function');
      expect(typeof backend.generateStream).toBe('function');
      expect(typeof backend.chat).toBe('function');
      expect(typeof backend.downloadModel).toBe('function');
      expect(typeof backend.getAvailableBackends).toBe('function');
      expect(typeof backend.getResourceStats).toBe('function');
    });

    it('should track available backends', () => {
      const backends = backend.getAvailableBackends();
      expect(backends).toHaveProperty('ollama');
      expect(backends).toHaveProperty('huggingface');
      expect(typeof backends.ollama).toBe('boolean');
      expect(typeof backends.huggingface).toBe('boolean');
    });

    it('should select correct backend for model names', () => {
      // HuggingFace format (org/model)
      backend.availableBackends.huggingface = true;
      expect(backend.selectBackend('meta-llama/Llama-2-7b-hf')).toBe('huggingface');

      // Ollama format (model:tag)
      backend.availableBackends.ollama = true;
      expect(backend.selectBackend('llama3.2:3b')).toBe('ollama');
    });

    it('should manage conversation contexts', () => {
      const conversationId = 'test-conv-1';
      const messages = [
        { role: 'user', content: 'Hello' }
      ];

      // Initially no context
      expect(backend.getConversation(conversationId)).toBeUndefined();

      // Create context by setting it
      backend.conversationContexts.set(conversationId, {
        messages: messages,
        model: 'test-model',
        createdAt: Date.now()
      });

      // Should have context now
      const context = backend.getConversation(conversationId);
      expect(context).toBeDefined();
      expect(context.messages).toHaveLength(1);

      // Clear context
      backend.clearConversation(conversationId);
      expect(backend.getConversation(conversationId)).toBeUndefined();
    });

    it('should convert messages to prompt format', () => {
      const messages = [
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi there!' },
        { role: 'user', content: 'How are you?' }
      ];

      const prompt = backend.messagesToPrompt(messages);
      expect(prompt).toContain('User: Hello');
      expect(prompt).toContain('Assistant: Hi there!');
      expect(prompt).toContain('User: How are you?');
      expect(prompt).toContain('Assistant:');
    });

    it('should trim conversation context when too long', () => {
      const conversationId = 'test-conv-2';
      const longMessages = [];

      // Create messages that exceed context length (4096 tokens default)
      // Each message is ~1000 chars = ~250 tokens, so 20 messages = ~5000 tokens
      for (let i = 0; i < 20; i++) {
        longMessages.push({
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: 'A'.repeat(1000) // 1000 chars ≈ 250 tokens
        });
      }

      backend.conversationContexts.set(conversationId, {
        messages: longMessages,
        model: 'test-model',
        createdAt: Date.now()
      });

      backend.trimContext(conversationId);

      const context = backend.getConversation(conversationId);
      // Should have trimmed some messages to stay under 4096 tokens
      expect(context.messages.length).toBeLessThan(20);
    });

    it('should get resource stats', () => {
      const stats = backend.getResourceStats();
      expect(stats).toHaveProperty('backends');
      expect(stats).toHaveProperty('ollama');
      expect(stats).toHaveProperty('huggingface');
      expect(stats).toHaveProperty('modelRegistry');
      expect(stats).toHaveProperty('activeConversations');
      expect(stats).toHaveProperty('memory');
      expect(stats.memory).toHaveProperty('total');
      expect(stats.memory).toHaveProperty('free');
      expect(stats.memory).toHaveProperty('used');
      expect(stats.memory).toHaveProperty('percentage');
    });

    it('should emit events', () => {
      return new Promise((resolve) => {
        backend.once('model-loaded', (data) => {
          expect(data).toHaveProperty('model');
          expect(data).toHaveProperty('backend');
          resolve();
        });

        // Simulate event emission
        backend.emit('model-loaded', { model: 'test', backend: 'ollama' });
      });
    });
  });

  describe('LLMService', () => {
    let service;

    beforeEach(() => {
      service = new LLMService({
        timeout: 5000,
        fallbackToRules: true
      });
    });

    afterEach(async () => {
      if (service) {
        await service.cleanup();
      }
    });

    it('should create LLMService instance', () => {
      expect(service).toBeDefined();
      expect(service.backend).toBeDefined();
      expect(service.fallbackToRules).toBe(true);
    });

    it('should have required methods', () => {
      expect(typeof service.initialize).toBe('function');
      expect(typeof service.classifyPrompt).toBe('function');
      expect(typeof service.classifyWithLLM).toBe('function');
      expect(typeof service.classifyWithRules).toBe('function');
      expect(typeof service.enhancePrompt).toBe('function');
      expect(typeof service.getAvailableModels).toBe('function');
      expect(typeof service.setModel).toBe('function');
      expect(typeof service.getBackend).toBe('function');
      expect(typeof service.generateStream).toBe('function');
      expect(typeof service.chat).toBe('function');
      expect(typeof service.downloadModel).toBe('function');
      expect(typeof service.loadModel).toBe('function');
      expect(typeof service.unloadModel).toBe('function');
      expect(typeof service.getResourceStats).toBe('function');
    });

    it('should classify prompt with rules', () => {
      const result = service.classifyWithRules('anime girl with sword');
      
      expect(result).toHaveProperty('style');
      expect(result).toHaveProperty('contentType');
      expect(result).toHaveProperty('quality');
      expect(result).toHaveProperty('aspectRatio');
      expect(result).toHaveProperty('suggestedModels');
      expect(result).toHaveProperty('detectedElements');
      expect(result).toHaveProperty('confidence');
      
      expect(result.style).toBe('anime');
      expect(result.detectedElements).toContain('weapon');
      expect(result.method).toBe('rule-based');
    });

    it('should detect anime style', () => {
      const prompts = [
        'anime girl',
        'manga character',
        'kawaii cat',
        'chibi warrior'
      ];

      prompts.forEach(prompt => {
        const result = service.classifyWithRules(prompt);
        expect(result.style).toBe('anime');
      });
    });

    it('should detect realistic style', () => {
      const prompts = [
        'photorealistic portrait',
        'realistic mountain landscape',
        'photo of a person'
      ];

      prompts.forEach(prompt => {
        const result = service.classifyWithRules(prompt);
        expect(result.style).toBe('realistic');
      });
    });

    it('should detect content types', () => {
      const tests = [
        { prompt: 'portrait of a woman', expected: 'portrait' },
        { prompt: 'mountain landscape', expected: 'landscape' },
        { prompt: 'product photo', expected: 'object' },
        { prompt: 'warrior character', expected: 'character' }
      ];

      tests.forEach(({ prompt, expected }) => {
        const result = service.classifyWithRules(prompt);
        expect(result.contentType).toBe(expected);
      });
    });

    it('should detect quality levels', () => {
      const tests = [
        { prompt: 'quick draft sketch', expected: 'draft' },
        { prompt: 'standard image', expected: 'standard' },
        { prompt: 'high quality 4k', expected: 'high' },
        { prompt: 'ultra masterpiece', expected: 'ultra' }
      ];

      tests.forEach(({ prompt, expected }) => {
        const result = service.classifyWithRules(prompt);
        expect(result.quality).toBe(expected);
      });
    });

    it('should detect aspect ratios', () => {
      const tests = [
        { prompt: 'widescreen cinematic', expected: '16:9' },
        { prompt: 'vertical portrait', expected: '9:16' },
        { prompt: 'square image', expected: '1:1' }
      ];

      tests.forEach(({ prompt, expected }) => {
        const result = service.classifyWithRules(prompt);
        expect(result.aspectRatio).toBe(expected);
      });
    });

    it('should suggest models based on style', () => {
      const animeResult = service.classifyWithRules('anime girl');
      expect(animeResult.suggestedModels.length).toBeGreaterThan(0);
      expect(animeResult.suggestedModels.some(m => m.includes('anime'))).toBe(true);

      const realisticResult = service.classifyWithRules('realistic photo');
      expect(realisticResult.suggestedModels.length).toBeGreaterThan(0);
      expect(realisticResult.suggestedModels.some(m => m.includes('realistic'))).toBe(true);
    });

    it('should detect elements in prompt', () => {
      const result = service.classifyWithRules('warrior with sword and armor casting magic spell');
      
      expect(result.detectedElements).toContain('weapon');
      expect(result.detectedElements).toContain('clothing');
      expect(result.detectedElements).toContain('magic');
    });

    it('should detect ControlNet needs', () => {
      const needsControlNet = service.classifyWithRules('specific pose composition');
      expect(needsControlNet.needsControlNet).toBe(true);

      const noControlNet = service.classifyWithRules('simple portrait');
      expect(noControlNet.needsControlNet).toBe(false);
    });

    it('should detect LoRA needs', () => {
      const needsLoRA = service.classifyWithRules('in the style of Van Gogh');
      expect(needsLoRA.needsLoRA).toBe(true);

      const noLoRA = service.classifyWithRules('simple image');
      expect(noLoRA.needsLoRA).toBe(false);
    });

    it('should validate classification results', () => {
      const invalidClassification = {
        style: 'invalid-style',
        contentType: 'invalid-type',
        quality: 'invalid-quality',
        aspectRatio: 'invalid-ratio',
        confidence: 'not-a-number'
      };

      const validated = service.validateClassification(invalidClassification);
      
      expect(validated.style).toBe('realistic'); // Default
      expect(validated.contentType).toBe('scene'); // Default
      expect(validated.quality).toBe('standard'); // Default
      expect(validated.aspectRatio).toBe('1:1'); // Default
      expect(validated.confidence).toBe(0.5); // Default
    });

    it('should get backend instance', () => {
      const backend = service.getBackend();
      expect(backend).toBeDefined();
      expect(backend).toBeInstanceOf(LocalLLMBackend);
    });

    it('should set model', () => {
      service.setModel('llama3.2:3b');
      expect(service.defaultModel).toBe('llama3.2:3b');
    });
  });

  describe('Integration Tests', () => {
    it('should integrate all components', () => {
      const service = new LLMService();
      const backend = service.getBackend();
      
      expect(backend.ollamaClient).toBeDefined();
      expect(backend.huggingFaceClient).toBeDefined();
      expect(backend.modelRegistry).toBeDefined();
      expect(backend.conversationContexts).toBeDefined();
    });

    it('should handle classification workflow', () => {
      const service = new LLMService({ fallbackToRules: true });
      
      // Should use rule-based when LLM not available
      service.isAvailable = false;
      const result = service.classifyWithRules('anime girl with sword');
      
      expect(result).toBeDefined();
      expect(result.style).toBe('anime');
      expect(result.method).toBe('rule-based');
    });
  });
});

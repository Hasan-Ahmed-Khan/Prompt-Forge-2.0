import { useState, useEffect } from 'react';

/**
 * Hook to get available models (installed locally or with API keys configured)
 * @param {string} modelType - Type of model to filter (e.g., 'checkpoint', 'lora', 'vae')
 * @returns {Object} { models, loading, error, refresh }
 */
function useAvailableModels(modelType = null) {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadModels = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if Electron API is available
      if (!window.electron?.ipcRenderer?.invoke) {
        console.warn('Electron IPC not available, using empty model list');
        setModels([]);
        setLoading(false);
        return;
      }

      // Get installed local models
      const installedModels = await window.electron.ipcRenderer.invoke('get-installed-models');

      // Get API configurations
      const apiConfig = await window.electron.ipcRenderer.invoke('get-api-config');

      // Get local LLM models (Ollama, HuggingFace)
      let localLLMModels = [];
      if (modelType === 'text' || !modelType) {
        try {
          localLLMModels = await window.electron.ipcRenderer.invoke('get-local-llm-models');
        } catch (err) {
          console.warn('Failed to load local LLM models:', err);
        }
      }

      // Combine local and API models
      const availableModels = [];

      // Add installed local models (checkpoints, LoRAs, etc.)
      if (installedModels && Array.isArray(installedModels)) {
        installedModels.forEach(model => {
          if (!modelType || model.type === modelType) {
            availableModels.push({
              ...model,
              source: 'local',
              available: true,
            });
          }
        });
      }

      // Add local LLM models
      if (localLLMModels && Array.isArray(localLLMModels)) {
        localLLMModels.forEach(model => {
          availableModels.push({
            ...model,
            type: 'text',
            source: 'local',
            available: true,
          });
        });
      }

      // Add API-based models if keys are configured
      if (apiConfig) {
        // Image Generation APIs
        if (!modelType || modelType === 'checkpoint') {
          // Stability AI - Latest models (November 2025)
          if (apiConfig.stabilityAI?.apiKey) {
            // SDXL (current generation)
            availableModels.push({
              id: 'stable-diffusion-xl-1024-v1-0',
              name: 'Stable Diffusion XL',
              type: 'checkpoint',
              source: 'api',
              provider: 'Stability AI',
              available: true,
              baseModel: 'SDXL',
              description: '🌟 Current flagship'
            });
            availableModels.push({
              id: 'sdxl-turbo',
              name: 'SDXL Turbo',
              type: 'checkpoint',
              source: 'api',
              provider: 'Stability AI',
              available: true,
              baseModel: 'SDXL',
              description: '⚡ Near real-time generation'
            });
            // SD 3.5 (if available)
            availableModels.push({
              id: 'stable-diffusion-3-5-large',
              name: 'SD 3.5 Large',
              type: 'checkpoint',
              source: 'api',
              provider: 'Stability AI',
              available: true,
              baseModel: 'SD3.5',
              description: 'Highest quality'
            });
            availableModels.push({
              id: 'stable-diffusion-3-5-large-turbo',
              name: 'SD 3.5 Large Turbo',
              type: 'checkpoint',
              source: 'api',
              provider: 'Stability AI',
              available: true,
              baseModel: 'SD3.5',
              description: 'Fast with great quality'
            });
            // Note: Older SD models are retired
          }

          // OpenAI DALL-E
          if (apiConfig.openai?.apiKey) {
            availableModels.push({
              id: 'dalle-3',
              name: 'DALL-E 3',
              type: 'checkpoint',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              baseModel: 'DALLE',
            });
            availableModels.push({
              id: 'dalle-2',
              name: 'DALL-E 2',
              type: 'checkpoint',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              baseModel: 'DALLE',
            });
            // GPT-4o image generation (multimodal)
            availableModels.push({
              id: 'gpt-4o-image',
              name: 'GPT-4o Image',
              type: 'checkpoint',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              baseModel: 'GPT-4o',
            });
          }

          // Midjourney (if configured)
          if (apiConfig.midjourney?.apiKey) {
            availableModels.push({
              id: 'midjourney-v7',
              name: 'Midjourney v7',
              type: 'checkpoint',
              source: 'api',
              provider: 'Midjourney',
              available: true,
              baseModel: 'MJ',
            });
          }

          // Replicate
          if (apiConfig.replicate?.apiKey) {
            availableModels.push({
              id: 'replicate-sdxl',
              name: 'SDXL',
              type: 'checkpoint',
              source: 'api',
              provider: 'Replicate',
              available: true,
              baseModel: 'SDXL',
            });
          }

          // Google Imagen (via Vertex AI / Google AI Studio)
          if (apiConfig.gemini?.apiKey || apiConfig.vertex?.apiKey) {
            availableModels.push({
              id: 'imagen-4',
              name: 'Imagen 4',
              type: 'checkpoint',
              source: 'api',
              provider: 'Google',
              available: true,
              baseModel: 'Imagen',
            });
          }
        }

        // Text Generation APIs
        if (!modelType || modelType === 'text') {
          // OpenAI - Latest models (November 2025)
          if (apiConfig.openai?.apiKey) {
            // GPT-5 family (2025)
            availableModels.push({
              id: 'gpt-5',
              name: 'GPT-5',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🌟 Latest flagship model (2025)',
              contextWindow: 'Large'
            });
            availableModels.push({
              id: 'gpt-5-instant',
              name: 'GPT-5 Instant',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '⚡ Fast GPT-5 variant',
              contextWindow: 'Large'
            });
            // GPT-4.1 family
            availableModels.push({
              id: 'gpt-4.1',
              name: 'GPT-4.1',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🧠 Enhanced reasoning',
              contextWindow: 'Large'
            });
            availableModels.push({
              id: 'gpt-4.1-nano',
              name: 'GPT-4.1 Nano',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '⚡ Fast and efficient',
              contextWindow: 'Medium'
            });
            // O1 reasoning models
            availableModels.push({
              id: 'o1',
              name: 'O1',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🎯 Advanced reasoning',
              contextWindow: 'Large'
            });
            availableModels.push({
              id: 'o1-mini',
              name: 'O1 Mini',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '⚡ Faster reasoning',
              contextWindow: 'Medium'
            });
            availableModels.push({
              id: 'o1-preview',
              name: 'O1 Preview',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🔬 Preview version',
              contextWindow: 'Large'
            });
            // GPT-4o family
            availableModels.push({
              id: 'gpt-4o',
              name: 'GPT-4o',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🎨 Multimodal flagship',
              contextWindow: '128K'
            });
            availableModels.push({
              id: 'gpt-4o-mini',
              name: 'GPT-4o Mini',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '💰 Fast and affordable',
              contextWindow: '128K'
            });
            availableModels.push({
              id: 'gpt-4o-mini-realtime',
              name: 'GPT-4o Mini Realtime',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: '🎙️ Real-time audio/video',
              contextWindow: 'Streaming'
            });
            // GPT-4 family
            availableModels.push({
              id: 'gpt-4-turbo',
              name: 'GPT-4 Turbo',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: 'Fast GPT-4',
              contextWindow: '128K'
            });
            availableModels.push({
              id: 'gpt-4',
              name: 'GPT-4',
              type: 'text',
              source: 'api',
              provider: 'OpenAI',
              available: true,
              description: 'Original GPT-4',
              contextWindow: '8K'
            });
            // Note: GPT-3.5 is deprecated/retired
          }

          // Google Gemini - Latest models (November 2025)
          if (apiConfig.gemini?.apiKey) {
            // Gemini 3 family
            availableModels.push({
              id: 'gemini-3-pro-preview',
              name: 'Gemini 3 Pro Preview',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: '💎 Newest pro model (Preview)',
              contextWindow: '2M multimodal'
            });
            availableModels.push({
              id: 'gemini-3-flash-preview',
              name: 'Gemini 3 Flash Preview',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: '⚡ Fastest new model (Preview)',
              contextWindow: '2M multimodal'
            });
            // Gemini 2.5 family
            availableModels.push({
              id: 'gemini-2.5-pro',
              name: 'Gemini 2.5 Pro',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: '🌟 Latest pro model',
              contextWindow: '100K+ multimodal'
            });
            availableModels.push({
              id: 'gemini-2.5-flash',
              name: 'Gemini 2.5 Flash',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: '⚡ Fast and efficient',
              contextWindow: '100K+ multimodal'
            });
            availableModels.push({
              id: 'gemini-2.5-flash-lite',
              name: 'Gemini 2.5 Flash Lite',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: '💰 Ultra-fast and cheap',
              contextWindow: '100K+ multimodal'
            });
            // Gemini 1.5 family (still supported)
            availableModels.push({
              id: 'gemini-1.5-pro',
              name: 'Gemini 1.5 Pro',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: 'Previous gen pro',
              contextWindow: '100K+'
            });
            availableModels.push({
              id: 'gemini-1.5-flash',
              name: 'Gemini 1.5 Flash',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: 'Previous gen fast',
              contextWindow: '100K+'
            });
            availableModels.push({
              id: 'gemini-1.5-flash-8b',
              name: 'Gemini 1.5 Flash 8B',
              type: 'text',
              source: 'api',
              provider: 'Google',
              available: true,
              description: 'Compact model',
              contextWindow: '100K+'
            });
          }

          // Anthropic Claude - Latest models (November 2025)
          if (apiConfig.anthropic?.apiKey) {
            // Claude 3.5 family
            availableModels.push({
              id: 'claude-3-5-opus',
              name: 'Claude 3.5 Opus',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: '🌟 Most powerful model',
              contextWindow: '200K'
            });
            availableModels.push({
              id: 'claude-3-5-sonnet-20241022',
              name: 'Claude 3.5 Sonnet',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: '🌟 Latest with tool use',
              contextWindow: '200K'
            });
            availableModels.push({
              id: 'claude-3-5-haiku-20241022',
              name: 'Claude 3.5 Haiku',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: '⚡ Fast with vision',
              contextWindow: '200K'
            });
            // Claude 3 family
            availableModels.push({
              id: 'claude-3-opus-20240229',
              name: 'Claude 3 Opus',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: '🧠 Most capable',
              contextWindow: '200K'
            });
            availableModels.push({
              id: 'claude-3-sonnet-20240229',
              name: 'Claude 3 Sonnet',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: 'Balanced performance',
              contextWindow: '200K'
            });
            availableModels.push({
              id: 'claude-3-haiku-20240307',
              name: 'Claude 3 Haiku',
              type: 'text',
              source: 'api',
              provider: 'Anthropic',
              available: true,
              description: 'Fast and affordable',
              contextWindow: '200K'
            });
            // Note: Claude 2.x is deprecated
          }

          // Cohere - Latest models (November 2025)
          if (apiConfig.cohere?.apiKey) {
            // Command A family (2025)
            availableModels.push({
              id: 'command-a-03-2025',
              name: 'Command A (Mar 2025)',
              type: 'text',
              source: 'api',
              provider: 'Cohere',
              available: true,
              description: '🌟 Latest text model',
              contextWindow: '256K'
            });
            availableModels.push({
              id: 'command-a-vision-03-2025',
              name: 'Command A Vision',
              type: 'text',
              source: 'api',
              provider: 'Cohere',
              available: true,
              description: '👁️ Vision multimodality',
              contextWindow: '256K'
            });
            availableModels.push({
              id: 'command-a-reasoning-03-2025',
              name: 'Command A Reasoning',
              type: 'text',
              source: 'api',
              provider: 'Cohere',
              available: true,
              description: '🧠 Enhanced reasoning',
              contextWindow: '256K'
            });
            // Command R family (2024)
            availableModels.push({
              id: 'command-r-plus-08-2024',
              name: 'Command R+ (Aug 2024)',
              type: 'text',
              source: 'api',
              provider: 'Cohere',
              available: true,
              description: 'Enhanced RAG',
              contextWindow: '128K'
            });
            availableModels.push({
              id: 'command-r-08-2024',
              name: 'Command R (Aug 2024)',
              type: 'text',
              source: 'api',
              provider: 'Cohere',
              available: true,
              description: 'Fast RAG',
              contextWindow: '128K'
            });
          }
        }
      }

      // Filter by type if specified
      const filteredModels = modelType
        ? availableModels.filter(m => m.type === modelType)
        : availableModels;

      setModels(filteredModels);
    } catch (err) {
      console.error('Failed to load available models:', err);
      setError(err.message || 'Failed to load models');
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, [modelType]);

  return {
    models,
    loading,
    error,
    refresh: loadModels,
  };
}

export default useAvailableModels;

import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './UniversalModelManager.css';

/**
 * Universal Model Manager
 * Comprehensive model management with hardware specs, Ollama/HuggingFace installation,
 * and checkpoint file management for image generation
 */
function UniversalModelManager() {
  const [activeTab, setActiveTab] = useState('hardware');
  const [hardwareInfo, setHardwareInfo] = useState(null);
  const [models, setModels] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [activeDownloads, setActiveDownloads] = useState([]);

  // Ollama state
  const [ollamaModels, setOllamaModels] = useState([]);
  const [ollamaSearch, setOllamaSearch] = useState('');
  const [ollamaInstalled, setOllamaInstalled] = useState(false);
  const [installedOllamaModels, setInstalledOllamaModels] = useState([]);

  // HuggingFace state
  const [hfModels, setHfModels] = useState([]);
  const [hfSearch, setHfSearch] = useState('');
  const [showHfRecommended, setShowHfRecommended] = useState(true);

  // CivitAI state
  const [civitaiModels, setCivitaiModels] = useState([]);
  const [civitaiSearch, setCivitaiSearch] = useState('');
  const [showCivitaiRecommended, setShowCivitaiRecommended] = useState(true);

  // Installation modal state
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [installModelName, setInstallModelName] = useState('');
  const [installProgress, setInstallProgress] = useState(0);
  const [installStatus, setInstallStatus] = useState('');
  const [currentInstallId, setCurrentInstallId] = useState(null);
  const [installProgressInterval, setInstallProgressInterval] = useState(null);

  // HuggingFace install modal state
  const [showHfInstallModal, setShowHfInstallModal] = useState(false);
  const [hfInstallModelId, setHfInstallModelId] = useState('');
  const [hfInstallProgress, setHfInstallProgress] = useState(0);
  const [hfInstallStatus, setHfInstallStatus] = useState('');

  useEffect(() => {
    loadHardwareInfo();
    loadModels();
    loadStatistics();
    loadActiveDownloads();
    checkOllamaAndLoadModels(); // Check Ollama and load installed models
    handleSearchHuggingFace(); // Load recommended HuggingFace models
    handleSearchCivitAI(); // Load recommended CivitAI models

    // Poll for download updates
    const interval = setInterval(loadActiveDownloads, 2000);
    return () => clearInterval(interval);
  }, []);

  const loadHardwareInfo = async () => {
    try {
      const info = await api.getHardwareInfo();
      setHardwareInfo(info);
    } catch (error) {
      console.error('Failed to load hardware info:', error);
    }
  };

  const loadModels = async () => {
    try {
      setLoading(true);
      const allModels = await api.getAllModels();
      setModels(allModels);
    } catch (error) {
      console.error('Failed to load models:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const stats = await api.getModelStatistics();
      setStatistics(stats);
    } catch (error) {
      console.error('Failed to load statistics:', error);
    }
  };

  const loadActiveDownloads = async () => {
    try {
      const downloads = await api.getActiveDownloads();
      setActiveDownloads(downloads);
    } catch (error) {
      console.error('Failed to load active downloads:', error);
    }
  };

  const checkOllamaAndLoadModels = async () => {
    try {
      // Check if Ollama is installed
      const installed = await api.isOllamaInstalled();
      setOllamaInstalled(installed);

      if (installed) {
        // Load installed Ollama models
        const models = await api.getOllamaModels();
        setInstalledOllamaModels(models);
      }

      // Always load recommended models
      handleSearchOllama();
    } catch (error) {
      console.error('Failed to check Ollama:', error);
      setOllamaInstalled(false);
      setInstalledOllamaModels([]);
      handleSearchOllama(); // Still show recommended models
    }
  };

  const handleScanModels = async () => {
    try {
      setLoading(true);
      await api.scanModels();
      await loadModels();
      await loadStatistics();
    } catch (error) {
      console.error('Failed to scan models:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchOllama = async () => {
    // Latest Ollama models (verified November 2025)
    const popularModels = [
      // Llama 3.2 models (Latest stable)
      { name: 'llama3.2:1b', description: 'Llama 3.2 1B - Lightweight, efficient for edge devices', size: '1.3GB', category: 'text' },
      { name: 'llama3.2:3b', description: 'Llama 3.2 3B - Balanced performance for local use', size: '2.0GB', category: 'text' },
      { name: 'llama3.2:11b', description: 'Llama 3.2 11B - High performance vision-capable model', size: '7.9GB', category: 'text' },
      { name: 'llama3.2:90b', description: 'Llama 3.2 90B - State-of-the-art vision-language model', size: '54GB', category: 'text' },

      // Llama 3.1 models (Still widely used)
      { name: 'llama3.1:8b', description: 'Llama 3.1 8B - 128K context, excellent general-purpose', size: '4.7GB', category: 'text' },
      { name: 'llama3.1:70b', description: 'Llama 3.1 70B - 128K context, powerful reasoning', size: '39GB', category: 'text' },
      { name: 'llama3.1:405b', description: 'Llama 3.1 405B - 128K context, state-of-the-art (API/research)', size: '227GB', category: 'text' },

      // Mistral models
      { name: 'mistral:7b', description: 'Mistral 7B v0.3 - Updated 32K context', size: '4.1GB', category: 'text' },
      { name: 'mistral-nemo:12b', description: 'Mistral Nemo 12B - 32K context, Mistral+Microsoft', size: '6.6GB', category: 'text' },
      { name: 'mixtral:8x22b', description: 'Mixtral 8x22B - 64K context, 141B params MoE', size: '72GB', category: 'text' },

      // Microsoft Phi models
      { name: 'phi3.5:mini', description: 'Phi-3.5 Mini 3.8B - 128K context, highly efficient', size: '2.3GB', category: 'text' },
      { name: 'phi3.5:14b', description: 'Phi-3.5 Medium 14B - 128K context, balanced performance', size: '7.9GB', category: 'text' },

      // Google Gemma 2 models
      { name: 'gemma2:2b', description: 'Gemma 2 2B - 8K context, lightweight', size: '1.4GB', category: 'text' },
      { name: 'gemma2:9b', description: 'Gemma 2 9B - 8K context, significant improvements', size: '5.2GB', category: 'text' },
      { name: 'gemma2:27b', description: 'Gemma 2 27B - 8K context, largest Gemma model', size: '15GB', category: 'text' },

      // Qwen 2.5 models
      { name: 'qwen2.5:7b', description: 'Qwen 2.5 7B - 128K context, coding & math specialist', size: '4.1GB', category: 'text' },
      { name: 'qwen2.5:72b', description: 'Qwen 2.5 72B - 128K context, GPT-4 class open model', size: '40GB', category: 'text' },
      { name: 'qwen2.5:1.5b', description: 'Qwen 2.5 1.5B - 128K context, ultra efficient', size: '0.9GB', category: 'text' },
      { name: 'qwen2.5-coder:7b', description: 'Qwen 2.5 Coder 7B - SOTA coding model', size: '4.1GB', category: 'code' },

      // Code generation models
      { name: 'deepseek-coder-v2:236b', description: 'DeepSeek Coder V2 236B - State-of-the-art MoE code model', size: '121GB', category: 'code' },
      { name: 'starcoder2:15b', description: 'StarCoder 2 15B - Trained on Stack v2 dataset', size: '8.4GB', category: 'code' },

      // Vision models (multimodal)
      { name: 'llama3.2-vision:11b', description: 'Llama 3.2 Vision 11B - Official multimodal model', size: '7.9GB', category: 'vision' },
      { name: 'llava-llama3:8b', description: 'LLaVA Llama3 8B - Latest multimodal with Llama 3.1', size: '5.0GB', category: 'vision' },
      { name: 'llava:13b', description: 'LLaVA 13B - Vision + language understanding', size: '7.4GB', category: 'vision' },
    ];

    const filtered = ollamaSearch
      ? popularModels.filter(m =>
        m.name.toLowerCase().includes(ollamaSearch.toLowerCase()) ||
        m.description.toLowerCase().includes(ollamaSearch.toLowerCase()) ||
        m.category.toLowerCase().includes(ollamaSearch.toLowerCase())
      )
      : popularModels;

    setOllamaModels(filtered);
  };

  const getRecommendedHuggingFaceModels = () => {
    // Latest stable models (verified November 2025)
    return [
      // Stable Diffusion 3.5 (Latest architecture)
      {
        id: 'stabilityai/stable-diffusion-3.5-large',
        name: 'Stable Diffusion 3.5 Large',
        author: 'Stability AI',
        downloads: 500000,
        likes: 25000,
        tags: ['text-to-image', 'sd3.5', 'mmdit', 'high-quality', '1024x1024'],
        description: 'SD3.5 8B params, superior prompt adherence and quality',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'stabilityai/stable-diffusion-3.5-medium',
        name: 'Stable Diffusion 3.5 Medium',
        author: 'Stability AI',
        downloads: 350000,
        likes: 15000,
        tags: ['text-to-image', 'sd3.5', 'efficient', '1024x1024'],
        description: 'SD3.5 2.5B params, balanced quality and speed',
        source: 'huggingface',
        recommended: true
      },
      // FLUX Models (Black Forest Labs - Diffusion Transformer)
      {
        id: 'black-forest-labs/FLUX.1-dev',
        name: 'FLUX.1 Dev',
        author: 'Black Forest Labs',
        downloads: 3500000,
        likes: 120000,
        tags: ['text-to-image', 'flux', 'dit', 'high-quality', '1024x1024'],
        description: 'Powerful DiT model, 10.1GB, research/development use',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'black-forest-labs/FLUX.1-schnell',
        name: 'FLUX.1 Schnell',
        author: 'Black Forest Labs',
        downloads: 1500000,
        likes: 80000,
        tags: ['text-to-image', 'flux', 'fast', 'real-time', '1024x1024'],
        description: 'Fast FLUX variant, 2.06GB, optimized for speed',
        source: 'huggingface',
        recommended: true
      },
      // SDXL Models (Still widely used)
      {
        id: 'stabilityai/stable-diffusion-xl-base-1.0',
        name: 'Stable Diffusion XL 1.0',
        author: 'Stability AI',
        downloads: 14000000,
        likes: 45000,
        tags: ['text-to-image', 'sdxl', '1024x1024', 'stable-diffusion'],
        description: 'Foundation SDXL model, 6.94GB, widely compatible',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'stabilityai/sdxl-turbo',
        name: 'SDXL Turbo',
        author: 'Stability AI',
        downloads: 1700000,
        likes: 18000,
        tags: ['text-to-image', 'sdxl', 'turbo', 'fast', 'single-step'],
        description: 'Real-time SDXL, 6.94GB, single-step generation',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'ByteDance/SDXL-Lightning',
        name: 'SDXL Lightning',
        author: 'ByteDance',
        downloads: 800000,
        likes: 12000,
        tags: ['text-to-image', 'sdxl', 'lightning', 'fast', '2-8 steps'],
        description: 'Lightning-fast SDXL, 5.14GB, 2-8 steps, Apache 2.0',
        source: 'huggingface',
        recommended: true
      },
      // Other High-Quality Models
      {
        id: 'playgroundai/playground-v2.5-1024px-aesthetic',
        name: 'Playground v2.5',
        author: 'Playground AI',
        downloads: 500000,
        likes: 9000,
        tags: ['text-to-image', 'aesthetic', '1024x1024', 'artistic'],
        description: 'Aesthetic-focused, 6.95GB, vibrant outputs',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'PixArt-alpha/PixArt-Sigma-XL-2-1024-MS',
        name: 'PixArt-Sigma XL',
        author: 'PixArt',
        downloads: 200000,
        likes: 6000,
        tags: ['text-to-image', 'dit', 'efficient', '1024x1024'],
        description: 'Efficient DiT model, 2.56GB, low VRAM',
        source: 'huggingface',
        recommended: true
      },
      // Video Generation Models
      {
        id: 'stabilityai/stable-video-diffusion-img2vid-xt',
        name: 'Stable Video Diffusion XT',
        author: 'Stability AI',
        downloads: 1200000,
        likes: 15000,
        tags: ['video-generation', 'img2vid', '1024x576', '25-frames'],
        description: 'Image-to-video, 5.22GB, 25 frames, 1024x576',
        source: 'huggingface',
        recommended: true
      },
      {
        id: 'ali-vilab/i2vgen-xl',
        name: 'I2VGen-XL',
        author: 'Alibaba',
        downloads: 300000,
        likes: 5000,
        tags: ['video-generation', 'text-to-video', 'hd', '1280x720'],
        description: 'HD video generation, 11.2GB, 1280x720',
        source: 'huggingface',
        recommended: true
      },
      // Classic SD 1.5 (Still widely used for fine-tunes)
      {
        id: 'runwayml/stable-diffusion-v1-5',
        name: 'Stable Diffusion 1.5',
        author: 'Runway ML',
        downloads: 14000000,
        likes: 50000,
        tags: ['text-to-image', 'sd15', '512x512', 'classic', 'legacy'],
        description: 'Classic SD 1.5, vast ecosystem, widely compatible',
        source: 'huggingface',
        recommended: true
      },
    ];
  };

  const handleSearchHuggingFace = async () => {
    if (!hfSearch.trim()) {
      // Show recommended models if no search query
      setHfModels(getRecommendedHuggingFaceModels());
      setShowHfRecommended(true);
      return;
    }

    try {
      setLoading(true);
      setShowHfRecommended(false);
      const results = await api.searchHuggingFace(hfSearch, {
        filter: 'text-to-image',
        limit: 20
      });
      setHfModels(results);
    } catch (error) {
      console.error('Failed to search HuggingFace:', error);
      // Fallback to recommended models on error
      setHfModels(getRecommendedHuggingFaceModels());
      setShowHfRecommended(true);
    } finally {
      setLoading(false);
    }
  };

  const getRecommendedCivitAIModels = () => {
    // Top-rated models from CivitAI (verified November 2025)
    return [
      // Realistic Models (SDXL)
      {
        id: 133005,
        name: 'Juggernaut XL',
        author: 'Kandoo AI',
        downloads: 4100000,
        likes: 60000,
        tags: ['realistic', 'photography', 'portrait', 'cinematic', 'sdxl'],
        description: 'V9 + RunDiffusion Photo V2 - Stunning photorealistic and cinematic',
        versions: [
          { id: 515359, name: 'V9 + RunDiffusion Photo V2', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 108107,
        name: 'RealVisXL',
        author: 'SG_161222',
        downloads: 1900000,
        likes: 20000,
        tags: ['realistic', 'photorealistic', 'photography', 'sdxl'],
        description: 'V4.0 Lightning - Highest level of photorealism',
        versions: [
          { id: 459748, name: 'V4.0 + Lightning', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 112902,
        name: 'DreamShaper XL',
        author: 'Lykon',
        downloads: 1500000,
        likes: 16000,
        tags: ['character', 'concept art', 'artistic', 'versatile', 'sdxl'],
        description: 'V2.1 Turbo - Versatile for realistic and artistic styles',
        versions: [
          { id: 263666, name: 'V2.1 Turbo', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      // Realistic Models (SD 1.5)
      {
        id: 4201,
        name: 'Realistic Vision',
        author: 'SG_161222',
        downloads: 7200000,
        likes: 55000,
        tags: ['realistic', 'photography', 'portrait', 'female', 'sd15'],
        description: 'V6.0 B1 - Legendary SD 1.5 for photorealistic portraits',
        versions: [
          { id: 245596, name: 'V6.0 B1', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 25694,
        name: 'epiCRealism',
        author: 'epinikion',
        downloads: 1600000,
        likes: 16000,
        tags: ['realistic', 'photorealistic', 'cinematic', 'asian', 'sd15'],
        description: 'V5 - Highly detailed natural-looking photorealism',
        versions: [
          { id: 492025, name: 'V5', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 4823,
        name: 'Deliberate',
        author: 'XpucT',
        downloads: 2700000,
        likes: 24000,
        tags: ['general purpose', 'photorealistic', 'illustration', 'sfw', 'sd15'],
        description: 'V5 - Flexible model for realistic to artistic illustration',
        versions: [
          { id: 496738, name: 'V5', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
      // Anime Models (SDXL)
      {
        id: 119229,
        name: 'Animagine XL',
        author: 'Cagliostro Research Lab',
        downloads: 2300000,
        likes: 22000,
        tags: ['anime', 'illustration', 'character', '2.5d', 'sdxl'],
        description: 'V3.1 - Definitive high-quality anime model for SDXL',
        versions: [
          { id: 358385, name: 'V3.1', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 257749,
        name: 'Pony Diffusion XL',
        author: 'AstraliteHeart',
        downloads: 900000,
        likes: 10000,
        tags: ['anime', 'furry', 'cartoon', 'artistic', 'sdxl'],
        description: 'V6 XL - Advanced anime/cartoon with tagging system',
        versions: [
          { id: 290640, name: 'V6 XL', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 132622,
        name: 'AutismMix SDXL',
        author: 'Autism',
        downloads: 450000,
        likes: 6000,
        tags: ['anime', '2.5d', 'semi-realistic', 'girl', 'sdxl'],
        description: 'V3.0 - Distinct high-quality semi-realistic anime style',
        versions: [
          { id: 493992, name: 'V3.0', baseModel: 'SDXL 1.0' }
        ],
        source: 'civitai',
        recommended: true
      },
      // Anime Models (SD 1.5)
      {
        id: 9409,
        name: 'Anything',
        author: 'Linaqruf',
        downloads: 2900000,
        likes: 26000,
        tags: ['anime', 'versatile', 'illustration', 'general purpose', 'sd15'],
        description: 'V5 - Famous versatile anime model, base for many mixes',
        versions: [
          { id: 100205, name: 'V5', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 7240,
        name: 'MeinaMix',
        author: 'Meina',
        downloads: 1500000,
        likes: 15000,
        tags: ['anime', 'illustration', 'girl', 'cute', 'sd15'],
        description: 'V11 - Beautiful clean illustrative anime style',
        versions: [
          { id: 119246, name: 'V11', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
      {
        id: 9429,
        name: 'AbyssOrangeMix3',
        author: 'WarriorMama777',
        downloads: 1500000,
        likes: 15000,
        tags: ['anime', 'illustration', 'sfw', 'nsfw', 'sd15'],
        description: 'AOM3A1 - Classic sharp high-contrast illustrative style',
        versions: [
          { id: 40161, name: 'AOM3A1', baseModel: 'SD 1.5' }
        ],
        source: 'civitai',
        recommended: true
      },
    ];
  };

  const handleSearchCivitAI = async () => {
    if (!civitaiSearch.trim()) {
      // Show recommended models if no search query
      setCivitaiModels(getRecommendedCivitAIModels());
      setShowCivitaiRecommended(true);
      return;
    }

    try {
      setLoading(true);
      setShowCivitaiRecommended(false);
      const results = await api.searchCivitAI(civitaiSearch, {
        types: ['Checkpoint', 'LORA'],
        limit: 20
      });
      setCivitaiModels(results);
    } catch (error) {
      console.error('Failed to search CivitAI:', error);
      // Fallback to recommended models on error
      setCivitaiModels(getRecommendedCivitAIModels());
      setShowCivitaiRecommended(true);
    } finally {
      setLoading(false);
    }
  };

  const isModelInstalled = (modelName) => {
    // Check if model is in installed list
    // Handle both exact matches and partial matches (e.g., "llama3.1:8b" matches "llama3.1")
    return installedOllamaModels.some(m => {
      const installedName = m.name.toLowerCase();
      const searchName = modelName.toLowerCase();
      return installedName === searchName ||
        installedName.startsWith(searchName.split(':')[0]);
    });
  };

  const handleInstallOllama = async (modelName) => {
    try {
      // Show install modal
      setInstallModelName(modelName);
      setInstallProgress(0);
      setInstallStatus('Starting installation...');
      setShowInstallModal(true);

      // Start installation
      const response = await api.installOllamaModel(modelName);

      if (response.success) {
        setCurrentInstallId(response.installId);
        setInstallStatus('Installing...');

        // Poll for progress
        const interval = setInterval(async () => {
          await checkInstallProgress(response.installId);
        }, 1000);

        setInstallProgressInterval(interval);
      } else {
        setInstallStatus(`Error: ${response.error}`);
      }
    } catch (error) {
      setInstallStatus(`Failed to install: ${error.message}`);
    }
  };

  const checkInstallProgress = async (installId) => {
    try {
      const data = await api.getOllamaInstallProgress(installId);

      if (data.success) {
        setInstallProgress(Math.min(data.progress || 0, 100));

        if (data.status === 'completed') {
          setInstallStatus('Installation completed!');
          setInstallProgress(100);

          // Clear interval
          if (installProgressInterval) {
            clearInterval(installProgressInterval);
            setInstallProgressInterval(null);
          }

          // Refresh installed models
          setTimeout(async () => {
            await checkOllamaAndLoadModels();
            setShowInstallModal(false);
          }, 2000);
        } else if (data.status === 'failed') {
          setInstallStatus(`Installation failed (exit code: ${data.exitCode})`);
          if (installProgressInterval) {
            clearInterval(installProgressInterval);
            setInstallProgressInterval(null);
          }
        } else if (data.status === 'cancelled') {
          setInstallStatus('Installation cancelled');
          if (installProgressInterval) {
            clearInterval(installProgressInterval);
            setInstallProgressInterval(null);
          }
        }
      }
    } catch (error) {
      console.error('Failed to check install progress:', error);
    }
  };

  const handleCancelInstall = async () => {
    if (currentInstallId) {
      try {
        await api.cancelOllamaInstall(currentInstallId);
        setInstallStatus('Cancelling...');
      } catch (error) {
        console.error('Failed to cancel installation:', error);
      }
    }
  };

  const handleUninstallOllama = async (modelName) => {
    if (!confirm(`Are you sure you want to uninstall ${modelName}?`)) return;

    try {
      setLoading(true);
      const response = await api.uninstallOllamaModel(modelName);

      if (response.success) {
        alert(response.message);
        await checkOllamaAndLoadModels();
      } else {
        alert(`Failed to uninstall: ${response.error}`);
      }
    } catch (error) {
      alert(`Failed to uninstall: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadHF = async (modelId) => {
    try {
      // Show HF install modal
      setHfInstallModelId(modelId);
      setHfInstallProgress(0);
      setHfInstallStatus('Starting download...');
      setShowHfInstallModal(true);

      // Simulate progress animation (HF CLI doesn't provide real-time progress)
      const progressInterval = setInterval(() => {
        setHfInstallProgress(prev => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 10;
        });
      }, 500);

      // Start download
      const response = await api.downloadHuggingFaceModel(modelId, null, true);

      clearInterval(progressInterval);

      if (response.success) {
        setHfInstallProgress(100);
        setHfInstallStatus(response.message);

        if (response.warning) {
          setHfInstallStatus(`${response.message}\n\n${response.warning}`);
        }

        // Refresh hardware info to show newly installed Ollama model
        setTimeout(async () => {
          await checkOllamaAndLoadModels();
          setShowHfInstallModal(false);
        }, 3000);
      } else {
        setHfInstallStatus(`Error: ${response.error}`);
      }
    } catch (error) {
      setHfInstallStatus(`Failed to download: ${error.message}`);
    }
  };

  const handleDownloadCivitAI = async (modelId, versionId) => {
    try {
      await api.downloadFromCivitAI(modelId, versionId, {
        type: 'checkpoint'
      });
      alert(`Downloading model ${modelId}...`);
      await loadActiveDownloads();
    } catch (error) {
      alert(`Failed to download: ${error.message}`);
    }
  };

  const handleCancelDownload = async (downloadId) => {
    try {
      await api.cancelDownload(downloadId);
      await loadActiveDownloads();
    } catch (error) {
      console.error('Failed to cancel download:', error);
    }
  };

  const handleDeleteModel = async (modelId) => {
    if (!confirm('Are you sure you want to delete this model?')) return;

    try {
      await api.removeModel(modelId);
      await loadModels();
      await loadStatistics();
    } catch (error) {
      alert(`Failed to delete model: ${error.message}`);
    }
  };

  const filteredModels = models.filter(model => {
    const matchesSearch = !searchQuery ||
      model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      model.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      model.metadata?.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === 'all' || model.type === selectedType;

    return matchesSearch && matchesType;
  });

  const renderHardwareTab = () => (
    <div className="hardware-tab">
      <h2>System Hardware Specifications</h2>

      {!hardwareInfo ? (
        <div className="loading">Loading hardware information...</div>
      ) : (
        <div className="hardware-grid">
          {/* GPU Information */}
          <div className="hardware-card gpu-card">
            <h3>🎮 GPU</h3>
            {hardwareInfo.gpu.detected ? (
              <>
                <div className="hw-item">
                  <span className="hw-label">Name:</span>
                  <span className="hw-value">{hardwareInfo.gpu.name}</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">VRAM:</span>
                  <span className="hw-value">{hardwareInfo.gpu.vram} MB</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">VRAM Used:</span>
                  <span className="hw-value">{hardwareInfo.gpu.vramUsed} MB</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">VRAM Free:</span>
                  <span className="hw-value">{hardwareInfo.gpu.vramFree} MB</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">Utilization:</span>
                  <span className="hw-value">{hardwareInfo.gpu.utilization}%</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">Temperature:</span>
                  <span className="hw-value">{hardwareInfo.gpu.temperature}°C</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">Driver:</span>
                  <span className="hw-value">{hardwareInfo.gpu.driver}</span>
                </div>
                <div className="hw-item">
                  <span className="hw-label">Acceleration:</span>
                  <span className="hw-value">
                    {hardwareInfo.gpu.cuda && '✓ CUDA '}
                    {hardwareInfo.gpu.rocm && '✓ ROCm '}
                    {hardwareInfo.gpu.metal && '✓ Metal '}
                  </span>
                </div>
              </>
            ) : (
              <div className="hw-not-detected">No GPU detected</div>
            )}
          </div>

          {/* CPU Information */}
          <div className="hardware-card cpu-card">
            <h3>💻 CPU</h3>
            <div className="hw-item">
              <span className="hw-label">Model:</span>
              <span className="hw-value">{hardwareInfo.cpu.model}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Cores:</span>
              <span className="hw-value">{hardwareInfo.cpu.cores}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Speed:</span>
              <span className="hw-value">{hardwareInfo.cpu.speed} MHz</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Architecture:</span>
              <span className="hw-value">{hardwareInfo.cpu.architecture}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Utilization:</span>
              <span className="hw-value">{hardwareInfo.cpu.utilization}%</span>
            </div>
          </div>

          {/* Memory Information */}
          <div className="hardware-card memory-card">
            <h3>🧠 Memory</h3>
            <div className="hw-item">
              <span className="hw-label">Total:</span>
              <span className="hw-value">{hardwareInfo.memory.total.toFixed(2)} GB</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Used:</span>
              <span className="hw-value">{hardwareInfo.memory.used.toFixed(2)} GB</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Free:</span>
              <span className="hw-value">{hardwareInfo.memory.free.toFixed(2)} GB</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Utilization:</span>
              <span className="hw-value">{hardwareInfo.memory.utilization}%</span>
            </div>
          </div>

          {/* Platform Information */}
          <div className="hardware-card platform-card">
            <h3>⚙️ Platform</h3>
            <div className="hw-item">
              <span className="hw-label">OS:</span>
              <span className="hw-value">{hardwareInfo.platform.type}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Release:</span>
              <span className="hw-value">{hardwareInfo.platform.release}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Architecture:</span>
              <span className="hw-value">{hardwareInfo.platform.arch}</span>
            </div>
            <div className="hw-item">
              <span className="hw-label">Hostname:</span>
              <span className="hw-value">{hardwareInfo.platform.hostname}</span>
            </div>
          </div>
        </div>
      )}

      <button className="refresh-btn" onClick={loadHardwareInfo}>
        🔄 Refresh Hardware Info
      </button>
    </div>
  );

  const handleUploadModel = async () => {
    try {
      // Use Electron's dialog to select file
      if (window.electron?.invoke) {
        const result = await window.electron.invoke('select-model-file');

        if (result && !result.canceled && result.filePaths.length > 0) {
          const filePath = result.filePaths[0];

          // Copy file to models directory
          const copyResult = await window.electron.invoke('copy-model-file', filePath);

          if (copyResult.success) {
            alert(`Model uploaded successfully!\nLocation: ${copyResult.destination}`);
            await handleScanModels();
          } else {
            alert(`Failed to upload model: ${copyResult.error}`);
          }
        }
      }
    } catch (error) {
      alert(`Failed to upload model: ${error.message}`);
    }
  };

  const renderLocalModelsTab = () => (
    <div className="local-models-tab">
      <div className="models-header">
        <h2>Local Models</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="scan-btn" onClick={handleScanModels} disabled={loading}>
            {loading ? '⏳ Scanning...' : '🔍 Scan Models'}
          </button>
          <button
            className="upload-btn"
            onClick={handleUploadModel}
            disabled={loading}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            📁 Upload from File
          </button>
        </div>
      </div>

      {statistics && (
        <div className="statistics-bar">
          <div className="stat-item">
            <span className="stat-label">Total Models:</span>
            <span className="stat-value">{statistics.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Checkpoints:</span>
            <span className="stat-value">{statistics.byType.checkpoint || 0}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">LoRAs:</span>
            <span className="stat-value">{statistics.byType.lora || 0}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">ControlNet:</span>
            <span className="stat-value">{statistics.byType.controlnet || 0}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total Size:</span>
            <span className="stat-value">{statistics.totalSizeFormatted}</span>
          </div>
        </div>
      )}

      <div className="models-filters">
        <input
          type="text"
          className="search-input"
          placeholder="Search models..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          className="type-filter"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
        >
          <option value="all">All Types</option>
          <option value="checkpoint">Checkpoints</option>
          <option value="lora">LoRAs</option>
          <option value="controlnet">ControlNet</option>
          <option value="vae">VAE</option>
        </select>
      </div>

      <div className="models-list">
        {filteredModels.length === 0 ? (
          <div className="no-models">
            No models found. Click "Scan Models" to detect installed models.
          </div>
        ) : (
          filteredModels.map(model => (
            <div key={model.id} className="model-card">
              <div className="model-header">
                <h3 className="model-name">{model.name}</h3>
                <span className={`model-type type-${model.type}`}>{model.type}</span>
              </div>

              <div className="model-details">
                <div className="model-detail">
                  <span className="detail-label">Format:</span>
                  <span className="detail-value">{model.format}</span>
                </div>
                <div className="model-detail">
                  <span className="detail-label">Size:</span>
                  <span className="detail-value">{model.sizeFormatted}</span>
                </div>
                <div className="model-detail">
                  <span className="detail-label">VRAM:</span>
                  <span className="detail-value">~{model.performance.vramUsage} GB</span>
                </div>
                {model.metadata.baseModel !== 'Unknown' && (
                  <div className="model-detail">
                    <span className="detail-label">Base Model:</span>
                    <span className="detail-value">{model.metadata.baseModel}</span>
                  </div>
                )}
              </div>

              {model.metadata.tags && model.metadata.tags.length > 0 && (
                <div className="model-tags">
                  {model.metadata.tags.map(tag => (
                    <span key={tag} className="model-tag">{tag}</span>
                  ))}
                </div>
              )}

              <div className="model-actions">
                <button className="action-btn delete-btn" onClick={() => handleDeleteModel(model.id)}>
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderOllamaTab = () => (
    <div className="ollama-tab">
      <h2>Ollama Models</h2>
      <p className="tab-description">
        Install the latest LLM models using Ollama. Includes text, code, and vision models.
        {ollamaInstalled ? (
          <span className="recommended-badge">✓ Ollama Installed</span>
        ) : (
          <span className="warning-badge">⚠️ Ollama Not Installed</span>
        )}
      </p>

      {!ollamaInstalled && (
        <div className="ollama-not-installed">
          <h3>Ollama is not installed</h3>
          <p>To use local LLM models, please install Ollama first.</p>
          <a
            href="https://ollama.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="install-ollama-btn"
          >
            📥 Download Ollama
          </a>
        </div>
      )}

      {ollamaInstalled && installedOllamaModels.length > 0 && (
        <div className="installed-models-section">
          <h3>Installed Models ({installedOllamaModels.length})</h3>
          <div className="installed-models-list">
            {installedOllamaModels.map(model => (
              <div key={model.name} className="installed-model-card">
                <div className="installed-badge">✓ Installed</div>
                <h4>{model.name}</h4>
                <span className="model-size">Size: {model.size}</span>
                <button
                  className="uninstall-btn"
                  onClick={() => handleUninstallOllama(model.name)}
                  disabled={loading}
                >
                  🗑️ Uninstall
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="recommended-models-section">
        <h3>Recommended Models</h3>
        <div className="search-section">
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, category (text/code/vision)..."
            value={ollamaSearch}
            onChange={(e) => setOllamaSearch(e.target.value)}
          />
          <button className="search-btn" onClick={handleSearchOllama}>
            🔍 Search
          </button>
        </div>

        <div className="models-grid">
          {ollamaModels.map(model => {
            const installed = isModelInstalled(model.name);
            return (
              <div key={model.name} className={`install-card ${installed ? 'model-installed' : ''}`}>
                <div className="model-category-badge">{model.category}</div>
                {installed && <div className="installed-star">✓</div>}
                <h3>{model.name}</h3>
                <p className="model-description">{model.description}</p>
                <div className="model-size">Size: {model.size}</div>
                <button
                  className={installed ? 'installed-btn' : 'install-btn'}
                  onClick={() => !installed && handleInstallOllama(model.name)}
                  disabled={installed || loading}
                >
                  {installed ? '✓ Installed' : '⬇️ Install'}
                </button>
              </div>
            );
          })}
        </div>

        {ollamaModels.length === 0 && (
          <div className="empty-state">
            Click "Search" to see the latest Ollama models
          </div>
        )}
      </div>
    </div>
  );

  const renderHuggingFaceTab = () => (
    <div className="huggingface-tab">
      <h2>HuggingFace Models</h2>
      <p className="tab-description">
        Download the latest stable models from HuggingFace Hub for image and video generation.
        {showHfRecommended && <span className="recommended-badge">✨ Showing Recommended Models</span>}
      </p>

      <div className="search-section">
        <input
          type="text"
          className="search-input"
          placeholder="Search HuggingFace models or leave empty for recommended..."
          value={hfSearch}
          onChange={(e) => setHfSearch(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearchHuggingFace()}
        />
        <button className="search-btn" onClick={handleSearchHuggingFace} disabled={loading}>
          {loading ? '⏳ Searching...' : (hfSearch ? '🔍 Search' : '✨ Show Recommended')}
        </button>
      </div>

      <div className="models-grid">
        {hfModels.map(model => (
          <div key={model.id} className="install-card">
            {model.recommended && <span className="recommended-star">⭐</span>}
            <h3>{model.name}</h3>
            {model.description && <p className="model-description">{model.description}</p>}
            <div className="model-meta">
              <span>👤 {model.author}</span>
              <span>⬇️ {model.downloads.toLocaleString()}</span>
              <span>❤️ {model.likes.toLocaleString()}</span>
            </div>
            {model.tags && model.tags.length > 0 && (
              <div className="model-tags-small">
                {model.tags.slice(0, 4).map(tag => (
                  <span key={tag} className="tag-small">{tag}</span>
                ))}
              </div>
            )}
            <button className="install-btn" onClick={() => handleDownloadHF(model.id, 'model.safetensors')}>
              ⬇️ Download
            </button>
          </div>
        ))}
      </div>

      {hfModels.length === 0 && !loading && (
        <div className="empty-state">
          Click "Show Recommended" to see the latest stable models
        </div>
      )}
    </div>
  );

  const renderCivitAITab = () => (
    <div className="civitai-tab">
      <h2>CivitAI Models</h2>
      <p className="tab-description">
        Download the most popular and latest community models from CivitAI.
        {showCivitaiRecommended && <span className="recommended-badge">✨ Showing Top Rated Models</span>}
      </p>

      <div className="search-section">
        <input
          type="text"
          className="search-input"
          placeholder="Search CivitAI models or leave empty for top rated..."
          value={civitaiSearch}
          onChange={(e) => setCivitaiSearch(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearchCivitAI()}
        />
        <button className="search-btn" onClick={handleSearchCivitAI} disabled={loading}>
          {loading ? '⏳ Searching...' : (civitaiSearch ? '🔍 Search' : '✨ Show Top Rated')}
        </button>
      </div>

      <div className="models-grid">
        {civitaiModels.map(model => (
          <div key={model.id} className="install-card">
            {model.recommended && <span className="recommended-star">⭐</span>}
            <h3>{model.name}</h3>
            {model.description && <p className="model-description">{model.description}</p>}
            <div className="model-meta">
              <span>👤 {model.author}</span>
              <span>⬇️ {model.downloads.toLocaleString()}</span>
              <span>❤️ {model.likes.toLocaleString()}</span>
            </div>
            {model.tags && model.tags.length > 0 && (
              <div className="model-tags-small">
                {model.tags.slice(0, 4).map(tag => (
                  <span key={tag} className="tag-small">{tag}</span>
                ))}
              </div>
            )}
            {model.versions && model.versions.length > 0 && (
              <select className="version-select">
                {model.versions.map(version => (
                  <option key={version.id} value={version.id}>
                    {version.name} ({version.baseModel})
                  </option>
                ))}
              </select>
            )}
            <button
              className="install-btn"
              onClick={() => handleDownloadCivitAI(model.id, model.versions[0]?.id)}
            >
              ⬇️ Download
            </button>
          </div>
        ))}
      </div>

      {civitaiModels.length === 0 && !loading && (
        <div className="empty-state">
          Click "Show Top Rated" to see the most popular models
        </div>
      )}
    </div>
  );

  const renderDownloadsTab = () => (
    <div className="downloads-tab">
      <h2>Active Downloads</h2>

      {activeDownloads.length === 0 ? (
        <div className="no-downloads">No active downloads</div>
      ) : (
        <div className="downloads-list">
          {activeDownloads.map(download => (
            <div key={download.id} className="download-card">
              <div className="download-header">
                <h3>{download.filename || download.modelName}</h3>
                <span className={`download-status status-${download.status}`}>
                  {download.status}
                </span>
              </div>

              <div className="download-progress">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${download.progress || 0}%` }}
                  />
                </div>
                <span className="progress-text">{download.progress || 0}%</span>
              </div>

              {download.totalSize > 0 && (
                <div className="download-size">
                  {(download.downloadedSize / (1024 ** 3)).toFixed(2)} GB /
                  {(download.totalSize / (1024 ** 3)).toFixed(2)} GB
                </div>
              )}

              <div className="download-meta">
                <span>Source: {download.source}</span>
                <span>Type: {download.type}</span>
              </div>

              {download.status === 'downloading' && (
                <button
                  className="cancel-btn"
                  onClick={() => handleCancelDownload(download.id)}
                >
                  ❌ Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="universal-model-manager">
      <div className="manager-header">
        <h1>Universal Model Manager</h1>
        <p>Manage your AI models, monitor hardware, and install new models</p>
      </div>

      <div className="manager-tabs">
        <button
          className={`tab-btn ${activeTab === 'hardware' ? 'active' : ''}`}
          onClick={() => setActiveTab('hardware')}
        >
          💻 Hardware
        </button>
        <button
          className={`tab-btn ${activeTab === 'local' ? 'active' : ''}`}
          onClick={() => setActiveTab('local')}
        >
          📦 Local Models
        </button>
        <button
          className={`tab-btn ${activeTab === 'ollama' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('ollama');
            handleSearchOllama();
          }}
        >
          🦙 Ollama
        </button>
        <button
          className={`tab-btn ${activeTab === 'huggingface' ? 'active' : ''}`}
          onClick={() => setActiveTab('huggingface')}
        >
          🤗 HuggingFace
        </button>
        <button
          className={`tab-btn ${activeTab === 'civitai' ? 'active' : ''}`}
          onClick={() => setActiveTab('civitai')}
        >
          🎨 CivitAI
        </button>
        <button
          className={`tab-btn ${activeTab === 'downloads' ? 'active' : ''}`}
          onClick={() => setActiveTab('downloads')}
        >
          ⬇️ Downloads {activeDownloads.length > 0 && `(${activeDownloads.length})`}
        </button>
      </div>

      <div className="manager-content">
        {activeTab === 'hardware' && renderHardwareTab()}
        {activeTab === 'local' && renderLocalModelsTab()}
        {activeTab === 'ollama' && renderOllamaTab()}
        {activeTab === 'huggingface' && renderHuggingFaceTab()}
        {activeTab === 'civitai' && renderCivitAITab()}
        {activeTab === 'downloads' && renderDownloadsTab()}
      </div>

      {/* Ollama Installation Modal */}
      {showInstallModal && (
        <div className="install-modal-overlay" onClick={() => {
          if (installProgressInterval) {
            clearInterval(installProgressInterval);
          }
          setShowInstallModal(false);
        }}>
          <div className="install-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Installing {installModelName}</h3>
            <div className="install-progress-container">
              <div className="install-progress-bar">
                <div
                  className="install-progress-fill"
                  style={{ width: `${installProgress}%` }}
                />
              </div>
              <div className="install-progress-text">{installProgress.toFixed(1)}%</div>
            </div>
            <p className="install-status">{installStatus}</p>
            <div className="install-modal-actions">
              {installStatus !== 'Installation completed!' && installStatus !== 'Installation cancelled' && (
                <button className="cancel-install-btn" onClick={handleCancelInstall}>
                  Cancel
                </button>
              )}
              <button
                className="close-modal-btn"
                onClick={() => {
                  if (installProgressInterval) {
                    clearInterval(installProgressInterval);
                  }
                  setShowInstallModal(false);
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HuggingFace Installation Modal */}
      {showHfInstallModal && (
        <div className="install-modal-overlay" onClick={() => setShowHfInstallModal(false)}>
          <div className="install-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Downloading {hfInstallModelId}</h3>
            <div className="install-progress-container">
              <div className="install-progress-bar">
                <div
                  className="install-progress-fill"
                  style={{ width: `${hfInstallProgress}%` }}
                />
              </div>
              <div className="install-progress-text">{hfInstallProgress.toFixed(1)}%</div>
            </div>
            <p className="install-status">{hfInstallStatus}</p>
            <div className="install-modal-actions">
              <button
                className="close-modal-btn"
                onClick={() => setShowHfInstallModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UniversalModelManager;

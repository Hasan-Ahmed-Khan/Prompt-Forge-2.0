import React, { useState, useEffect } from 'react';
import api from '../services/api';
import ResultGallery from './ResultGallery';
import ProgressPanel from './ProgressPanel';
import useAvailableModels from '../hooks/useAvailableModels';
import useAPIKeyStatus from '../hooks/useAPIKeyStatus';
import APIKeyWarning from './APIKeyWarning';
import ModelProviderInfo from './ModelProviderInfo';

/**
 * Simple Interface Component
 * Enhanced chat interface with generation-specific features
 * Requirements: 1.1, 1.5, 8.1, 8.2
 */
function SimpleInterface() {
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState([]);
  const [showProgress, setShowProgress] = useState(false);
  const [activeTaskCount, setActiveTaskCount] = useState(0);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  
  // Model selection
  const { models: availableModels, loading: modelsLoading } = useAvailableModels('checkpoint');
  const [selectedModel, setSelectedModel] = useState('');
  
  // Check API key status
  const apiKeyStatus = useAPIKeyStatus();
  
  // Auto-select first available model
  useEffect(() => {
    if (availableModels.length > 0 && !selectedModel) {
      setSelectedModel(availableModels[0].id);
    }
  }, [availableModels, selectedModel]);
  
  // Generation options
  const [style, setStyle] = useState('auto');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [quality, setQuality] = useState('standard');
  const [batchSize, setBatchSize] = useState(1);
  const [seed, setSeed] = useState(-1);
  const [steps, setSteps] = useState(30);
  const [cfgScale, setCfgScale] = useState(7);

  const styles = [
    { value: 'auto', label: 'Auto Detect' },
    { value: 'anime', label: 'Anime' },
    { value: 'realistic', label: 'Realistic' },
    { value: 'artistic', label: 'Artistic' },
    { value: 'photographic', label: 'Photographic' },
    { value: 'digital-art', label: 'Digital Art' },
    { value: '3d-render', label: '3D Render' }
  ];

  const aspectRatios = [
    { value: '1:1', label: 'Square (1:1)', width: 1024, height: 1024 },
    { value: '16:9', label: 'Landscape (16:9)', width: 1344, height: 768 },
    { value: '9:16', label: 'Portrait (9:16)', width: 768, height: 1344 },
    { value: '4:3', label: 'Standard (4:3)', width: 1152, height: 896 },
    { value: '3:4', label: 'Portrait (3:4)', width: 896, height: 1152 }
  ];

  const qualities = [
    { value: 'draft', label: 'Draft (Fast)', steps: 20 },
    { value: 'standard', label: 'Standard', steps: 30 },
    { value: 'high', label: 'High Quality', steps: 50 }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!prompt.trim()) return;
    if (!selectedModel) {
      setGenerationError('Please select a model first');
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);
    
    try {
      const selectedAspectRatio = aspectRatios.find(ar => ar.value === aspectRatio);
      const selectedQuality = qualities.find(q => q.value === quality);
      
      // Get selected model info
      const modelInfo = availableModels.find(m => m.id === selectedModel);
      
      if (!modelInfo) {
        throw new Error('Selected model not found');
      }

      const options = {
        prompt: prompt.trim(),
        negativePrompt: negativePrompt.trim() || 'blurry, low quality, distorted',
        model: selectedModel,
        modelInfo,
        provider: modelInfo.provider,
        style,
        width: selectedAspectRatio.width,
        height: selectedAspectRatio.height,
        steps: showAdvancedOptions ? steps : selectedQuality.steps,
        cfgScale: showAdvancedOptions ? cfgScale : 7,
        seed: showAdvancedOptions && seed >= 0 ? seed : -1,
        batchSize: Math.min(Math.max(1, batchSize), 4)
      };

      console.log('Generating with options:', options);
      
      // Create placeholder results
      const newResults = Array.from({ length: options.batchSize }, (_, i) => ({
        id: `${Date.now()}-${i}`,
        prompt: options.prompt,
        options,
        status: 'generating',
        progress: 0
      }));
      
      setResults([...newResults, ...results]);
      setActiveTaskCount(prev => prev + options.batchSize);
      
      // Call actual API
      try {
        const response = await api.generateImage(options);
        
        if (response.success && response.images) {
          // Update results with actual images
          setResults(prev => prev.map(r => {
            const resultIndex = newResults.findIndex(nr => nr.id === r.id);
            if (resultIndex !== -1 && response.images[resultIndex]) {
              return {
                ...r,
                status: 'completed',
                progress: 100,
                imageUrl: response.images[resultIndex].url,
                imageData: response.images[resultIndex].data
              };
            }
            return r;
          }));
          
          // Set first image as preview
          if (response.images[0]) {
            setPreviewImage(response.images[0].url || response.images[0].data);
            setShowPreview(true);
          }
        } else {
          throw new Error(response.error || 'Image generation failed');
        }
      } catch (apiError) {
        console.error('API call failed:', apiError);
        
        // Mark all new results as failed
        setResults(prev => prev.map(r => 
          newResults.find(nr => nr.id === r.id)
            ? { 
                ...r, 
                status: 'failed', 
                error: apiError.message || 'Generation failed',
                progress: 0
              }
            : r
        ));
        
        setGenerationError(apiError.message || 'Failed to generate image. Please check your API configuration and try again.');
      }
      
      setIsGenerating(false);
      setActiveTaskCount(prev => Math.max(0, prev - options.batchSize));
      
    } catch (error) {
      console.error('Generation failed:', error);
      setIsGenerating(false);
      setGenerationError(error.message || 'An unexpected error occurred');
      setResults(prev => prev.map(r => 
        r.status === 'generating' 
          ? { ...r, status: 'failed', error: error.message }
          : r
      ));
      setActiveTaskCount(prev => Math.max(0, prev - 1));
    }
  };

  const handleQuickStyle = (styleValue) => {
    setStyle(styleValue);
  };

  const handleVariation = (result) => {
    // Create variation with same settings but different seed
    setPrompt(result.prompt);
    if (result.options) {
      setStyle(result.options.style);
      setAspectRatio(result.options.width === result.options.height ? '1:1' : 
                     result.options.width > result.options.height ? '16:9' : '9:16');
      setSteps(result.options.steps);
      setCfgScale(result.options.cfgScale);
      setSeed(-1); // Random seed for variation
    }
  };

  const handleUpscale = async (result) => {
    console.log('Upscaling result:', result.id);
    // TODO: Implement upscaling workflow
    alert('Upscaling feature coming soon!');
  };

  const handleDelete = (resultId) => {
    setResults(prev => prev.filter(r => r.id !== resultId));
  };

  const handleCompare = (selectedIds) => {
    console.log('Comparing results:', selectedIds);
  };

  // State for UI
  const [showNoModelsWarning, setShowNoModelsWarning] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [generationError, setGenerationError] = useState(null);

  const handleConfigureAPIKeys = () => {
    // Open settings to API Keys tab
    if (window.electron?.invoke) {
      window.electron.invoke('open-settings', 'api-keys');
    }
  };

  const apiModels = availableModels.filter(m => m.source === 'api');
  const localModels = availableModels.filter(m => m.source === 'local');

  // All possible image generation models
  const allImageModels = [
    // Stability AI
    { id: 'stable-diffusion-3-5-large', name: 'Stable Diffusion 3.5 Large', provider: 'Stability AI', requiresKey: 'stabilityai' },
    { id: 'stable-diffusion-3-5-large-turbo', name: 'SD 3.5 Large Turbo', provider: 'Stability AI', requiresKey: 'stabilityai' },
    { id: 'stable-diffusion-3-medium', name: 'Stable Diffusion 3 Medium', provider: 'Stability AI', requiresKey: 'stabilityai' },
    { id: 'sd3-turbo', name: 'SD3 Turbo', provider: 'Stability AI', requiresKey: 'stabilityai' },
    { id: 'stable-diffusion-xl-1024-v1-0', name: 'Stable Diffusion XL', provider: 'Stability AI', requiresKey: 'stabilityai' },
    // OpenAI
    { id: 'dalle-3', name: 'DALL-E 3', provider: 'OpenAI', requiresKey: 'openai' },
    { id: 'dalle-2', name: 'DALL-E 2', provider: 'OpenAI', requiresKey: 'openai' },
    { id: 'gpt-4o-image', name: 'GPT-4o Image', provider: 'OpenAI', requiresKey: 'openai' },
    // Google
    { id: 'imagen-4', name: 'Imagen 4', provider: 'Google', requiresKey: 'gemini' },
    // Midjourney
    { id: 'midjourney-v7', name: 'Midjourney v7', provider: 'Midjourney', requiresKey: 'midjourney' },
    // Replicate
    { id: 'replicate-sdxl', name: 'SDXL (Replicate)', provider: 'Replicate', requiresKey: 'replicate' },
  ];

  // Combine available models with all possible models
  const getModelStatus = (modelDef) => {
    // Check if it's a local model
    const localMatch = localModels.find(m => m.id === modelDef.id);
    if (localMatch) return { available: true, type: 'local', model: localMatch };
    
    // Check if API key is configured
    const hasApiKey = apiKeyStatus.configuredProviders?.includes(modelDef.requiresKey);
    if (hasApiKey) {
      const apiMatch = apiModels.find(m => m.id === modelDef.id);
      return { available: true, type: 'api', model: apiMatch || modelDef };
    }
    
    return { available: false, type: 'unavailable', requiresKey: modelDef.requiresKey };
  };

  // Show warning if no models available
  useEffect(() => {
    if (!modelsLoading && availableModels.length === 0 && !apiKeyStatus.loading) {
      setShowNoModelsWarning(true);
    } else {
      setShowNoModelsWarning(false);
    }
  }, [availableModels.length, modelsLoading, apiKeyStatus.loading]);

  // Close model selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showModelSelector && !e.target.closest('.model-selector-container')) {
        setShowModelSelector(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showModelSelector]);

  // Close preview with ESC key
  useEffect(() => {
    const handleEscKey = (e) => {
      if (e.key === 'Escape' && showPreview) {
        setShowPreview(false);
      }
    };
    
    document.addEventListener('keydown', handleEscKey);
    return () => document.removeEventListener('keydown', handleEscKey);
  }, [showPreview]);

  const handleOpenModelManager = () => {
    setShowNoModelsWarning(false);
    if (window.electron?.invoke) {
      window.dispatchEvent(new Event('open-model-manager'));
    }
  };

  return (
    <div className="simple-interface">
      {/* No Models Warning Modal */}
      {showNoModelsWarning && (
        <div className="modal-overlay" style={{ zIndex: 1000 }}>
          <div className="warning-modal" style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '500px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            border: '2px solid #fbbf24'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>⚠️</div>
              <h2 style={{ color: '#fff', fontSize: '28px', marginBottom: '16px' }}>Warning</h2>
              <p style={{ color: '#cbd5e1', fontSize: '18px', marginBottom: '32px' }}>
                You don't have any models installed yet.
              </p>
              <button
                onClick={handleOpenModelManager}
                style={{
                  width: '100%',
                  padding: '16px 32px',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '18px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginBottom: '16px',
                  transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
              >
                Download Models
              </button>
              <button
                onClick={() => setShowNoModelsWarning(false)}
                style={{
                  background: 'transparent',
                  color: '#94a3b8',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Close
              </button>
            </div>
            <div style={{
              marginTop: '32px',
              padding: '16px',
              background: 'rgba(59, 130, 246, 0.1)',
              borderRadius: '8px',
              borderLeft: '4px solid #3b82f6'
            }}>
              <h4 style={{ color: '#60a5fa', fontSize: '14px', marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
                <span style={{ marginRight: '8px' }}>⭐</span> Quick Tips
              </h4>
              <ul style={{ color: '#cbd5e1', fontSize: '13px', lineHeight: '1.6', paddingLeft: '20px', margin: 0 }}>
                <li>Use CFG scale 7-12 for balanced results</li>
                <li>More steps (30-50) = higher quality but slower</li>
                <li>Try negative prompts to avoid unwanted elements</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="prompt-section" style={{
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 120px)',
        paddingRight: '8px'
      }}>
        <form onSubmit={handleSubmit} className="prompt-form">
          {/* API Key Status */}
          {!apiKeyStatus.loading && !apiKeyStatus.hasAnyAPIKey && localModels.length === 0 && (
            <APIKeyWarning 
              missingProviders={apiKeyStatus.missingProviders}
              onConfigureClick={handleConfigureAPIKeys}
            />
          )}
          
          {!apiKeyStatus.loading && (apiKeyStatus.hasAnyAPIKey || localModels.length > 0) && (
            <ModelProviderInfo
              configuredProviders={apiKeyStatus.configuredProviders}
              totalModels={availableModels.length}
              apiModels={apiModels.length}
              localModels={localModels.length}
            />
          )}
          
          {/* Error Message */}
          {generationError && (
            <div style={{
              padding: '16px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '2px solid #ef4444',
              borderRadius: '8px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'start',
              gap: '12px'
            }}>
              <span style={{ fontSize: '24px' }}>⚠️</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: '#ef4444', fontWeight: '600', marginBottom: '4px' }}>
                  Generation Failed
                </div>
                <div style={{ color: '#fca5a5', fontSize: '14px' }}>
                  {generationError}
                </div>
              </div>
              <button
                onClick={() => setGenerationError(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ef4444',
                  cursor: 'pointer',
                  fontSize: '20px',
                  padding: '0',
                  lineHeight: '1'
                }}
              >
                ×
              </button>
            </div>
          )}

          {/* Main Prompt */}
          <div className="form-group">
            <label className="form-label">Prompt</label>
            <textarea
              className="prompt-input"
              placeholder="Describe what you want to create... (e.g., 'anime girl with sword in fantasy landscape')"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              disabled={isGenerating}
            />
          </div>

          {/* Model Selection */}
          <div className="form-group model-selector-container">
            <label className="form-label">
              Model
              {modelsLoading && <span className="loading-indicator"> (Loading...)</span>}
            </label>
            
            {/* Selected Model Display */}
            <div 
              onClick={() => setShowModelSelector(!showModelSelector)}
              style={{
                padding: '12px 16px',
                background: '#1e293b',
                border: '2px solid #334155',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
              onMouseOut={(e) => e.currentTarget.style.borderColor = '#334155'}
            >
              <div>
                {selectedModel ? (
                  <>
                    <div style={{ color: '#fff', fontWeight: '600' }}>
                      {availableModels.find(m => m.id === selectedModel)?.name || 'Select Model'}
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '2px' }}>
                      {availableModels.find(m => m.id === selectedModel)?.source === 'api' ? 
                        `${availableModels.find(m => m.id === selectedModel)?.provider} (API)` : 
                        'Local Model'}
                    </div>
                  </>
                ) : (
                  <div style={{ color: '#94a3b8' }}>Select a model...</div>
                )}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '20px' }}>
                {showModelSelector ? '▲' : '▼'}
              </div>
            </div>

            {/* Model Selector Dropdown */}
            {showModelSelector && (
              <div style={{
                position: 'absolute',
                zIndex: 100,
                marginTop: '8px',
                background: '#1e293b',
                border: '2px solid #334155',
                borderRadius: '12px',
                maxHeight: '400px',
                overflowY: 'auto',
                width: 'calc(100% - 32px)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
              }}>
                {/* Available Models Section */}
                {availableModels.length > 0 && (
                  <div style={{ padding: '12px' }}>
                    <div style={{ 
                      color: '#10b981', 
                      fontSize: '12px', 
                      fontWeight: '600', 
                      marginBottom: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      ✓ Available Models
                    </div>
                    {availableModels.map(model => (
                      <div
                        key={model.id}
                        onClick={() => {
                          setSelectedModel(model.id);
                          setShowModelSelector(false);
                        }}
                        style={{
                          padding: '12px',
                          background: selectedModel === model.id ? '#3b82f6' : '#0f172a',
                          borderRadius: '8px',
                          marginBottom: '4px',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={(e) => {
                          if (selectedModel !== model.id) {
                            e.currentTarget.style.background = '#1e293b';
                          }
                        }}
                        onMouseOut={(e) => {
                          if (selectedModel !== model.id) {
                            e.currentTarget.style.background = '#0f172a';
                          }
                        }}
                      >
                        <div style={{ color: '#fff', fontWeight: '600', marginBottom: '2px' }}>
                          {model.name}
                        </div>
                        <div style={{ color: '#94a3b8', fontSize: '12px' }}>
                          {model.source === 'api' ? `${model.provider} (API)` : 'Local Model'}
                          {model.description && ` • ${model.description}`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Unavailable Models Section */}
                <div style={{ padding: '12px', borderTop: availableModels.length > 0 ? '1px solid #334155' : 'none' }}>
                  <div style={{ 
                    color: '#94a3b8', 
                    fontSize: '12px', 
                    fontWeight: '600', 
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    🔒 Requires API Key
                  </div>
                  {allImageModels
                    .filter(modelDef => {
                      const status = getModelStatus(modelDef);
                      return !status.available;
                    })
                    .map(modelDef => (
                      <div
                        key={modelDef.id}
                        onClick={() => {
                          setShowModelSelector(false);
                          handleConfigureAPIKeys();
                        }}
                        style={{
                          padding: '12px',
                          background: '#0f172a',
                          borderRadius: '8px',
                          marginBottom: '4px',
                          cursor: 'pointer',
                          opacity: 0.6,
                          transition: 'all 0.2s',
                          border: '1px dashed #334155'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.opacity = '0.8';
                          e.currentTarget.style.borderColor = '#3b82f6';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.opacity = '0.6';
                          e.currentTarget.style.borderColor = '#334155';
                        }}
                      >
                        <div style={{ color: '#94a3b8', fontWeight: '600', marginBottom: '2px' }}>
                          {modelDef.name}
                        </div>
                        <div style={{ color: '#64748b', fontSize: '12px' }}>
                          {modelDef.provider} • Click to configure API key
                        </div>
                      </div>
                    ))}
                </div>

                {/* Local Models Hint */}
                <div 
                  onClick={() => {
                    setShowModelSelector(false);
                    handleOpenModelManager();
                  }}
                  style={{
                    padding: '12px',
                    background: 'rgba(59, 130, 246, 0.1)',
                    borderTop: '1px solid #334155',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'}
                >
                  <span style={{ fontSize: '20px' }}>📦</span>
                  <div>
                    <div style={{ color: '#60a5fa', fontWeight: '600', fontSize: '13px' }}>
                      Download Local Models
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '11px' }}>
                      Install Stable Diffusion, SDXL, and more
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Style Selection */}
          <div className="form-group">
            <label className="form-label">Style</label>
            <div className="style-buttons">
              {styles.map(s => (
                <button
                  key={s.value}
                  type="button"
                  className={`style-button ${style === s.value ? 'active' : ''}`}
                  onClick={() => handleQuickStyle(s.value)}
                  disabled={isGenerating}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Options Row */}
          <div className="quick-options">
            <div className="form-group">
              <label className="form-label">Aspect Ratio</label>
              <select
                className="form-select"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                disabled={isGenerating}
              >
                {aspectRatios.map(ar => (
                  <option key={ar.value} value={ar.value}>{ar.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Quality</label>
              <select
                className="form-select"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                disabled={isGenerating}
              >
                {qualities.map(q => (
                  <option key={q.value} value={q.value}>{q.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Batch Size</label>
              <input
                type="number"
                className="form-input"
                min="1"
                max="4"
                value={batchSize}
                onChange={(e) => setBatchSize(parseInt(e.target.value) || 1)}
                disabled={isGenerating}
              />
            </div>
          </div>

          {/* Advanced Options Toggle */}
          <button
            type="button"
            className="advanced-toggle"
            onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
            disabled={isGenerating}
            style={{
              width: '100%',
              padding: '12px',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span>{showAdvancedOptions ? '▼' : '▶'}</span>
            <span>Advanced Options</span>
          </button>

          {/* Advanced Options Modal */}
          {showAdvancedOptions && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              zIndex: 1500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
            onClick={() => setShowAdvancedOptions(false)}
            >
              <div 
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  borderRadius: '16px',
                  padding: '24px',
                  maxWidth: '600px',
                  width: '100%',
                  maxHeight: '80vh',
                  overflowY: 'auto',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
                  border: '2px solid #334155',
                  position: 'relative'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '24px',
                  paddingBottom: '16px',
                  borderBottom: '2px solid #334155'
                }}>
                  <h3 style={{
                    color: '#fff',
                    fontSize: '20px',
                    fontWeight: '700',
                    margin: 0
                  }}>
                    ⚙️ Advanced Options
                  </h3>
                  <button
                    onClick={() => setShowAdvancedOptions(false)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '2px solid #ef4444',
                      borderRadius: '8px',
                      width: '36px',
                      height: '36px',
                      color: '#ef4444',
                      fontSize: '20px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                      e.currentTarget.style.transform = 'scale(1.1)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    ×
                  </button>
                </div>

                {/* Content */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ color: '#cbd5e1', marginBottom: '8px', display: 'block' }}>
                      Negative Prompt
                    </label>
                    <textarea
                      className="prompt-input"
                      placeholder="What to avoid... (e.g., 'blurry, low quality, distorted')"
                      value={negativePrompt}
                      onChange={(e) => setNegativePrompt(e.target.value)}
                      rows={3}
                      disabled={isGenerating}
                      style={{
                        width: '100%',
                        padding: '12px',
                        background: '#0f172a',
                        border: '2px solid #334155',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '14px',
                        resize: 'vertical'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label className="form-label" style={{ color: '#cbd5e1', marginBottom: '8px', display: 'block' }}>
                        Steps: <span style={{ color: '#60a5fa', fontWeight: '700' }}>{steps}</span>
                      </label>
                      <input
                        type="range"
                        className="form-range"
                        min="10"
                        max="100"
                        value={steps}
                        onChange={(e) => setSteps(parseInt(e.target.value))}
                        disabled={isGenerating}
                        style={{ width: '100%' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', marginTop: '4px' }}>
                        <span>10</span>
                        <span>100</span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label" style={{ color: '#cbd5e1', marginBottom: '8px', display: 'block' }}>
                        CFG Scale: <span style={{ color: '#60a5fa', fontWeight: '700' }}>{cfgScale}</span>
                      </label>
                      <input
                        type="range"
                        className="form-range"
                        min="1"
                        max="20"
                        step="0.5"
                        value={cfgScale}
                        onChange={(e) => setCfgScale(parseFloat(e.target.value))}
                        disabled={isGenerating}
                        style={{ width: '100%' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '12px', marginTop: '4px' }}>
                        <span>1</span>
                        <span>20</span>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ color: '#cbd5e1', marginBottom: '8px', display: 'block' }}>
                      Seed (-1 for random)
                    </label>
                    <input
                      type="number"
                      className="form-input"
                      value={seed}
                      onChange={(e) => setSeed(parseInt(e.target.value) || -1)}
                      disabled={isGenerating}
                      style={{
                        width: '100%',
                        padding: '12px',
                        background: '#0f172a',
                        border: '2px solid #334155',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '14px'
                      }}
                    />
                    <div style={{ color: '#64748b', fontSize: '12px', marginTop: '4px' }}>
                      Use -1 for random seed, or enter a specific number for reproducible results
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div style={{
                  marginTop: '24px',
                  paddingTop: '16px',
                  borderTop: '2px solid #334155',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px'
                }}>
                  <button
                    onClick={() => setShowAdvancedOptions(false)}
                    style={{
                      padding: '10px 24px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    Apply Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Generate Button */}
          <button
            type="submit"
            className="generate-button"
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? 'Generating...' : `Generate ${batchSize > 1 ? `(${batchSize})` : ''}`}
          </button>
        </form>
      </div>

      <div className="results-section" style={{
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 120px)',
        paddingRight: '8px'
      }}>
        {/* Image Preview Pane */}
        {showPreview && previewImage && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.9)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px'
          }}
          onClick={() => setShowPreview(false)}
          >
            <button
              onClick={() => setShowPreview(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '50%',
                width: '48px',
                height: '48px',
                color: '#fff',
                fontSize: '24px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              ×
            </button>
            <img
              src={previewImage}
              alt="Preview"
              style={{
                maxWidth: '90%',
                maxHeight: '90%',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
              }}
              onClick={(e) => e.stopPropagation()}
            />
            <div style={{
              position: 'absolute',
              bottom: '40px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(0, 0, 0, 0.8)',
              padding: '12px 24px',
              borderRadius: '24px',
              color: '#fff',
              fontSize: '14px',
              backdropFilter: 'blur(10px)'
            }}>
              Click anywhere to close • ESC to exit
            </div>
          </div>
        )}
        
        <ResultGallery
          results={results}
          onVariation={handleVariation}
          onUpscale={handleUpscale}
          onDelete={handleDelete}
          onCompare={handleCompare}
          onPreview={(imageUrl) => {
            setPreviewImage(imageUrl);
            setShowPreview(true);
          }}
        />
      </div>

      {/* Progress Toggle Button */}
      <button
        className={`progress-toggle-btn ${showProgress ? 'active' : ''}`}
        onClick={() => setShowProgress(!showProgress)}
        title={showProgress ? 'Hide Progress' : 'Show Progress'}
      >
        {activeTaskCount > 0 && (
          <span className="progress-badge">{activeTaskCount}</span>
        )}
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </button>

      {/* Progress Panel */}
      <ProgressPanel
        visible={showProgress}
        onClose={() => setShowProgress(false)}
      />
    </div>
  );
}

export default SimpleInterface;

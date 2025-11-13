import React, { useState, useEffect } from 'react';
import useSectionStore from '../../stores/sectionStore';
import SectionToolbar from '../SectionToolbar';
import MediaPlayer from '../MediaPlayer';
import useAPIKeyStatus from '../../hooks/useAPIKeyStatus';
import APIKeyWarning from '../APIKeyWarning';
import ModelProviderInfo from '../ModelProviderInfo';

/**
 * VideoGenerationSection Component
 * Text-to-video and image-to-video generation interface
 * Requirements: 25.1, 25.2, 25.3, 25.4, 25.5
 */
function VideoGenerationSection() {
  const { getSectionState, updateSectionState } = useSectionStore();
  const sectionState = getSectionState('video');
  
  const [mode, setMode] = useState('text-to-video'); // 'text-to-video' | 'image-to-video'
  const [prompt, setPrompt] = useState(sectionState.prompt || '');
  const [inputImage, setInputImage] = useState(sectionState.inputImage || null);
  const [selectedModel, setSelectedModel] = useState(sectionState.selectedModel || null);
  const [parameters, setParameters] = useState(sectionState.parameters || {
    frameRate: 24,
    duration: 3,
    aspectRatio: '16:9',
    motion: 'medium'
  });
  const [results, setResults] = useState(sectionState.results || []);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showParameters, setShowParameters] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  
  // Check API key status
  const apiKeyStatus = useAPIKeyStatus();

  useEffect(() => {
    updateSectionState('video', {
      prompt,
      inputImage,
      selectedModel,
      parameters,
      results
    });
  }, [prompt, inputImage, selectedModel, parameters, results]);

  const toolbarActions = [
    {
      icon: '🔄',
      label: 'Clear',
      onClick: () => {
        setPrompt('');
        setInputImage(null);
        setResults([]);
      },
      tooltip: 'Clear all'
    },
    {
      icon: '⚙️',
      label: 'Parameters',
      onClick: () => setShowParameters(!showParameters),
      variant: showParameters ? 'active' : '',
      tooltip: 'Toggle parameters'
    }
  ];

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setInputImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    
    if (mode === 'text-to-video' && !prompt.trim()) return;
    if (mode === 'image-to-video' && !inputImage) return;
    if (!selectedModel) return;

    setIsGenerating(true);

    try {
      // TODO: Implement actual video generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newResult = {
        id: Date.now(),
        mode,
        prompt: mode === 'text-to-video' ? prompt : 'Image-to-video',
        inputImage: mode === 'image-to-video' ? inputImage : null,
        videoUrl: null, // Placeholder
        parameters: { ...parameters },
        timestamp: new Date().toISOString(),
        status: 'completed'
      };

      setResults(prev => [newResult, ...prev]);
    } catch (error) {
      console.error('Video generation failed:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfigureAPIKeys = () => {
    // Open settings to API Keys tab
    if (window.electron?.invoke) {
      window.electron.invoke('open-settings', 'api-keys');
    }
  };

  // Count video API providers (simplified - would need proper model list)
  const hasVideoAPIs = apiKeyStatus.stabilityai; // Add more as they become available

  return (
    <div className="video-generation-section">
      <SectionToolbar section="video" actions={toolbarActions} />
      
      <div className="video-section-content">
        {/* API Key Status */}
        {!apiKeyStatus.loading && !hasVideoAPIs && (
          <APIKeyWarning 
            missingProviders={['Stability AI (for SVD)', 'Runway (coming soon)', 'Pika Labs (coming soon)']}
            onConfigureClick={handleConfigureAPIKeys}
          />
        )}
        
        {!apiKeyStatus.loading && hasVideoAPIs && (
          <ModelProviderInfo
            configuredProviders={apiKeyStatus.configuredProviders.filter(p => p.includes('Stability'))}
            totalModels={2}
            apiModels={hasVideoAPIs ? 1 : 0}
            localModels={2}
          />
        )}
        
        {/* Mode Selector */}
        <div className="mode-tabs">
          <button
            className={`mode-tab ${mode === 'text-to-video' ? 'active' : ''}`}
            onClick={() => setMode('text-to-video')}
          >
            📝 Text-to-Video
          </button>
          <button
            className={`mode-tab ${mode === 'image-to-video' ? 'active' : ''}`}
            onClick={() => setMode('image-to-video')}
          >
            🖼️ Image-to-Video
          </button>
        </div>

        {/* Model Selector */}
        <div className="model-selector-panel">
          <label className="model-selector-label">Model</label>
          <select
            className="model-selector"
            value={selectedModel || ''}
            onChange={(e) => setSelectedModel(e.target.value)}
          >
            <option value="">Select a model...</option>
            <optgroup label="Local Models">
              <option value="local:animatediff">AnimateDiff</option>
              <option value="local:svd">Stable Video Diffusion</option>
            </optgroup>
            <optgroup label="API Models">
              <option value="api:runway">Runway Gen-2</option>
              <option value="api:pika">Pika Labs</option>
              <option value="api:stability">Stability AI Video</option>
            </optgroup>
          </select>
        </div>

        {/* Parameters Panel */}
        {showParameters && (
          <div className="parameters-panel">
            <h3>Video Parameters</h3>
            <div className="parameter-grid">
              <div className="parameter-item">
                <label>Frame Rate</label>
                <select
                  value={parameters.frameRate}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    frameRate: parseInt(e.target.value)
                  }))}
                >
                  <option value="12">12 fps</option>
                  <option value="24">24 fps</option>
                  <option value="30">30 fps</option>
                  <option value="60">60 fps</option>
                </select>
              </div>
              <div className="parameter-item">
                <label>Duration (seconds)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={parameters.duration}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    duration: parseInt(e.target.value) || 3
                  }))}
                />
              </div>
              <div className="parameter-item">
                <label>Aspect Ratio</label>
                <select
                  value={parameters.aspectRatio}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    aspectRatio: e.target.value
                  }))}
                >
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="9:16">9:16 (Portrait)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="4:3">4:3 (Standard)</option>
                </select>
              </div>
              <div className="parameter-item">
                <label>Motion Intensity</label>
                <select
                  value={parameters.motion}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    motion: e.target.value
                  }))}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleGenerate} className="video-input-form">
          {mode === 'text-to-video' ? (
            <div className="form-group">
              <label>Prompt</label>
              <textarea
                className="prompt-input"
                placeholder="Describe the video you want to create..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                disabled={isGenerating}
              />
            </div>
          ) : (
            <div className="form-group">
              <label>Input Image</label>
              <div className="image-upload-area">
                {inputImage ? (
                  <div className="uploaded-image-preview">
                    <img src={inputImage} alt="Input" />
                    <button
                      type="button"
                      className="remove-image-btn"
                      onClick={() => setInputImage(null)}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <label className="upload-label">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                    <div className="upload-placeholder">
                      <span className="upload-icon">📁</span>
                      <span>Click to upload image</span>
                    </div>
                  </label>
                )}
              </div>
              {mode === 'image-to-video' && inputImage && (
                <textarea
                  className="prompt-input"
                  placeholder="Optional: Describe the motion or animation..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={2}
                  disabled={isGenerating}
                />
              )}
            </div>
          )}

          <button
            type="submit"
            className="generate-button"
            disabled={isGenerating || !selectedModel || 
                     (mode === 'text-to-video' && !prompt.trim()) ||
                     (mode === 'image-to-video' && !inputImage)}
          >
            {isGenerating ? '⏳ Generating...' : '🎬 Generate Video'}
          </button>
        </form>

        {/* Results Gallery */}
        <div className="video-results">
          <h3>Generated Videos</h3>
          {results.length === 0 ? (
            <div className="empty-state">
              <p>No videos generated yet.</p>
            </div>
          ) : (
            <div className="video-grid">
              {results.map(result => (
                <div key={result.id} className="video-result-card">
                  <div 
                    className="video-placeholder"
                    onClick={() => result.videoUrl && setSelectedVideo(result)}
                    style={{ cursor: result.videoUrl ? 'pointer' : 'default' }}
                  >
                    {result.videoUrl ? (
                      <>
                        <video src={result.videoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <div className="play-overlay">▶️</div>
                      </>
                    ) : (
                      <>
                        <span>🎬</span>
                        <p>Video Placeholder</p>
                      </>
                    )}
                  </div>
                  <div className="video-info">
                    <p className="video-prompt">{result.prompt}</p>
                    <p className="video-meta">
                      {result.parameters.duration}s • {result.parameters.frameRate}fps • {result.parameters.aspectRatio}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Video Player Modal */}
        {selectedVideo && (
          <div className="media-modal">
            <div className="media-modal-backdrop" onClick={() => setSelectedVideo(null)} />
            <div className="media-modal-content">
              <MediaPlayer
                type="video"
                src={selectedVideo.videoUrl}
                alt={selectedVideo.prompt}
                onClose={() => setSelectedVideo(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default VideoGenerationSection;

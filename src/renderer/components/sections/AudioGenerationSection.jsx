import React, { useState, useEffect } from 'react';
import useSectionStore from '../../stores/sectionStore';
import SectionToolbar from '../SectionToolbar';
import MediaPlayer from '../MediaPlayer';
import useAPIKeyStatus from '../../hooks/useAPIKeyStatus';
import APIKeyWarning from '../APIKeyWarning';
import ModelProviderInfo from '../ModelProviderInfo';

/**
 * AudioGenerationSection Component
 * Text-to-speech, music generation, and audio effects interface
 * Requirements: 26.1, 26.2, 26.3, 26.4, 26.5
 */
function AudioGenerationSection() {
  const { getSectionState, updateSectionState } = useSectionStore();
  const sectionState = getSectionState('audio');
  
  const [audioType, setAudioType] = useState(sectionState.audioType || 'tts');
  const [prompt, setPrompt] = useState(sectionState.prompt || '');
  const [selectedModel, setSelectedModel] = useState(sectionState.selectedModel || null);
  const [parameters, setParameters] = useState(sectionState.parameters || {
    voice: 'default',
    emotion: 'neutral',
    language: 'en',
    duration: 10
  });
  const [results, setResults] = useState(sectionState.results || []);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showParameters, setShowParameters] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState(null);
  
  // Check API key status
  const apiKeyStatus = useAPIKeyStatus();

  useEffect(() => {
    updateSectionState('audio', {
      audioType,
      prompt,
      selectedModel,
      parameters,
      results
    });
  }, [audioType, prompt, selectedModel, parameters, results]);

  const toolbarActions = [
    {
      icon: '🔄',
      label: 'Clear',
      onClick: () => {
        setPrompt('');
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

  const handleGenerate = async (e) => {
    e.preventDefault();
    
    if (!prompt.trim() || !selectedModel) return;

    setIsGenerating(true);

    try {
      // TODO: Implement actual audio generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newResult = {
        id: Date.now(),
        type: audioType,
        prompt,
        audioUrl: null, // Placeholder
        parameters: { ...parameters },
        timestamp: new Date().toISOString(),
        status: 'completed'
      };

      setResults(prev => [newResult, ...prev]);
    } catch (error) {
      console.error('Audio generation failed:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const getModelOptions = () => {
    switch (audioType) {
      case 'tts':
        return {
          local: [
            { value: 'local:bark', label: 'Bark' },
            { value: 'local:coqui', label: 'Coqui TTS' }
          ],
          api: [
            { value: 'api:elevenlabs', label: 'ElevenLabs' },
            { value: 'api:google-tts', label: 'Google TTS' },
            { value: 'api:openai-tts', label: 'OpenAI TTS' }
          ]
        };
      case 'music':
        return {
          local: [
            { value: 'local:musicgen', label: 'MusicGen' },
            { value: 'local:audioldm', label: 'AudioLDM' }
          ],
          api: [
            { value: 'api:suno', label: 'Suno AI' },
            { value: 'api:mubert', label: 'Mubert' }
          ]
        };
      case 'effects':
        return {
          local: [
            { value: 'local:audioldm', label: 'AudioLDM' }
          ],
          api: [
            { value: 'api:elevenlabs-sfx', label: 'ElevenLabs SFX' }
          ]
        };
      default:
        return { local: [], api: [] };
    }
  };

  const modelOptions = getModelOptions();

  const handleConfigureAPIKeys = () => {
    // Open settings to API Keys tab
    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.send('open-settings', 'api-keys');
    }
  };

  // Check for audio API providers
  const hasAudioAPIs = apiKeyStatus.openai || apiKeyStatus.gemini;

  return (
    <div className="audio-generation-section">
      <SectionToolbar section="audio" actions={toolbarActions} />
      
      <div className="audio-section-content">
        {/* API Key Status */}
        {!apiKeyStatus.loading && !hasAudioAPIs && modelOptions.local.length === 0 && (
          <APIKeyWarning 
            missingProviders={['OpenAI (for TTS)', 'Google (for TTS)', 'ElevenLabs (coming soon)']}
            onConfigureClick={handleConfigureAPIKeys}
          />
        )}
        
        {!apiKeyStatus.loading && (hasAudioAPIs || modelOptions.local.length > 0) && (
          <ModelProviderInfo
            configuredProviders={apiKeyStatus.configuredProviders.filter(p => p.includes('OpenAI') || p.includes('Google'))}
            totalModels={modelOptions.local.length + modelOptions.api.length}
            apiModels={modelOptions.api.length}
            localModels={modelOptions.local.length}
          />
        )}
        
        {/* Audio Type Tabs */}
        <div className="mode-tabs">
          <button
            className={`mode-tab ${audioType === 'tts' ? 'active' : ''}`}
            onClick={() => setAudioType('tts')}
          >
            🗣️ Text-to-Speech
          </button>
          <button
            className={`mode-tab ${audioType === 'music' ? 'active' : ''}`}
            onClick={() => setAudioType('music')}
          >
            🎵 Music Generation
          </button>
          <button
            className={`mode-tab ${audioType === 'effects' ? 'active' : ''}`}
            onClick={() => setAudioType('effects')}
          >
            🔊 Sound Effects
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
            {modelOptions.local.length > 0 && (
              <optgroup label="Local Models">
                {modelOptions.local.map(model => (
                  <option key={model.value} value={model.value}>
                    {model.label}
                  </option>
                ))}
              </optgroup>
            )}
            {modelOptions.api.length > 0 && (
              <optgroup label="API Models">
                {modelOptions.api.map(model => (
                  <option key={model.value} value={model.value}>
                    {model.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Parameters Panel */}
        {showParameters && (
          <div className="parameters-panel">
            <h3>Audio Parameters</h3>
            <div className="parameter-grid">
              {audioType === 'tts' && (
                <>
                  <div className="parameter-item">
                    <label>Voice</label>
                    <select
                      value={parameters.voice}
                      onChange={(e) => setParameters(prev => ({
                        ...prev,
                        voice: e.target.value
                      }))}
                    >
                      <option value="default">Default</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="child">Child</option>
                    </select>
                  </div>
                  <div className="parameter-item">
                    <label>Emotion</label>
                    <select
                      value={parameters.emotion}
                      onChange={(e) => setParameters(prev => ({
                        ...prev,
                        emotion: e.target.value
                      }))}
                    >
                      <option value="neutral">Neutral</option>
                      <option value="happy">Happy</option>
                      <option value="sad">Sad</option>
                      <option value="angry">Angry</option>
                      <option value="excited">Excited</option>
                    </select>
                  </div>
                  <div className="parameter-item">
                    <label>Language</label>
                    <select
                      value={parameters.language}
                      onChange={(e) => setParameters(prev => ({
                        ...prev,
                        language: e.target.value
                      }))}
                    >
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="de">German</option>
                      <option value="ja">Japanese</option>
                      <option value="zh">Chinese</option>
                    </select>
                  </div>
                </>
              )}
              {(audioType === 'music' || audioType === 'effects') && (
                <div className="parameter-item">
                  <label>Duration (seconds)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={parameters.duration}
                    onChange={(e) => setParameters(prev => ({
                      ...prev,
                      duration: parseInt(e.target.value) || 10
                    }))}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleGenerate} className="audio-input-form">
          <div className="form-group">
            <label>
              {audioType === 'tts' ? 'Text to Speak' :
               audioType === 'music' ? 'Music Description' :
               'Sound Effect Description'}
            </label>
            <textarea
              className="prompt-input"
              placeholder={
                audioType === 'tts' ? 'Enter the text you want to convert to speech...' :
                audioType === 'music' ? 'Describe the music (e.g., "upbeat electronic dance music with heavy bass")...' :
                'Describe the sound effect (e.g., "thunder and rain")...'
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              disabled={isGenerating}
            />
          </div>

          <button
            type="submit"
            className="generate-button"
            disabled={isGenerating || !prompt.trim() || !selectedModel}
          >
            {isGenerating ? '⏳ Generating...' : '🎵 Generate Audio'}
          </button>
        </form>

        {/* Results Gallery */}
        <div className="audio-results">
          <h3>Generated Audio</h3>
          {results.length === 0 ? (
            <div className="empty-state">
              <p>No audio generated yet.</p>
            </div>
          ) : (
            <div className="audio-list">
              {results.map(result => (
                <div key={result.id} className="audio-result-card">
                  <div className="audio-player-placeholder">
                    <span className="audio-icon">🎵</span>
                    <div className="waveform-placeholder">
                      <div className="waveform-bar" style={{ height: '40%' }}></div>
                      <div className="waveform-bar" style={{ height: '70%' }}></div>
                      <div className="waveform-bar" style={{ height: '50%' }}></div>
                      <div className="waveform-bar" style={{ height: '90%' }}></div>
                      <div className="waveform-bar" style={{ height: '60%' }}></div>
                      <div className="waveform-bar" style={{ height: '80%' }}></div>
                      <div className="waveform-bar" style={{ height: '45%' }}></div>
                    </div>
                  </div>
                  <div className="audio-info">
                    <p className="audio-prompt">{result.prompt}</p>
                    <p className="audio-meta">
                      {result.type === 'tts' ? 'Text-to-Speech' :
                       result.type === 'music' ? 'Music' : 'Sound Effect'}
                      {result.parameters.duration && ` • ${result.parameters.duration}s`}
                    </p>
                  </div>
                  <div className="audio-actions">
                    <button 
                      className="audio-action-btn" 
                      title="Play"
                      onClick={() => result.audioUrl && setSelectedAudio(result)}
                      disabled={!result.audioUrl}
                    >
                      ▶️
                    </button>
                    <button className="audio-action-btn" title="Download">💾</button>
                    <button className="audio-action-btn" title="Delete">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audio Player Modal */}
        {selectedAudio && (
          <div className="media-modal">
            <div className="media-modal-backdrop" onClick={() => setSelectedAudio(null)} />
            <div className="media-modal-content">
              <MediaPlayer
                type="audio"
                src={selectedAudio.audioUrl}
                alt={selectedAudio.prompt}
                onClose={() => setSelectedAudio(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AudioGenerationSection;

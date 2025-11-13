import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/OllamaModelList.css';

/**
 * Ollama Model List Component
 * Displays installed Ollama models
 */
function OllamaModelList({ onModelSelect }) {
  const [installedModels, setInstalledModels] = useState([]);
  const [cloudModels, setCloudModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ollamaInstalled, setOllamaInstalled] = useState(false);
  const [activeTab, setActiveTab] = useState('installed'); // 'installed' or 'cloud'
  const [installing, setInstalling] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    checkOllamaAndLoadModels();
  }, []);

  const checkOllamaAndLoadModels = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if Ollama is installed
      console.log('[OllamaModelList] Checking Ollama installation...');
      const ollamaStatus = await api.isOllamaInstalled();
      console.log('[OllamaModelList] Ollama status:', ollamaStatus);
      
      if (!ollamaStatus || !ollamaStatus.installed) {
        console.log('[OllamaModelList] Ollama not installed');
        setOllamaInstalled(false);
        setError('Ollama is not installed. Please install Ollama from https://ollama.ai');
        setLoading(false);
        return;
      }

      console.log('[OllamaModelList] Ollama is installed, loading models...');
      setOllamaInstalled(true);

      // Load installed models
      const installed = await api.getOllamaModels();
      console.log('[OllamaModelList] Loaded installed models:', installed);
      setInstalledModels(installed || []);

      // Load cloud models
      const cloud = await api.getOllamaCloudModels();
      console.log('[OllamaModelList] Loaded cloud models:', cloud);
      
      // Mark cloud models as installed if they exist locally
      const installedNames = new Set(installed.map(m => m.name));
      const cloudWithStatus = cloud.map(m => ({
        ...m,
        installed: installedNames.has(m.name)
      }));
      setCloudModels(cloudWithStatus || []);
      
    } catch (err) {
      console.error('[OllamaModelList] Failed to load Ollama models:', err);
      setError('Failed to load Ollama models');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    checkOllamaAndLoadModels();
  };

  const handleModelClick = (model) => {
    if (onModelSelect && model.installed) {
      onModelSelect(model);
    }
  };

  const handleInstallModel = async (modelName) => {
    try {
      setInstalling(prev => ({ ...prev, [modelName]: true }));
      console.log('[OllamaModelList] Installing model:', modelName);
      
      const result = await window.electron.invoke('install-ollama-model', modelName);
      
      if (result.success) {
        console.log('[OllamaModelList] Model installed successfully');
        // Refresh models list
        await checkOllamaAndLoadModels();
      }
    } catch (err) {
      console.error('[OllamaModelList] Failed to install model:', err);
      alert(`Failed to install ${modelName}: ${err.message}`);
    } finally {
      setInstalling(prev => ({ ...prev, [modelName]: false }));
    }
  };

  const handleUninstallModel = async (modelName) => {
    if (!confirm(`Are you sure you want to uninstall ${modelName}?`)) {
      return;
    }

    try {
      console.log('[OllamaModelList] Uninstalling model:', modelName);
      const result = await window.electron.invoke('uninstall-ollama-model', modelName);
      
      if (result.success) {
        console.log('[OllamaModelList] Model uninstalled successfully');
        await checkOllamaAndLoadModels();
      }
    } catch (err) {
      console.error('[OllamaModelList] Failed to uninstall model:', err);
      alert(`Failed to uninstall ${modelName}: ${err.message}`);
    }
  };

  const filteredModels = (activeTab === 'installed' ? installedModels : cloudModels).filter(model =>
    model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    model.metadata?.family?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="ollama-model-list">
        <div className="ollama-header">
          <h3>🦙 Ollama Models</h3>
        </div>
        <div className="ollama-loading">
          <div className="spinner"></div>
          <p>Loading Ollama models...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ollama-model-list">
        <div className="ollama-header">
          <h3>🦙 Ollama Models</h3>
          <button className="refresh-btn" onClick={handleRefresh}>
            🔄 Refresh
          </button>
        </div>
        <div className="ollama-error">
          <div className="error-icon">⚠️</div>
          <p>{error}</p>
          {!ollamaInstalled && (
            <a 
              href="https://ollama.ai" 
              target="_blank" 
              rel="noopener noreferrer"
              className="install-link"
            >
              Install Ollama
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="ollama-model-list">
      <div className="ollama-header">
        <h3>🦙 Ollama Models</h3>
        <button className="refresh-btn" onClick={handleRefresh}>
          🔄 Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="ollama-tabs">
        <button
          className={`tab-btn ${activeTab === 'installed' ? 'active' : ''}`}
          onClick={() => setActiveTab('installed')}
        >
          📦 Installed ({installedModels.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'cloud' ? 'active' : ''}`}
          onClick={() => setActiveTab('cloud')}
        >
          ☁️ Cloud Library ({cloudModels.length})
        </button>
      </div>

      {/* Search */}
      <div className="ollama-search">
        <input
          type="text"
          placeholder="Search models..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Models List */}
      {filteredModels.length === 0 ? (
        <div className="ollama-empty">
          <div className="empty-icon">📦</div>
          <p>
            {activeTab === 'installed' 
              ? 'No models installed' 
              : searchQuery 
                ? 'No models found' 
                : 'No cloud models available'}
          </p>
          {activeTab === 'installed' && (
            <p className="empty-hint">
              Switch to Cloud Library tab to install models
            </p>
          )}
        </div>
      ) : (
        <div className="ollama-models">
          {filteredModels.map((model) => (
            <div 
              key={model.id} 
              className={`ollama-model-card ${model.installed ? 'installed' : 'cloud'}`}
              onClick={() => handleModelClick(model)}
            >
              <div className="model-icon">
                {model.installed ? '🦙' : '☁️'}
              </div>
              <div className="model-info">
                <div className="model-name">{model.name}</div>
                {model.description && (
                  <div className="model-description">{model.description}</div>
                )}
                <div className="model-details">
                  <span className="model-family">
                    {model.metadata?.family || model.family}
                  </span>
                  <span className="model-params">
                    {model.metadata?.parameters || model.parameters}
                  </span>
                  {model.size && model.size !== 'Unknown' && (
                    <span className="model-size">{model.size}</span>
                  )}
                  {model.pulls && (
                    <span className="model-pulls">↓ {model.pulls.toLocaleString()}</span>
                  )}
                </div>
                {model.modified && (
                  <div className="model-meta">
                    <span className="model-modified">Modified: {model.modified}</span>
                  </div>
                )}
              </div>
              <div className="model-actions">
                {model.installed ? (
                  <>
                    <button
                      className="action-btn select-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleModelClick(model);
                      }}
                      title="Select model"
                    >
                      ✓ Select
                    </button>
                    <button
                      className="action-btn uninstall-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUninstallModel(model.name);
                      }}
                      title="Uninstall model"
                    >
                      🗑️
                    </button>
                  </>
                ) : (
                  <button
                    className="action-btn install-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInstallModel(model.name || model.id);
                    }}
                    disabled={installing[model.name || model.id]}
                    title="Install model"
                  >
                    {installing[model.name || model.id] ? '⏳ Installing...' : '⬇️ Install'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OllamaModelList;

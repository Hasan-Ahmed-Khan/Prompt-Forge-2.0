import React, { useState, useEffect } from 'react';

/**
 * Model Downloader Component
 * Interface for browsing and downloading models from various sources
 */
function ModelDownloader({ onClose, onDownloadComplete }) {
  const [activeTab, setActiveTab] = useState('huggingface');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [activeDownloads, setActiveDownloads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadActiveDownloads();
    
    // Listen for download progress updates
    window.electron.on('model:downloadProgress', handleDownloadProgress);

    return () => {
      window.electron.removeListener('model:downloadProgress', handleDownloadProgress);
    };
  }, []);

  const loadActiveDownloads = async () => {
    try {
      const downloads = await window.electron.invoke('model:getActiveDownloads');
      setActiveDownloads(downloads);
    } catch (err) {
      console.error('Failed to load active downloads:', err);
    }
  };

  const handleDownloadProgress = (progress) => {
    setActiveDownloads(prev => {
      const index = prev.findIndex(d => d.id === progress.id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = progress;
        return updated;
      }
      return [...prev, progress];
    });

    // Remove completed downloads after a delay
    if (progress.status === 'completed') {
      setTimeout(() => {
        setActiveDownloads(prev => prev.filter(d => d.id !== progress.id));
        if (onDownloadComplete) {
          onDownloadComplete();
        }
      }, 3000);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError(null);

    try {
      let results = [];
      
      if (activeTab === 'huggingface') {
        results = await window.electron.invoke('model:searchHuggingFace', {
          query: searchQuery,
          filter: 'text-to-image',
          limit: 20
        });
      } else if (activeTab === 'civitai') {
        results = await window.electron.invoke('model:searchCivitAI', {
          query: searchQuery,
          types: ['Checkpoint', 'LORA', 'ControlNet'],
          limit: 20
        });
      }

      setSearchResults(results);
    } catch (err) {
      console.error('Search failed:', err);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (model, options = {}) => {
    try {
      if (activeTab === 'huggingface') {
        await window.electron.invoke('model:downloadFromHuggingFace', {
          repoId: model.id,
          filename: options.filename || 'model.safetensors',
          type: options.type || 'checkpoint'
        });
      } else if (activeTab === 'civitai') {
        await window.electron.invoke('model:downloadFromCivitAI', {
          modelId: model.id,
          versionId: options.versionId,
          type: options.type || 'checkpoint'
        });
      } else if (activeTab === 'ollama') {
        await window.electron.invoke('model:installFromOllama', model.name);
      }

      // Refresh active downloads
      await loadActiveDownloads();
    } catch (err) {
      console.error('Download failed:', err);
      alert(`Download failed: ${err.message}`);
    }
  };

  const handleCancelDownload = async (downloadId) => {
    try {
      await window.electron.invoke('model:cancelDownload', downloadId);
      setActiveDownloads(prev => prev.filter(d => d.id !== downloadId));
    } catch (err) {
      console.error('Failed to cancel download:', err);
    }
  };

  return (
    <div className="model-downloader">
      <div className="downloader-header">
        <h2>Download Models</h2>
        <button onClick={onClose} className="close-button">×</button>
      </div>

      {/* Tabs */}
      <div className="downloader-tabs">
        <button
          className={`tab-button ${activeTab === 'huggingface' ? 'active' : ''}`}
          onClick={() => setActiveTab('huggingface')}
        >
          🤗 HuggingFace
        </button>
        <button
          className={`tab-button ${activeTab === 'civitai' ? 'active' : ''}`}
          onClick={() => setActiveTab('civitai')}
        >
          🎨 CivitAI
        </button>
        <button
          className={`tab-button ${activeTab === 'ollama' ? 'active' : ''}`}
          onClick={() => setActiveTab('ollama')}
        >
          🦙 Ollama
        </button>
        <button
          className={`tab-button ${activeTab === 'url' ? 'active' : ''}`}
          onClick={() => setActiveTab('url')}
        >
          🔗 Direct URL
        </button>
      </div>

      {/* Active Downloads */}
      {activeDownloads.length > 0 && (
        <div className="active-downloads">
          <h3>Active Downloads</h3>
          {activeDownloads.map(download => (
            <DownloadProgress
              key={download.id}
              download={download}
              onCancel={() => handleCancelDownload(download.id)}
            />
          ))}
        </div>
      )}

      {/* Search Interface */}
      {(activeTab === 'huggingface' || activeTab === 'civitai') && (
        <div className="search-section">
          <div className="search-box">
            <input
              type="text"
              placeholder={`Search ${activeTab === 'huggingface' ? 'HuggingFace' : 'CivitAI'} models...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="search-input"
            />
            <button onClick={handleSearch} className="search-button" disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map(model => (
                <ModelSearchResult
                  key={model.id}
                  model={model}
                  source={activeTab}
                  onDownload={handleDownload}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ollama Interface */}
      {activeTab === 'ollama' && (
        <OllamaInterface onDownload={handleDownload} />
      )}

      {/* Direct URL Interface */}
      {activeTab === 'url' && (
        <DirectURLInterface onDownload={handleDownload} />
      )}
    </div>
  );
}

/**
 * Download Progress Component
 */
function DownloadProgress({ download, onCancel }) {
  const formatSpeed = (bytesPerSecond) => {
    const mbps = bytesPerSecond / (1024 * 1024);
    return `${mbps.toFixed(2)} MB/s`;
  };

  const formatSize = (bytes) => {
    const mb = bytes / (1024 * 1024);
    const gb = mb / 1024;
    return gb >= 1 ? `${gb.toFixed(2)} GB` : `${mb.toFixed(2)} MB`;
  };

  const formatETA = (seconds) => {
    if (!seconds || seconds === Infinity) return 'Calculating...';
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${secs}s`;
  };

  const speed = download.downloadedSize && download.startTime
    ? (download.downloadedSize / ((Date.now() - download.startTime) / 1000))
    : 0;

  const eta = speed > 0
    ? (download.totalSize - download.downloadedSize) / speed
    : 0;

  return (
    <div className="download-progress">
      <div className="download-info">
        <div className="download-name">{download.filename}</div>
        <div className="download-meta">
          <span>{formatSize(download.downloadedSize)} / {formatSize(download.totalSize)}</span>
          {speed > 0 && <span>{formatSpeed(speed)}</span>}
          {eta > 0 && <span>ETA: {formatETA(eta)}</span>}
        </div>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${download.progress}%` }}
        />
      </div>
      <div className="download-actions">
        <span className="progress-text">{download.progress}%</span>
        {download.status === 'downloading' && (
          <button onClick={onCancel} className="cancel-button">Cancel</button>
        )}
        {download.status === 'completed' && (
          <span className="status-badge success">✓ Complete</span>
        )}
        {download.status === 'failed' && (
          <span className="status-badge error">✗ Failed</span>
        )}
      </div>
    </div>
  );
}

/**
 * Model Search Result Component
 */
function ModelSearchResult({ model, source, onDownload }) {
  const [showDetails, setShowDetails] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [selectedType, setSelectedType] = useState('checkpoint');

  const handleDownloadClick = () => {
    if (source === 'civitai' && model.versions && model.versions.length > 0) {
      const versionId = selectedVersion || model.versions[0].id;
      onDownload(model, { versionId, type: selectedType });
    } else {
      onDownload(model, { type: selectedType });
    }
  };

  return (
    <div className="model-result">
      <div className="result-header">
        <div className="result-info">
          <h4>{model.name}</h4>
          <div className="result-meta">
            <span>👤 {model.author}</span>
            <span>⬇️ {model.downloads?.toLocaleString() || 0}</span>
            <span>❤️ {model.likes?.toLocaleString() || 0}</span>
          </div>
        </div>
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="details-toggle"
        >
          {showDetails ? '▼' : '▶'}
        </button>
      </div>

      {model.tags && model.tags.length > 0 && (
        <div className="result-tags">
          {model.tags.slice(0, 5).map(tag => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
      )}

      {showDetails && (
        <div className="result-details">
          {source === 'civitai' && model.versions && (
            <div className="version-selector">
              <label>Version:</label>
              <select
                value={selectedVersion || model.versions[0]?.id}
                onChange={(e) => setSelectedVersion(e.target.value)}
                className="version-select"
              >
                {model.versions.map(version => (
                  <option key={version.id} value={version.id}>
                    {version.name} ({version.baseModel})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="type-selector">
            <label>Type:</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="type-select"
            >
              <option value="checkpoint">Checkpoint</option>
              <option value="lora">LoRA</option>
              <option value="controlnet">ControlNet</option>
              <option value="vae">VAE</option>
            </select>
          </div>
        </div>
      )}

      <div className="result-actions">
        <button onClick={handleDownloadClick} className="download-button">
          ⬇️ Download
        </button>
      </div>
    </div>
  );
}

/**
 * Ollama Interface Component
 */
function OllamaInterface({ onDownload }) {
  const [modelName, setModelName] = useState('');
  const popularModels = [
    'llama3.2:3b',
    'llama3.2:1b',
    'mistral:7b',
    'phi3:mini',
    'gemma2:2b'
  ];

  return (
    <div className="ollama-interface">
      <div className="interface-section">
        <h3>Install Ollama Model</h3>
        <p className="help-text">
          Enter an Ollama model name (e.g., llama3.2:3b) or select from popular models below.
        </p>
        <div className="input-group">
          <input
            type="text"
            placeholder="Model name (e.g., llama3.2:3b)"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            className="model-input"
          />
          <button
            onClick={() => onDownload({ name: modelName })}
            disabled={!modelName.trim()}
            className="install-button"
          >
            Install
          </button>
        </div>
      </div>

      <div className="interface-section">
        <h3>Popular Models</h3>
        <div className="popular-models">
          {popularModels.map(model => (
            <button
              key={model}
              onClick={() => onDownload({ name: model })}
              className="popular-model-button"
            >
              {model}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Direct URL Interface Component
 */
function DirectURLInterface({ onDownload }) {
  const [url, setUrl] = useState('');
  const [filename, setFilename] = useState('');
  const [type, setType] = useState('checkpoint');

  const handleDownload = () => {
    if (!url.trim() || !filename.trim()) {
      alert('Please enter both URL and filename');
      return;
    }

    onDownload({ url }, { filename, type });
    setUrl('');
    setFilename('');
  };

  return (
    <div className="url-interface">
      <div className="interface-section">
        <h3>Download from Direct URL</h3>
        <p className="help-text">
          Enter a direct download URL for a model file.
        </p>

        <div className="form-group">
          <label>URL:</label>
          <input
            type="text"
            placeholder="https://example.com/model.safetensors"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="url-input"
          />
        </div>

        <div className="form-group">
          <label>Filename:</label>
          <input
            type="text"
            placeholder="model.safetensors"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="filename-input"
          />
        </div>

        <div className="form-group">
          <label>Type:</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="type-select"
          >
            <option value="checkpoint">Checkpoint</option>
            <option value="lora">LoRA</option>
            <option value="controlnet">ControlNet</option>
            <option value="vae">VAE</option>
          </select>
        </div>

        <button
          onClick={handleDownload}
          disabled={!url.trim() || !filename.trim()}
          className="download-button"
        >
          Start Download
        </button>
      </div>
    </div>
  );
}

export default ModelDownloader;

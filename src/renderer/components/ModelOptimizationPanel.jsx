import React, { useState, useEffect } from 'react';

/**
 * Model Optimization Panel
 * Displays model loading optimization status and recommendations
 */
function ModelOptimizationPanel() {
  const [metrics, setMetrics] = useState(null);
  const [loadedModels, setLoadedModels] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [systemInfo, setSystemInfo] = useState(null);
  const [vramUsage, setVRAMUsage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    
    // Set up event listeners
    window.electron.ipcRenderer.on('model-optimization:model-loaded', handleModelLoaded);
    window.electron.ipcRenderer.on('model-optimization:model-unloaded', handleModelUnloaded);
    window.electron.ipcRenderer.on('model-optimization:gpu-optimized', handleGPUOptimized);
    
    // Refresh data periodically
    const interval = setInterval(loadData, 5000);
    
    return () => {
      window.electron.ipcRenderer.removeAllListeners('model-optimization:model-loaded');
      window.electron.ipcRenderer.removeAllListeners('model-optimization:model-unloaded');
      window.electron.ipcRenderer.removeAllListeners('model-optimization:gpu-optimized');
      clearInterval(interval);
    };
  }, []);

  const loadData = async () => {
    try {
      const [metricsRes, modelsRes, recsRes, sysInfoRes, vramRes] = await Promise.all([
        window.electron.ipcRenderer.invoke('model-optimization:get-metrics'),
        window.electron.ipcRenderer.invoke('model-optimization:get-loaded-models'),
        window.electron.ipcRenderer.invoke('model-optimization:get-recommendations'),
        window.electron.ipcRenderer.invoke('model-optimization:get-system-info'),
        window.electron.ipcRenderer.invoke('model-optimization:get-vram-usage')
      ]);

      if (metricsRes.success) setMetrics(metricsRes.metrics);
      if (modelsRes.success) setLoadedModels(modelsRes.models);
      if (recsRes.success) setRecommendations(recsRes.recommendations);
      if (sysInfoRes.success) setSystemInfo(sysInfoRes.systemInfo);
      if (vramRes.success) setVRAMUsage(vramRes.vramUsage);
      
      setLoading(false);
    } catch (error) {
      console.error('Failed to load optimization data:', error);
      setLoading(false);
    }
  };

  const handleModelLoaded = (data) => {
    console.log('Model loaded:', data);
    loadData();
  };

  const handleModelUnloaded = (data) => {
    console.log('Model unloaded:', data);
    loadData();
  };

  const handleGPUOptimized = (data) => {
    console.log('GPU optimized:', data);
    loadData();
  };

  const handleOptimizeGPU = async () => {
    try {
      const result = await window.electron.ipcRenderer.invoke('model-optimization:optimize-gpu');
      if (result.success) {
        alert('GPU optimized successfully');
        loadData();
      } else {
        alert('Failed to optimize GPU: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handlePreloadFrequent = async () => {
    try {
      const result = await window.electron.ipcRenderer.invoke('model-optimization:preload-frequent');
      if (result.success) {
        alert('Frequent models preloaded successfully');
        loadData();
      } else {
        alert('Failed to preload models: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleOptimizeIndex = async () => {
    try {
      const result = await window.electron.ipcRenderer.invoke('model-optimization:optimize-index');
      if (result.success) {
        alert('Model index optimized successfully');
        loadData();
      } else {
        alert('Failed to optimize index: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleUnloadModel = async (modelId) => {
    try {
      const result = await window.electron.ipcRenderer.invoke('model-optimization:unload-model', modelId);
      if (result.success) {
        loadData();
      } else {
        alert('Failed to unload model: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div style={{ fontSize: '16px', color: '#888' }}>Loading optimization data...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', color: '#e0e0e0', maxWidth: '1200px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 600 }}>
        Model Loading Optimization
      </h2>

      {/* System Info */}
      {systemInfo && (
        <div style={{
          background: '#1a1a2e',
          border: '1px solid #0f3460',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>💻</span>
            <span>System Information</span>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>GPU</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {systemInfo.hasGPU ? systemInfo.gpuName : 'CPU Only'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>VRAM</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {systemInfo.totalVRAM ? `${systemInfo.totalVRAM.toFixed(2)} GB` : 'N/A'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>Storage</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {systemInfo.isSSD ? 'SSD ✓' : 'HDD (Slow)'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>CPU Cores</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {systemInfo.cpus}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VRAM Usage */}
      {vramUsage && systemInfo?.hasGPU && (
        <div style={{
          background: '#1a1a2e',
          border: '1px solid #0f3460',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📊</span>
            <span>VRAM Usage</span>
          </h3>
          <div style={{ marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '14px' }}>
              <span>{vramUsage.used.toFixed(2)} GB used</span>
              <span>{vramUsage.total.toFixed(2)} GB total</span>
            </div>
            <div style={{
              width: '100%',
              height: '24px',
              background: '#0f3460',
              borderRadius: '4px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${(vramUsage.used / vramUsage.total * 100)}%`,
                height: '100%',
                background: vramUsage.used / vramUsage.total > 0.9 ? '#ff6b6b' : '#667eea',
                transition: 'width 0.3s ease'
              }} />
            </div>
          </div>
        </div>
      )}

      {/* Metrics */}
      {metrics && (
        <div style={{
          background: '#1a1a2e',
          border: '1px solid #0f3460',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📈</span>
            <span>Performance Metrics</span>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <MetricCard label="Cache Hit Rate" value={metrics.cacheHitRate} />
            <MetricCard label="Avg Load Time" value={`${metrics.averageLoadTime.toFixed(0)}ms`} />
            <MetricCard label="Total Loads" value={metrics.totalLoads} />
            <MetricCard label="Loaded Models" value={metrics.loadedModels} />
            <MetricCard label="Optimizations Saved" value={metrics.optimizationsSaved} />
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div style={{
          background: '#1a1a2e',
          border: '1px solid #0f3460',
          borderRadius: '8px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>💡</span>
            <span>Optimization Recommendations</span>
          </h3>
          {recommendations.map((rec, index) => (
            <RecommendationCard key={index} recommendation={rec} />
          ))}
        </div>
      )}

      {/* Loaded Models */}
      <div style={{
        background: '#1a1a2e',
        border: '1px solid #0f3460',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '20px'
      }}>
        <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>🔧</span>
          <span>Currently Loaded Models ({loadedModels.length})</span>
        </h3>
        {loadedModels.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#888', fontSize: '14px' }}>
            No models currently loaded
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {loadedModels.map((model) => (
              <div
                key={model.id}
                style={{
                  background: '#0f3460',
                  border: '1px solid #1a5490',
                  borderRadius: '6px',
                  padding: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
                    {model.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#888' }}>
                    {model.type} • Loaded {new Date(model.loadedAt).toLocaleTimeString()} • {model.loadTime}ms
                  </div>
                </div>
                <button
                  onClick={() => handleUnloadModel(model.id)}
                  style={{
                    padding: '6px 12px',
                    background: '#ff6b6b',
                    border: 'none',
                    borderRadius: '4px',
                    color: 'white',
                    fontSize: '12px',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#ff5252'}
                  onMouseLeave={(e) => e.target.style.background = '#ff6b6b'}
                >
                  Unload
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{
        background: '#1a1a2e',
        border: '1px solid #0f3460',
        borderRadius: '8px',
        padding: '16px'
      }}>
        <h3 style={{ fontSize: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>⚡</span>
          <span>Quick Actions</span>
        </h3>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <ActionButton onClick={handleOptimizeGPU} label="Optimize GPU" icon="🎮" />
          <ActionButton onClick={handlePreloadFrequent} label="Preload Frequent Models" icon="📦" />
          <ActionButton onClick={handleOptimizeIndex} label="Optimize Model Index" icon="🔍" />
          <ActionButton onClick={loadData} label="Refresh Data" icon="🔄" />
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div style={{
      background: '#0f3460',
      border: '1px solid #1a5490',
      borderRadius: '6px',
      padding: '12px'
    }}>
      <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>
        {label}
      </div>
      <div style={{ fontSize: '20px', fontWeight: 600 }}>
        {value}
      </div>
    </div>
  );
}

function RecommendationCard({ recommendation }) {
  const priorityColors = {
    high: '#ff6b6b',
    medium: '#ffa500',
    low: '#667eea'
  };

  return (
    <div style={{
      background: '#0f3460',
      border: `1px solid ${priorityColors[recommendation.priority]}`,
      borderRadius: '6px',
      padding: '12px',
      marginBottom: '8px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <span style={{
          padding: '2px 8px',
          background: priorityColors[recommendation.priority],
          borderRadius: '4px',
          fontSize: '11px',
          fontWeight: 600,
          textTransform: 'uppercase'
        }}>
          {recommendation.priority}
        </span>
        <span style={{ fontSize: '12px', color: '#888' }}>
          {recommendation.type}
        </span>
      </div>
      <div style={{ fontSize: '14px', marginBottom: '4px' }}>
        {recommendation.message}
      </div>
      <div style={{ fontSize: '12px', color: '#888' }}>
        Impact: {recommendation.impact}
      </div>
    </div>
  );
}

function ActionButton({ onClick, label, icon }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 16px',
        background: '#667eea',
        border: 'none',
        borderRadius: '6px',
        color: 'white',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        transition: 'all 0.2s'
      }}
      onMouseEnter={(e) => {
        e.target.style.background = '#5568d3';
        e.target.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.target.style.background = '#667eea';
        e.target.style.transform = 'translateY(0)';
      }}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export default ModelOptimizationPanel;

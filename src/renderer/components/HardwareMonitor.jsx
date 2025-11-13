import React, { useState, useEffect, useRef } from 'react';

/**
 * Hardware Monitor Component
 * Real-time hardware monitoring with GPU, CPU, RAM, and disk information
 */
function HardwareMonitor({ compact = false }) {
  const [hardwareInfo, setHardwareInfo] = useState(null);
  const [history, setHistory] = useState({
    gpu: [],
    cpu: [],
    memory: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const monitorIdRef = useRef(null);
  const maxHistoryLength = 60; // Keep 60 data points

  useEffect(() => {
    loadHardwareInfo();
    startMonitoring();

    return () => {
      stopMonitoring();
    };
  }, []);

  const loadHardwareInfo = async () => {
    try {
      const info = await window.electron.invoke('hardware:getInfo');
      setHardwareInfo(info);
      setLoading(false);
      setError(null);
    } catch (err) {
      console.error('Failed to load hardware info:', err);
      setError('Failed to load hardware information');
      setLoading(false);
    }
  };

  const startMonitoring = async () => {
    try {
      // Start monitoring with 1 second interval
      const monitorId = await window.electron.invoke('hardware:startMonitoring', 1000);
      monitorIdRef.current = monitorId;

      // Listen for hardware updates
      window.electron.on('hardware:update', handleHardwareUpdate);
    } catch (err) {
      console.error('Failed to start monitoring:', err);
    }
  };

  const stopMonitoring = async () => {
    if (monitorIdRef.current) {
      try {
        await window.electron.invoke('hardware:stopMonitoring', monitorIdRef.current);
        window.electron.removeListener('hardware:update', handleHardwareUpdate);
      } catch (err) {
        console.error('Failed to stop monitoring:', err);
      }
    }
  };

  const handleHardwareUpdate = (info) => {
    setHardwareInfo(info);

    // Update history
    setHistory(prev => ({
      gpu: [...prev.gpu.slice(-maxHistoryLength + 1), info.gpu.utilization || 0],
      cpu: [...prev.cpu.slice(-maxHistoryLength + 1), info.cpu.utilization || 0],
      memory: [...prev.memory.slice(-maxHistoryLength + 1), info.memory.utilization || 0]
    }));
  };

  if (loading) {
    return (
      <div className="hardware-monitor loading">
        <div className="loading-spinner"></div>
        <p>Loading hardware information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="hardware-monitor error">
        <p className="error-message">{error}</p>
        <button onClick={loadHardwareInfo} className="retry-button">Retry</button>
      </div>
    );
  }

  if (!hardwareInfo) {
    return null;
  }

  if (compact) {
    return <CompactHardwareMonitor hardwareInfo={hardwareInfo} />;
  }

  return (
    <div className="hardware-monitor">
      <div className="monitor-header">
        <h3>Hardware Specifications</h3>
        <button onClick={loadHardwareInfo} className="refresh-button">
          🔄
        </button>
      </div>

      <div className="hardware-sections">
        {/* GPU Section */}
        <div className="hardware-section gpu-section">
          <div className="section-header">
            <h4>🎮 GPU</h4>
            {hardwareInfo.gpu.detected && (
              <span className="status-badge online">Online</span>
            )}
          </div>

          {hardwareInfo.gpu.detected ? (
            <>
              <div className="hardware-info">
                <div className="info-row">
                  <span className="info-label">Name:</span>
                  <span className="info-value">{hardwareInfo.gpu.name}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">VRAM:</span>
                  <span className="info-value">
                    {hardwareInfo.gpu.vramUsed}MB / {hardwareInfo.gpu.vram}MB
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">Driver:</span>
                  <span className="info-value">{hardwareInfo.gpu.driver}</span>
                </div>
                {hardwareInfo.gpu.temperature > 0 && (
                  <div className="info-row">
                    <span className="info-label">Temperature:</span>
                    <span className="info-value">{hardwareInfo.gpu.temperature}°C</span>
                  </div>
                )}
              </div>

              <div className="utilization-section">
                <div className="utilization-header">
                  <span>GPU Utilization</span>
                  <span className="utilization-value">{hardwareInfo.gpu.utilization}%</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill gpu"
                    style={{ width: `${hardwareInfo.gpu.utilization}%` }}
                  />
                </div>
              </div>

              <div className="utilization-section">
                <div className="utilization-header">
                  <span>VRAM Usage</span>
                  <span className="utilization-value">
                    {Math.round((hardwareInfo.gpu.vramUsed / hardwareInfo.gpu.vram) * 100)}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill vram"
                    style={{
                      width: `${(hardwareInfo.gpu.vramUsed / hardwareInfo.gpu.vram) * 100}%`
                    }}
                  />
                </div>
              </div>

              {history.gpu.length > 0 && (
                <UsageGraph data={history.gpu} label="GPU Usage History" color="#9b59b6" />
              )}

              <div className="backend-badges">
                {hardwareInfo.gpu.cuda && <span className="backend-badge cuda">CUDA</span>}
                {hardwareInfo.gpu.rocm && <span className="backend-badge rocm">ROCm</span>}
                {hardwareInfo.gpu.metal && <span className="backend-badge metal">Metal</span>}
              </div>
            </>
          ) : (
            <div className="no-hardware">
              <p>No GPU detected</p>
            </div>
          )}
        </div>

        {/* CPU Section */}
        <div className="hardware-section cpu-section">
          <div className="section-header">
            <h4>⚙️ CPU</h4>
            <span className="status-badge online">Online</span>
          </div>

          <div className="hardware-info">
            <div className="info-row">
              <span className="info-label">Model:</span>
              <span className="info-value">{hardwareInfo.cpu.model}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Cores:</span>
              <span className="info-value">{hardwareInfo.cpu.cores}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Speed:</span>
              <span className="info-value">{hardwareInfo.cpu.speed} MHz</span>
            </div>
            <div className="info-row">
              <span className="info-label">Architecture:</span>
              <span className="info-value">{hardwareInfo.cpu.architecture}</span>
            </div>
          </div>

          <div className="utilization-section">
            <div className="utilization-header">
              <span>CPU Utilization</span>
              <span className="utilization-value">{hardwareInfo.cpu.utilization}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill cpu"
                style={{ width: `${hardwareInfo.cpu.utilization}%` }}
              />
            </div>
          </div>

          {history.cpu.length > 0 && (
            <UsageGraph data={history.cpu} label="CPU Usage History" color="#3498db" />
          )}
        </div>

        {/* Memory Section */}
        <div className="hardware-section memory-section">
          <div className="section-header">
            <h4>💾 Memory (RAM)</h4>
            <span className="status-badge online">Online</span>
          </div>

          <div className="hardware-info">
            <div className="info-row">
              <span className="info-label">Total:</span>
              <span className="info-value">{hardwareInfo.memory.total.toFixed(2)} GB</span>
            </div>
            <div className="info-row">
              <span className="info-label">Used:</span>
              <span className="info-value">{hardwareInfo.memory.used.toFixed(2)} GB</span>
            </div>
            <div className="info-row">
              <span className="info-label">Free:</span>
              <span className="info-value">{hardwareInfo.memory.free.toFixed(2)} GB</span>
            </div>
          </div>

          <div className="utilization-section">
            <div className="utilization-header">
              <span>Memory Usage</span>
              <span className="utilization-value">{hardwareInfo.memory.utilization}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill memory"
                style={{ width: `${hardwareInfo.memory.utilization}%` }}
              />
            </div>
          </div>

          {history.memory.length > 0 && (
            <UsageGraph data={history.memory} label="Memory Usage History" color="#e74c3c" />
          )}
        </div>

        {/* Disk Section */}
        <div className="hardware-section disk-section">
          <div className="section-header">
            <h4>💿 Storage</h4>
            <span className="status-badge online">Online</span>
          </div>

          <div className="hardware-info">
            <div className="info-row">
              <span className="info-label">Platform:</span>
              <span className="info-value">{hardwareInfo.platform.os}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Release:</span>
              <span className="info-value">{hardwareInfo.platform.release}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Architecture:</span>
              <span className="info-value">{hardwareInfo.platform.arch}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Uptime:</span>
              <span className="info-value">{formatUptime(hardwareInfo.platform.uptime)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact Hardware Monitor
 * Minimal display for embedding in other components
 */
function CompactHardwareMonitor({ hardwareInfo }) {
  return (
    <div className="hardware-monitor compact">
      <div className="compact-section">
        <span className="compact-label">GPU:</span>
        <span className="compact-value">
          {hardwareInfo.gpu.detected
            ? `${hardwareInfo.gpu.utilization}% (${hardwareInfo.gpu.vramUsed}/${hardwareInfo.gpu.vram}MB)`
            : 'N/A'}
        </span>
      </div>
      <div className="compact-section">
        <span className="compact-label">CPU:</span>
        <span className="compact-value">{hardwareInfo.cpu.utilization}%</span>
      </div>
      <div className="compact-section">
        <span className="compact-label">RAM:</span>
        <span className="compact-value">
          {hardwareInfo.memory.used.toFixed(1)}/{hardwareInfo.memory.total.toFixed(1)} GB
        </span>
      </div>
    </div>
  );
}

/**
 * Usage Graph Component
 * Simple line graph for usage history
 */
function UsageGraph({ data, label, color }) {
  const maxValue = 100;
  const height = 80;
  const width = 100;

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - (value / maxValue) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="usage-graph">
      <div className="graph-label">{label}</div>
      <svg viewBox={`0 0 ${width} ${height}`} className="graph-svg">
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

/**
 * Format uptime in human-readable format
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.join(' ') || '0m';
}

export default HardwareMonitor;

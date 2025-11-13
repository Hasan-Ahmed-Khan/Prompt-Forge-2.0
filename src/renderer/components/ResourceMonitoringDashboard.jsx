import React, { useState, useEffect, useCallback } from 'react';

/**
 * Resource Monitoring Dashboard
 * Displays real-time system resource usage with user-friendly visualizations
 */
function ResourceMonitoringDashboard({ onClose }) {
  const [resources, setResources] = useState({
    gpu: {
      name: 'Unknown',
      vram: { total: 0, used: 0, available: 0 },
      utilization: 0,
      temperature: 0,
    },
    cpu: {
      name: 'Unknown',
      cores: 0,
      threads: 0,
      utilization: 0,
    },
    memory: {
      total: 0,
      used: 0,
      available: 0,
    },
    disk: {
      total: 0,
      used: 0,
      available: 0,
    },
  });

  const [history, setHistory] = useState({
    gpu: [],
    cpu: [],
    memory: [],
  });

  const [refreshInterval, setRefreshInterval] = useState(1000);

  // Fetch resource data
  const fetchResources = useCallback(async () => {
    try {
      const data = await window.electron.invoke('get-system-resources');
      setResources(data);

      // Update history (keep last 60 data points)
      setHistory(prev => ({
        gpu: [...prev.gpu.slice(-59), data.gpu.utilization],
        cpu: [...prev.cpu.slice(-59), data.cpu.utilization],
        memory: [...prev.memory.slice(-59), (data.memory.used / data.memory.total) * 100],
      }));
    } catch (error) {
      console.error('Failed to fetch resources:', error);
    }
  }, []);

  // Auto-refresh
  useEffect(() => {
    fetchResources();
    const interval = setInterval(fetchResources, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchResources, refreshInterval]);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const getUtilizationColor = (utilization) => {
    if (utilization < 50) return '#00ff00';
    if (utilization < 75) return '#ffa500';
    return '#ff4444';
  };

  const getTemperatureColor = (temp) => {
    if (temp < 60) return '#00ff00';
    if (temp < 80) return '#ffa500';
    return '#ff4444';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>📊</span>
            <span>Resource Monitor</span>
          </h2>
          <div className="flex items-center gap-4">
            <select
              value={refreshInterval}
              onChange={(e) => setRefreshInterval(Number(e.target.value))}
              className="px-3 py-1 bg-gray-700 text-white rounded border border-gray-600"
            >
              <option value={500}>0.5s</option>
              <option value={1000}>1s</option>
              <option value={2000}>2s</option>
              <option value={5000}>5s</option>
            </select>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors text-2xl"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* GPU Card */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>🎮</span>
                  <span>GPU</span>
                </h3>
                <span className="text-sm text-gray-400">{resources.gpu.name}</span>
              </div>

              {/* VRAM Usage */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">VRAM</span>
                  <span className="text-white font-medium">
                    {formatBytes(resources.gpu.vram.used)} / {formatBytes(resources.gpu.vram.total)}
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(resources.gpu.vram.used / resources.gpu.vram.total) * 100}%`,
                      backgroundColor: getUtilizationColor(
                        (resources.gpu.vram.used / resources.gpu.vram.total) * 100
                      ),
                    }}
                  />
                </div>
              </div>

              {/* GPU Utilization */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Utilization</span>
                  <span className="text-white font-medium">{resources.gpu.utilization}%</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${resources.gpu.utilization}%`,
                      backgroundColor: getUtilizationColor(resources.gpu.utilization),
                    }}
                  />
                </div>
              </div>

              {/* Temperature */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Temperature</span>
                  <span className="text-white font-medium">{resources.gpu.temperature}°C</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(resources.gpu.temperature / 100) * 100}%`,
                      backgroundColor: getTemperatureColor(resources.gpu.temperature),
                    }}
                  />
                </div>
              </div>

              {/* GPU History Chart */}
              <div className="mt-4">
                <div className="text-xs text-gray-400 mb-2">Utilization History</div>
                <div className="h-16 flex items-end gap-1">
                  {history.gpu.map((value, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t transition-all"
                      style={{
                        height: `${value}%`,
                        backgroundColor: getUtilizationColor(value),
                        opacity: 0.3 + (index / history.gpu.length) * 0.7,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* CPU Card */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>⚙️</span>
                  <span>CPU</span>
                </h3>
                <span className="text-sm text-gray-400">{resources.cpu.name}</span>
              </div>

              {/* CPU Info */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-xs text-gray-400 mb-1">Cores</div>
                  <div className="text-lg font-semibold text-white">{resources.cpu.cores}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 mb-1">Threads</div>
                  <div className="text-lg font-semibold text-white">{resources.cpu.threads}</div>
                </div>
              </div>

              {/* CPU Utilization */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Utilization</span>
                  <span className="text-white font-medium">{resources.cpu.utilization}%</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${resources.cpu.utilization}%`,
                      backgroundColor: getUtilizationColor(resources.cpu.utilization),
                    }}
                  />
                </div>
              </div>

              {/* CPU History Chart */}
              <div className="mt-4">
                <div className="text-xs text-gray-400 mb-2">Utilization History</div>
                <div className="h-16 flex items-end gap-1">
                  {history.cpu.map((value, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t transition-all"
                      style={{
                        height: `${value}%`,
                        backgroundColor: getUtilizationColor(value),
                        opacity: 0.3 + (index / history.cpu.length) * 0.7,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Memory Card */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>💾</span>
                  <span>System Memory</span>
                </h3>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">RAM Usage</span>
                  <span className="text-white font-medium">
                    {formatBytes(resources.memory.used)} / {formatBytes(resources.memory.total)}
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(resources.memory.used / resources.memory.total) * 100}%`,
                      backgroundColor: getUtilizationColor(
                        (resources.memory.used / resources.memory.total) * 100
                      ),
                    }}
                  />
                </div>
              </div>

              {/* Memory History Chart */}
              <div className="mt-4">
                <div className="text-xs text-gray-400 mb-2">Usage History</div>
                <div className="h-16 flex items-end gap-1">
                  {history.memory.map((value, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t transition-all"
                      style={{
                        height: `${value}%`,
                        backgroundColor: getUtilizationColor(value),
                        opacity: 0.3 + (index / history.memory.length) * 0.7,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Disk Card */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>💿</span>
                  <span>Disk Space</span>
                </h3>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Storage Used</span>
                  <span className="text-white font-medium">
                    {formatBytes(resources.disk.used)} / {formatBytes(resources.disk.total)}
                  </span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(resources.disk.used / resources.disk.total) * 100}%`,
                      backgroundColor: getUtilizationColor(
                        (resources.disk.used / resources.disk.total) * 100
                      ),
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-gray-800 rounded p-3">
                  <div className="text-xs text-gray-400 mb-1">Available</div>
                  <div className="text-lg font-semibold text-green-400">
                    {formatBytes(resources.disk.available)}
                  </div>
                </div>
                <div className="bg-gray-800 rounded p-3">
                  <div className="text-xs text-gray-400 mb-1">Used</div>
                  <div className="text-lg font-semibold text-orange-400">
                    {formatBytes(resources.disk.used)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 bg-gray-900 text-center text-sm text-gray-400">
          Refreshing every {refreshInterval / 1000}s
        </div>
      </div>
    </div>
  );
}

export default ResourceMonitoringDashboard;

/**
 * Compact Resource Indicator
 * Shows resource usage in a compact format
 */
export function ResourceIndicator({ onClick }) {
  const [resources, setResources] = useState({
    gpu: { vram: { used: 0, total: 1 }, utilization: 0 },
    cpu: { utilization: 0 },
    memory: { used: 0, total: 1 },
  });

  useEffect(() => {
    const fetchResources = async () => {
      try {
        const data = await window.electron.invoke('get-system-resources');
        setResources(data);
      } catch (error) {
        console.error('Failed to fetch resources:', error);
      }
    };

    fetchResources();
    const interval = setInterval(fetchResources, 2000);
    return () => clearInterval(interval);
  }, []);

  const vramPercent = (resources.gpu.vram.used / resources.gpu.vram.total) * 100;
  const memoryPercent = (resources.memory.used / resources.memory.total) * 100;

  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 px-3 py-2 bg-gray-800 rounded hover:bg-gray-700 transition-colors"
      title="Click to view detailed resource monitor"
    >
      <div className="flex items-center gap-1">
        <span className="text-xs text-gray-400">GPU:</span>
        <span className="text-xs font-medium text-white">{vramPercent.toFixed(0)}%</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-xs text-gray-400">CPU:</span>
        <span className="text-xs font-medium text-white">{resources.cpu.utilization}%</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-xs text-gray-400">RAM:</span>
        <span className="text-xs font-medium text-white">{memoryPercent.toFixed(0)}%</span>
      </div>
    </button>
  );
}

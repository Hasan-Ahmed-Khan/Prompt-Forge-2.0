import React, { useState } from 'react';

/**
 * Resource Fallback Dialog
 * Presents user with choices when resources are insufficient
 */
function ResourceFallbackDialog({
  resourceType,
  required,
  available,
  modelName,
  onChoice,
  onClose,
}) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [rememberChoice, setRememberChoice] = useState(false);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const getOptions = () => {
    switch (resourceType) {
      case 'vram':
        return [
          {
            id: 'cpu',
            title: 'Use CPU Instead',
            description: 'Run the model on CPU. This will be slower but doesn\'t require GPU memory.',
            icon: '⚙️',
            pros: ['No GPU required', 'Works on any system'],
            cons: ['Much slower generation', 'Higher CPU usage'],
            recommended: available < required * 0.5,
          },
          {
            id: 'cloud',
            title: 'Use Cloud GPU',
            description: 'Run the model on a cloud GPU service (RunPod, Vast.ai). Requires API key and credits.',
            icon: '☁️',
            pros: ['Fast generation', 'No local hardware limits', 'Pay per use'],
            cons: ['Requires internet', 'Costs money', 'Data sent to cloud'],
            recommended: false,
          },
          {
            id: 'smaller',
            title: 'Use Smaller Model',
            description: 'Switch to a smaller, more efficient model that fits in available memory.',
            icon: '📦',
            pros: ['Faster loading', 'Lower memory usage', 'Still local'],
            cons: ['Potentially lower quality', 'Different style'],
            recommended: available >= required * 0.5,
          },
          {
            id: 'optimize',
            title: 'Optimize Settings',
            description: 'Reduce batch size, resolution, or other settings to fit in available memory.',
            icon: '🔧',
            pros: ['Still uses preferred model', 'Local processing'],
            cons: ['Lower resolution/quality', 'Fewer variations'],
            recommended: available >= required * 0.7,
          },
        ];

      case 'memory':
        return [
          {
            id: 'close',
            title: 'Close Other Applications',
            description: 'Free up system memory by closing unnecessary applications.',
            icon: '🔄',
            pros: ['Simple solution', 'No quality loss'],
            cons: ['Manual process', 'May lose unsaved work'],
            recommended: true,
          },
          {
            id: 'swap',
            title: 'Use Disk Swap',
            description: 'Use disk space as virtual memory. Will be much slower.',
            icon: '💿',
            pros: ['Can handle larger models', 'Automatic'],
            cons: ['Very slow', 'High disk wear'],
            recommended: false,
          },
          {
            id: 'cloud',
            title: 'Use Cloud Processing',
            description: 'Process on cloud servers with more memory available.',
            icon: '☁️',
            pros: ['No local limits', 'Fast processing'],
            cons: ['Requires internet', 'Costs money'],
            recommended: false,
          },
        ];

      case 'disk':
        return [
          {
            id: 'cleanup',
            title: 'Clean Up Disk Space',
            description: 'Delete temporary files, old outputs, or unused models.',
            icon: '🧹',
            pros: ['Free up space', 'Improve performance'],
            cons: ['Manual process', 'May delete wanted files'],
            recommended: true,
          },
          {
            id: 'external',
            title: 'Use External Storage',
            description: 'Move models or outputs to external drive.',
            icon: '💾',
            pros: ['More space', 'Keep all files'],
            cons: ['Slower access', 'Requires external drive'],
            recommended: false,
          },
        ];

      default:
        return [];
    }
  };

  const options = getOptions();

  const handleConfirm = () => {
    if (selectedOption) {
      onChoice(selectedOption, rememberChoice);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">⚠️</span>
            <h2 className="text-2xl font-bold text-white">Insufficient Resources</h2>
          </div>
          <p className="text-gray-400 mt-2">
            The model "{modelName}" requires more {resourceType.toUpperCase()} than currently available.
          </p>
          <div className="mt-4 p-4 bg-gray-900 rounded-lg">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-gray-400">Required</div>
                <div className="text-lg font-semibold text-red-400">
                  {resourceType === 'vram' || resourceType === 'memory' || resourceType === 'disk'
                    ? formatBytes(required)
                    : required}
                </div>
              </div>
              <div className="text-2xl text-gray-600">→</div>
              <div>
                <div className="text-sm text-gray-400">Available</div>
                <div className="text-lg font-semibold text-orange-400">
                  {resourceType === 'vram' || resourceType === 'memory' || resourceType === 'disk'
                    ? formatBytes(available)
                    : available}
                </div>
              </div>
              <div className="text-2xl text-gray-600">=</div>
              <div>
                <div className="text-sm text-gray-400">Shortage</div>
                <div className="text-lg font-semibold text-red-400">
                  {resourceType === 'vram' || resourceType === 'memory' || resourceType === 'disk'
                    ? formatBytes(required - available)
                    : required - available}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="flex-1 overflow-y-auto p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Choose an option:</h3>
          <div className="space-y-3">
            {options.map((option) => (
              <button
                key={option.id}
                onClick={() => setSelectedOption(option.id)}
                className={`
                  w-full text-left p-4 rounded-lg border-2 transition-all
                  ${
                    selectedOption === option.id
                      ? 'border-blue-500 bg-blue-900 bg-opacity-20'
                      : 'border-gray-700 bg-gray-900 hover:border-gray-600'
                  }
                  ${option.recommended ? 'ring-2 ring-green-500 ring-opacity-50' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{option.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-lg font-semibold text-white">{option.title}</h4>
                      {option.recommended && (
                        <span className="px-2 py-0.5 bg-green-600 text-white text-xs rounded-full">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400 mb-3">{option.description}</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs font-semibold text-green-400 mb-1">Pros:</div>
                        <ul className="text-xs text-gray-400 space-y-1">
                          {option.pros.map((pro, index) => (
                            <li key={index}>✓ {pro}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-red-400 mb-1">Cons:</div>
                        <ul className="text-xs text-gray-400 space-y-1">
                          {option.cons.map((con, index) => (
                            <li key={index}>✗ {con}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`
                      w-6 h-6 rounded-full border-2 flex items-center justify-center
                      ${
                        selectedOption === option.id
                          ? 'border-blue-500 bg-blue-500'
                          : 'border-gray-600'
                      }
                    `}
                  >
                    {selectedOption === option.id && (
                      <span className="text-white text-sm">✓</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Remember choice */}
          <div className="mt-6 p-4 bg-gray-900 rounded-lg">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberChoice}
                onChange={(e) => setRememberChoice(e.target.checked)}
                className="w-5 h-5 accent-blue-500"
              />
              <span className="text-sm text-gray-300">
                Remember my choice for this model (can be changed in settings)
              </span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-700 flex justify-between items-center">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedOption}
            className={`
              px-6 py-2 rounded transition-colors font-semibold
              ${
                selectedOption
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            Continue with Selected Option
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResourceFallbackDialog;

/**
 * Hook for managing resource fallback
 */
export function useResourceFallback() {
  const [showDialog, setShowDialog] = useState(false);
  const [dialogProps, setDialogProps] = useState(null);

  const checkResources = async (modelName, modelRequirements) => {
    try {
      const resources = await window.electron.invoke('get-system-resources');

      // Check VRAM
      if (modelRequirements.vram > resources.gpu.vram.available) {
        return {
          sufficient: false,
          resourceType: 'vram',
          required: modelRequirements.vram,
          available: resources.gpu.vram.available,
        };
      }

      // Check System Memory
      if (modelRequirements.memory > resources.memory.available) {
        return {
          sufficient: false,
          resourceType: 'memory',
          required: modelRequirements.memory,
          available: resources.memory.available,
        };
      }

      // Check Disk Space
      if (modelRequirements.disk > resources.disk.available) {
        return {
          sufficient: false,
          resourceType: 'disk',
          required: modelRequirements.disk,
          available: resources.disk.available,
        };
      }

      return { sufficient: true };
    } catch (error) {
      console.error('Failed to check resources:', error);
      return { sufficient: true }; // Assume sufficient if check fails
    }
  };

  const requestFallback = (resourceCheck, modelName) => {
    return new Promise((resolve) => {
      setDialogProps({
        ...resourceCheck,
        modelName,
        onChoice: (choice, remember) => {
          setShowDialog(false);
          resolve({ choice, remember });
        },
        onClose: () => {
          setShowDialog(false);
          resolve(null);
        },
      });
      setShowDialog(true);
    });
  };

  return {
    checkResources,
    requestFallback,
    showDialog,
    dialogProps,
  };
}

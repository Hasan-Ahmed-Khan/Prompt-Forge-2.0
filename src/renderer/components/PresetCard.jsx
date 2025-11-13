import React, { useState } from 'react';

/**
 * Preset Card Component
 * Displays preset information in grid or list view
 */
function PresetCard({ preset, viewMode = 'grid', onEdit, onDelete, onDuplicate }) {
  const [showMenu, setShowMenu] = useState(false);

  const getPresetIcon = () => {
    const name = preset.name.toLowerCase();
    if (name.includes('anime')) return '🎌';
    if (name.includes('realistic') || name.includes('photo')) return '📸';
    if (name.includes('artistic') || name.includes('art')) return '🖼️';
    if (name.includes('portrait')) return '👤';
    if (name.includes('landscape')) return '🏞️';
    if (name.includes('cartoon')) return '🎭';
    return '🎨';
  };

  const getPresetColor = () => {
    const name = preset.name.toLowerCase();
    if (name.includes('anime')) return 'from-pink-500 to-purple-500';
    if (name.includes('realistic')) return 'from-blue-500 to-cyan-500';
    if (name.includes('artistic')) return 'from-orange-500 to-red-500';
    if (name.includes('portrait')) return 'from-indigo-500 to-purple-500';
    if (name.includes('landscape')) return 'from-green-500 to-teal-500';
    if (name.includes('cartoon')) return 'from-yellow-500 to-orange-500';
    return 'from-purple-500 to-indigo-500';
  };

  const isDefaultPreset = () => {
    const defaultPresets = ['anime', 'photorealistic', 'artistic', 'cartoon', 'landscape', 'portrait', 'default'];
    return defaultPresets.includes(preset.name);
  };

  if (viewMode === 'list') {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
        <div className="flex items-center space-x-4">
          {/* Icon */}
          <div className={`w-16 h-16 rounded-lg bg-gradient-to-br ${getPresetColor()} flex items-center justify-center text-3xl flex-shrink-0`}>
            {getPresetIcon()}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h3 className="font-bold text-gray-900 truncate">{preset.name}</h3>
              {isDefaultPreset() && (
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded font-medium">
                  Default
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 line-clamp-1 mb-2">
              {preset.description || 'No description'}
            </p>
            
            {/* Tags */}
            {preset.tags && preset.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {preset.tags.slice(0, 5).map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded"
                  >
                    {tag}
                  </span>
                ))}
                {preset.tags.length > 5 && (
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded">
                    +{preset.tags.length - 5}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Settings Preview */}
          <div className="hidden md:grid grid-cols-4 gap-4 text-xs text-gray-600 flex-shrink-0">
            <div>
              <span className="font-semibold block">Model</span>
              <span className="text-gray-500 truncate block max-w-[100px]">
                {preset.model?.checkpoint?.split('/').pop() || 'N/A'}
              </span>
            </div>
            <div>
              <span className="font-semibold block">Sampler</span>
              <span className="text-gray-500">{preset.sampler || 'N/A'}</span>
            </div>
            <div>
              <span className="font-semibold block">Steps</span>
              <span className="text-gray-500">{preset.steps || 'N/A'}</span>
            </div>
            <div>
              <span className="font-semibold block">CFG</span>
              <span className="text-gray-500">{preset.cfg || 'N/A'}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <button
              onClick={onEdit}
              className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
            >
              Edit
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                ⋮
              </button>
              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                    <button
                      onClick={() => {
                        onDuplicate();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                    >
                      📋 Duplicate
                    </button>
                    {!isDefaultPreset() && (
                      <button
                        onClick={() => {
                          onDelete();
                          setShowMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                      >
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow group">
      {/* Header with gradient */}
      <div className={`h-32 bg-gradient-to-br ${getPresetColor()} relative`}>
        <div className="absolute inset-0 flex items-center justify-center text-6xl">
          {getPresetIcon()}
        </div>
        
        {/* Menu button */}
        <div className="absolute top-2 right-2">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="w-8 h-8 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg text-white font-bold transition-colors"
          >
            ⋮
          </button>
          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                <button
                  onClick={() => {
                    onEdit();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={() => {
                    onDuplicate();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                >
                  📋 Duplicate
                </button>
                {!isDefaultPreset() && (
                  <button
                    onClick={() => {
                      onDelete();
                      setShowMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    🗑️ Delete
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Default badge */}
        {isDefaultPreset() && (
          <div className="absolute top-2 left-2">
            <span className="px-2 py-1 bg-white bg-opacity-90 text-gray-700 text-xs rounded font-medium">
              Default
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-gray-900 mb-2 line-clamp-1">
          {preset.name}
        </h3>
        <p className="text-sm text-gray-600 mb-3 line-clamp-2 min-h-[40px]">
          {preset.description || 'No description'}
        </p>

        {/* Tags */}
        {preset.tags && preset.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {preset.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded"
              >
                {tag}
              </span>
            ))}
            {preset.tags.length > 3 && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">
                +{preset.tags.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Settings Preview */}
        <div className="border-t border-gray-200 pt-3 mt-3">
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
            <div>
              <span className="font-semibold">Model:</span>
              <br />
              <span className="text-gray-500 truncate block">
                {preset.model?.checkpoint?.split('/').pop() || 'N/A'}
              </span>
            </div>
            <div>
              <span className="font-semibold">Sampler:</span>
              <br />
              <span className="text-gray-500">{preset.sampler || 'N/A'}</span>
            </div>
            <div>
              <span className="font-semibold">Steps:</span>
              <br />
              <span className="text-gray-500">{preset.steps || 'N/A'}</span>
            </div>
            <div>
              <span className="font-semibold">CFG:</span>
              <br />
              <span className="text-gray-500">{preset.cfg || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onEdit}
          className="w-full mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
        >
          Edit Preset
        </button>
      </div>
    </div>
  );
}

export default PresetCard;

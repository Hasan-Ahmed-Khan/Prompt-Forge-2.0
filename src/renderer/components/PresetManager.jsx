import React, { useState, useEffect } from 'react';
import PresetEditor from './PresetEditor';
import PresetCard from './PresetCard';
import PresetImportExport from './PresetImportExport';

/**
 * Preset Manager Component
 * Comprehensive preset management UI with creation, editing, organization, and sharing
 */
function PresetManager({ onClose }) {
  const [presets, setPresets] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTags, setSelectedTags] = useState([]);
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [showImportExport, setShowImportExport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const categories = [
    { id: 'all', name: 'All Presets', icon: '🎨', count: 0 },
    { id: 'anime', name: 'Anime', icon: '🎌', count: 0 },
    { id: 'realistic', name: 'Realistic', icon: '📸', count: 0 },
    { id: 'artistic', name: 'Artistic', icon: '🖼️', count: 0 },
    { id: 'portrait', name: 'Portrait', icon: '👤', count: 0 },
    { id: 'landscape', name: 'Landscape', icon: '🏞️', count: 0 },
    { id: 'cartoon', name: 'Cartoon', icon: '🎭', count: 0 },
    { id: 'custom', name: 'Custom', icon: '⚙️', count: 0 }
  ];

  const sortOptions = [
    { id: 'name', name: 'Name (A-Z)' },
    { id: 'name-desc', name: 'Name (Z-A)' },
    { id: 'created', name: 'Recently Created' },
    { id: 'modified', name: 'Recently Modified' },
    { id: 'priority', name: 'Priority' }
  ];

  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    setLoading(true);
    setError(null);
    try {
      if (window.electronAPI?.getPresets) {
        const loadedPresets = await window.electronAPI.getPresets();
        setPresets(loadedPresets);
      } else {
        // Fallback for development
        setPresets([]);
      }
    } catch (err) {
      console.error('Failed to load presets:', err);
      setError('Failed to load presets. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePreset = () => {
    setSelectedPreset(null);
    setIsCreating(true);
    setIsEditing(true);
  };

  const handleEditPreset = (preset) => {
    setSelectedPreset(preset);
    setIsCreating(false);
    setIsEditing(true);
  };

  const handleSavePreset = async (presetData) => {
    try {
      if (window.electronAPI?.savePreset) {
        await window.electronAPI.savePreset(presetData.name, presetData);
        await loadPresets();
        setIsEditing(false);
        setSelectedPreset(null);
      }
    } catch (err) {
      console.error('Failed to save preset:', err);
      throw err;
    }
  };

  const handleDeletePreset = async (presetName) => {
    if (!confirm(`Are you sure you want to delete the preset "${presetName}"?`)) {
      return;
    }

    try {
      if (window.electronAPI?.deletePreset) {
        await window.electronAPI.deletePreset(presetName);
        await loadPresets();
      }
    } catch (err) {
      console.error('Failed to delete preset:', err);
      alert('Failed to delete preset. ' + err.message);
    }
  };

  const handleDuplicatePreset = async (preset) => {
    const newName = `${preset.name} (Copy)`;
    const duplicatedPreset = {
      ...preset,
      name: newName
    };
    
    try {
      await handleSavePreset(duplicatedPreset);
    } catch (err) {
      console.error('Failed to duplicate preset:', err);
      alert('Failed to duplicate preset. ' + err.message);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setSelectedPreset(null);
    setIsCreating(false);
  };

  const getFilteredAndSortedPresets = () => {
    let filtered = [...presets];

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => {
        const category = p.category || inferCategory(p);
        return category === selectedCategory;
      });
    }

    // Filter by tags
    if (selectedTags.length > 0) {
      filtered = filtered.filter(p => {
        const presetTags = p.tags || [];
        return selectedTags.every(tag => presetTags.includes(tag));
      });
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        (p.description && p.description.toLowerCase().includes(query)) ||
        (p.triggers && p.triggers.some(t => t.toLowerCase().includes(query)))
      );
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'created':
          return (b.created || 0) - (a.created || 0);
        case 'modified':
          return (b.modified || 0) - (a.modified || 0);
        case 'priority':
          return (b.priority || 0) - (a.priority || 0);
        default:
          return 0;
      }
    });

    return filtered;
  };

  const inferCategory = (preset) => {
    const triggers = preset.triggers || [];
    const name = preset.name.toLowerCase();
    
    if (triggers.some(t => t.includes('anime')) || name.includes('anime')) return 'anime';
    if (triggers.some(t => t.includes('photo') || t.includes('realistic')) || name.includes('realistic')) return 'realistic';
    if (triggers.some(t => t.includes('art') || t.includes('painting')) || name.includes('artistic')) return 'artistic';
    if (triggers.some(t => t.includes('portrait')) || name.includes('portrait')) return 'portrait';
    if (triggers.some(t => t.includes('landscape')) || name.includes('landscape')) return 'landscape';
    if (triggers.some(t => t.includes('cartoon')) || name.includes('cartoon')) return 'cartoon';
    
    return 'custom';
  };

  const getAllTags = () => {
    const tagSet = new Set();
    presets.forEach(preset => {
      if (preset.tags) {
        preset.tags.forEach(tag => tagSet.add(tag));
      }
    });
    return Array.from(tagSet).sort();
  };

  const getCategoryCounts = () => {
    const counts = {};
    categories.forEach(cat => counts[cat.id] = 0);
    
    presets.forEach(preset => {
      const category = preset.category || inferCategory(preset);
      if (counts[category] !== undefined) {
        counts[category]++;
      }
      counts['all']++;
    });
    
    return counts;
  };

  const filteredPresets = getFilteredAndSortedPresets();
  const allTags = getAllTags();
  const categoryCounts = getCategoryCounts();

  if (isEditing) {
    return (
      <PresetEditor
        preset={selectedPreset}
        isCreating={isCreating}
        onSave={handleSavePreset}
        onCancel={handleCancelEdit}
      />
    );
  }

  if (showImportExport) {
    return (
      <PresetImportExport
        presets={presets}
        onClose={() => setShowImportExport(false)}
        onImportComplete={loadPresets}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-7xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-3xl font-bold mb-2">Preset Manager</h2>
              <p className="text-white text-opacity-90">
                Create, organize, and manage your generation presets
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 text-3xl font-bold w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white hover:bg-opacity-20 transition-colors"
            >
              ×
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <button
              onClick={handleCreatePreset}
              className="px-6 py-2 bg-white text-purple-600 rounded-lg font-semibold hover:bg-opacity-90 transition-colors flex items-center space-x-2"
            >
              <span>➕</span>
              <span>Create New Preset</span>
            </button>
            <button
              onClick={() => setShowImportExport(true)}
              className="px-6 py-2 bg-purple-700 text-white rounded-lg font-semibold hover:bg-purple-800 transition-colors flex items-center space-x-2"
            >
              <span>📦</span>
              <span>Import/Export</span>
            </button>
            <button
              onClick={loadPresets}
              className="px-4 py-2 bg-purple-700 text-white rounded-lg font-semibold hover:bg-purple-800 transition-colors"
            >
              🔄
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-64 border-r border-gray-200 bg-gray-50 overflow-y-auto">
            {/* Categories */}
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Categories</h3>
              <div className="space-y-1">
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors ${
                      selectedCategory === category.id
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <span className="flex items-center space-x-2">
                      <span>{category.icon}</span>
                      <span className="font-medium">{category.name}</span>
                    </span>
                    <span className={`text-sm ${
                      selectedCategory === category.id ? 'text-white' : 'text-gray-500'
                    }`}>
                      {categoryCounts[category.id] || 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tags */}
            {allTags.length > 0 && (
              <div className="p-4 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {allTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => {
                        if (selectedTags.includes(tag)) {
                          setSelectedTags(selectedTags.filter(t => t !== tag));
                        } else {
                          setSelectedTags([...selectedTags, tag]);
                        }
                      }}
                      className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                        selectedTags.includes(tag)
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                {selectedTags.length > 0 && (
                  <button
                    onClick={() => setSelectedTags([])}
                    className="mt-2 text-xs text-purple-600 hover:text-purple-700 font-medium"
                  >
                    Clear tags
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Content Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Toolbar */}
            <div className="border-b border-gray-200 p-4 bg-white">
              <div className="flex items-center space-x-4">
                {/* Search */}
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search presets..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {sortOptions.map(option => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>

                {/* View Mode */}
                <div className="flex items-center space-x-1 border border-gray-300 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`px-3 py-2 ${
                      viewMode === 'grid'
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    ⊞
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-2 ${
                      viewMode === 'list'
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    ☰
                  </button>
                </div>
              </div>
            </div>

            {/* Presets Display */}
            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin text-6xl mb-4">⚙️</div>
                    <p className="text-gray-600">Loading presets...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">⚠️</div>
                    <p className="text-red-600 font-semibold mb-2">{error}</p>
                    <button
                      onClick={loadPresets}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : filteredPresets.length > 0 ? (
                <div className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    : 'space-y-4'
                }>
                  {filteredPresets.map(preset => (
                    <PresetCard
                      key={preset.name}
                      preset={preset}
                      viewMode={viewMode}
                      onEdit={() => handleEditPreset(preset)}
                      onDelete={() => handleDeletePreset(preset.name)}
                      onDuplicate={() => handleDuplicatePreset(preset)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">🔍</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No presets found
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {searchQuery || selectedTags.length > 0
                        ? 'Try adjusting your search or filters'
                        : 'Create your first preset to get started'}
                    </p>
                    {!searchQuery && selectedTags.length === 0 && (
                      <button
                        onClick={handleCreatePreset}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700"
                      >
                        Create Preset
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PresetManager;

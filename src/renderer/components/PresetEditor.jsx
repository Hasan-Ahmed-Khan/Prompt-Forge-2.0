import React, { useState, useEffect } from 'react';
import PresetValidator from '../utils/presetValidator';

/**
 * Preset Editor Component
 * Comprehensive preset creation and editing interface
 */
function PresetEditor({ preset, isCreating, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'custom',
    tags: [],
    triggers: [],
    priority: 5,
    model: {
      checkpoint: '',
      alternatives: [],
      vae: ''
    },
    loras: [],
    sampler: 'dpm++_2m',
    scheduler: 'karras',
    cfg: 7.0,
    steps: 30,
    resolution: { width: 1024, height: 1024 },
    negativePrompt: '',
    enhancePrompt: false,
    hiresfix: false,
    hiresfixOptions: {
      upscaler: 'Latent',
      steps: 15,
      denoisingStrength: 0.5,
      upscaleBy: 1.5
    }
  });

  const [currentTab, setCurrentTab] = useState('basic');
  const [tagInput, setTagInput] = useState('');
  const [triggerInput, setTriggerInput] = useState('');
  const [alternativeInput, setAlternativeInput] = useState('');
  const [loraInput, setLoraInput] = useState({ name: '', weight: 0.8 });
  const [validationErrors, setValidationErrors] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (preset && !isCreating) {
      setFormData({
        ...preset,
        tags: preset.tags || [],
        triggers: preset.triggers || [],
        model: preset.model || { checkpoint: '', alternatives: [], vae: '' },
        loras: preset.loras || [],
        resolution: preset.resolution || { width: 1024, height: 1024 },
        hiresfixOptions: preset.hiresfixOptions || {
          upscaler: 'Latent',
          steps: 15,
          denoisingStrength: 0.5,
          upscaleBy: 1.5
        }
      });
    }
  }, [preset, isCreating]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: { ...prev[parent], [field]: value }
    }));
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const addTrigger = () => {
    if (triggerInput.trim() && !formData.triggers.includes(triggerInput.trim())) {
      setFormData(prev => ({
        ...prev,
        triggers: [...prev.triggers, triggerInput.trim()]
      }));
      setTriggerInput('');
    }
  };

  const removeTrigger = (trigger) => {
    setFormData(prev => ({
      ...prev,
      triggers: prev.triggers.filter(t => t !== trigger)
    }));
  };

  const addAlternative = () => {
    if (alternativeInput.trim() && !formData.model.alternatives.includes(alternativeInput.trim())) {
      setFormData(prev => ({
        ...prev,
        model: {
          ...prev.model,
          alternatives: [...prev.model.alternatives, alternativeInput.trim()]
        }
      }));
      setAlternativeInput('');
    }
  };

  const removeAlternative = (alt) => {
    setFormData(prev => ({
      ...prev,
      model: {
        ...prev.model,
        alternatives: prev.model.alternatives.filter(a => a !== alt)
      }
    }));
  };

  const addLora = () => {
    if (loraInput.name.trim()) {
      setFormData(prev => ({
        ...prev,
        loras: [...prev.loras, { ...loraInput }]
      }));
      setLoraInput({ name: '', weight: 0.8 });
    }
  };

  const removeLora = (index) => {
    setFormData(prev => ({
      ...prev,
      loras: prev.loras.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const errors = PresetValidator.validate(formData);
    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      alert('Please fix validation errors before saving.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      alert('Failed to save preset: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'basic', name: 'Basic Info', icon: '📝' },
    { id: 'model', name: 'Model Settings', icon: '🤖' },
    { id: 'generation', name: 'Generation', icon: '⚙️' },
    { id: 'advanced', name: 'Advanced', icon: '🔧' }
  ];

  const categories = [
    { id: 'anime', name: 'Anime' },
    { id: 'realistic', name: 'Realistic' },
    { id: 'artistic', name: 'Artistic' },
    { id: 'portrait', name: 'Portrait' },
    { id: 'landscape', name: 'Landscape' },
    { id: 'cartoon', name: 'Cartoon' },
    { id: 'custom', name: 'Custom' }
  ];

  const samplers = [
    'euler', 'euler_a', 'heun', 'dpm++_2m', 'dpm++_2m_karras',
    'dpm++_sde', 'dpm++_sde_karras', 'ddim', 'plms', 'uni_pc'
  ];

  const schedulers = ['normal', 'karras', 'exponential', 'sgm_uniform'];
  const upscalers = ['Latent', 'Nearest', 'Bilinear', 'Bicubic'];

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-1">
                {isCreating ? 'Create New Preset' : `Edit Preset: ${preset?.name}`}
              </h2>
              <p className="text-white text-opacity-90">
                Configure your generation preset settings
              </p>
            </div>
            <button
              onClick={onCancel}
              className="text-white hover:text-gray-200 text-3xl font-bold w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white hover:bg-opacity-20 transition-colors"
            >
              ×
            </button>
          </div>
        </div>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <div className="bg-red-50 border-b border-red-200 p-4">
            <div className="flex items-start space-x-2">
              <span className="text-red-600 text-xl">⚠️</span>
              <div className="flex-1">
                <h3 className="font-semibold text-red-900 mb-1">Validation Errors</h3>
                <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex space-x-1 p-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setCurrentTab(tab.id)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2 ${
                  currentTab === tab.id
                    ? 'bg-white text-purple-600 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {currentTab === 'basic' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Preset Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., My Custom Anime Style"
                  disabled={!isCreating}
                />
                {!isCreating && (
                  <p className="text-xs text-gray-500 mt-1">Preset name cannot be changed after creation</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows="3"
                  placeholder="Describe what this preset is for..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Priority (1-10)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={formData.priority}
                  onChange={(e) => handleInputChange('priority', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-gray-500 mt-1">Higher priority presets are matched first</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tags
                </label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Add a tag..."
                  />
                  <button
                    onClick={addTag}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm flex items-center space-x-2"
                    >
                      <span>{tag}</span>
                      <button
                        onClick={() => removeTag(tag)}
                        className="text-purple-900 hover:text-purple-700 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Trigger Words
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Words that will automatically select this preset
                </p>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={triggerInput}
                    onChange={(e) => setTriggerInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTrigger())}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Add a trigger word..."
                  />
                  <button
                    onClick={addTrigger}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.triggers.map((trigger, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm flex items-center space-x-2"
                    >
                      <span>{trigger}</span>
                      <button
                        onClick={() => removeTrigger(trigger)}
                        className="text-blue-900 hover:text-blue-700 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentTab === 'model' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Checkpoint Model *
                </label>
                <input
                  type="text"
                  value={formData.model.checkpoint}
                  onChange={(e) => handleNestedChange('model', 'checkpoint', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., sdxl_base.safetensors"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Alternative Models
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Fallback models if the primary checkpoint is not available
                </p>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={alternativeInput}
                    onChange={(e) => setAlternativeInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAlternative())}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Alternative model filename..."
                  />
                  <button
                    onClick={addAlternative}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-2">
                  {formData.model.alternatives.map((alt, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between px-3 py-2 bg-gray-100 rounded-lg"
                    >
                      <span className="text-sm text-gray-700">{alt}</span>
                      <button
                        onClick={() => removeAlternative(alt)}
                        className="text-red-600 hover:text-red-700 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  VAE Model
                </label>
                <input
                  type="text"
                  value={formData.model.vae}
                  onChange={(e) => handleNestedChange('model', 'vae', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., vae-ft-mse-840000-ema-pruned.safetensors (optional)"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  LoRA Models
                </label>
                <div className="space-y-2 mb-2">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={loraInput.name}
                      onChange={(e) => setLoraInput({ ...loraInput, name: e.target.value })}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="LoRA name..."
                    />
                    <input
                      type="number"
                      min="0"
                      max="2"
                      step="0.1"
                      value={loraInput.weight}
                      onChange={(e) => setLoraInput({ ...loraInput, weight: parseFloat(e.target.value) })}
                      className="w-24 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Weight"
                    />
                    <button
                      onClick={addLora}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {formData.loras.map((lora, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between px-3 py-2 bg-gray-100 rounded-lg"
                    >
                      <div className="flex-1">
                        <span className="text-sm font-medium text-gray-700">{lora.name}</span>
                        <span className="text-xs text-gray-500 ml-2">Weight: {lora.weight}</span>
                      </div>
                      <button
                        onClick={() => removeLora(index)}
                        className="text-red-600 hover:text-red-700 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentTab === 'generation' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Sampler *
                  </label>
                  <select
                    value={formData.sampler}
                    onChange={(e) => handleInputChange('sampler', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {samplers.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Scheduler *
                  </label>
                  <select
                    value={formData.scheduler}
                    onChange={(e) => handleInputChange('scheduler', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {schedulers.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    CFG Scale *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    step="0.5"
                    value={formData.cfg}
                    onChange={(e) => handleInputChange('cfg', parseFloat(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Steps *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="150"
                    value={formData.steps}
                    onChange={(e) => handleInputChange('steps', parseInt(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Width *
                  </label>
                  <input
                    type="number"
                    min="64"
                    max="2048"
                    step="64"
                    value={formData.resolution.width}
                    onChange={(e) => handleNestedChange('resolution', 'width', parseInt(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Height *
                  </label>
                  <input
                    type="number"
                    min="64"
                    max="2048"
                    step="64"
                    value={formData.resolution.height}
                    onChange={(e) => handleNestedChange('resolution', 'height', parseInt(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Negative Prompt
                </label>
                <textarea
                  value={formData.negativePrompt}
                  onChange={(e) => handleInputChange('negativePrompt', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows="3"
                  placeholder="Things to avoid in generation..."
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="enhancePrompt"
                  checked={formData.enhancePrompt}
                  onChange={(e) => handleInputChange('enhancePrompt', e.target.checked)}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <label htmlFor="enhancePrompt" className="text-sm font-medium text-gray-700">
                  Enhance prompt with LLM
                </label>
              </div>
            </div>
          )}

          {currentTab === 'advanced' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="hiresfix"
                  checked={formData.hiresfix}
                  onChange={(e) => handleInputChange('hiresfix', e.target.checked)}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <label htmlFor="hiresfix" className="text-sm font-semibold text-gray-700">
                  Enable HiresFix (High-Resolution Fix)
                </label>
              </div>

              {formData.hiresfix && (
                <div className="pl-6 space-y-4 border-l-2 border-purple-200">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Upscaler
                    </label>
                    <select
                      value={formData.hiresfixOptions.upscaler}
                      onChange={(e) => handleNestedChange('hiresfixOptions', 'upscaler', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {upscalers.map(u => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Upscale By
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="4"
                        step="0.1"
                        value={formData.hiresfixOptions.upscaleBy}
                        onChange={(e) => handleNestedChange('hiresfixOptions', 'upscaleBy', parseFloat(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Denoising Strength
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.05"
                        value={formData.hiresfixOptions.denoisingStrength}
                        onChange={(e) => handleNestedChange('hiresfixOptions', 'denoisingStrength', parseFloat(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      HiresFix Steps
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="150"
                      value={formData.hiresfixOptions.steps}
                      onChange={(e) => handleNestedChange('hiresfixOptions', 'steps', parseInt(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-2">💡 Tips</h4>
                <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                  <li>HiresFix improves image quality by upscaling and refining</li>
                  <li>Higher denoising strength = more changes in upscaled image</li>
                  <li>Latent upscaler is fastest, other methods may be higher quality</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
          <button
            onClick={onCancel}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : (isCreating ? 'Create Preset' : 'Save Changes')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PresetEditor;

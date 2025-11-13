import React, { useState, useEffect } from 'react';
import ModelDashboard from './ModelDashboard';
import APIModelsShowcase from './APIModelsShowcase';
import api from '../services/api';

/**
 * Settings Page Component
 * Unified settings interface for theme, API keys, preferences, and model management
 */
function SettingsPage({ onClose, theme, setTheme }) {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    autoSave: true,
    showTutorials: true,
    enableTelemetry: false,
    maxConcurrentExecutions: 1,
    autoCleanup: true,
    privacyMode: 'offline'
  });
  const [apiKeys, setApiKeys] = useState({
    openai: '',
    gemini: '',
    claude: '',
    cohere: '',
    stabilityai: '',
    ollama: ''
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const tabs = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'appearance', label: 'Appearance', icon: '🎨' },
    { id: 'api-keys', label: 'API Keys', icon: '🔑' },
    { id: 'api-models', label: 'API Models', icon: '🌟' },
    { id: 'models', label: 'Local Models', icon: '🤖' },
    { id: 'privacy', label: 'Privacy', icon: '🔒' },
    { id: 'advanced', label: 'Advanced', icon: '🔧' }
  ];

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      if (window.electron && window.electron.ipcRenderer) {
        const loadedSettings = await window.electron.ipcRenderer.invoke('get-settings');
        if (loadedSettings) {
          setSettings(prev => ({ ...prev, ...loadedSettings }));
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('save-settings', settings);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveAPIKey = async (provider, key) => {
    try {
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('save-api-key', { provider, key });
      }
      setApiKeys(prev => ({ ...prev, [provider]: key }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save API key:', error);
    }
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Settings</h2>
            <p className="text-white text-opacity-90 mt-1">Configure PromptForge</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
            title="Close Settings"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-64 bg-gray-50 border-r border-gray-200 overflow-y-auto">
            <nav className="p-4 space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors flex items-center space-x-3 ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span className="text-xl">{tab.icon}</span>
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8">
            {activeTab === 'general' && (
              <GeneralSettings settings={settings} updateSetting={updateSetting} />
            )}
            {activeTab === 'appearance' && (
              <AppearanceSettings theme={theme} setTheme={setTheme} />
            )}
            {activeTab === 'api-keys' && (
              <APIKeysSettings apiKeys={apiKeys} saveAPIKey={saveAPIKey} />
            )}
            {activeTab === 'api-models' && (
              <APIModelsShowcase />
            )}
            {activeTab === 'models' && (
              <ModelDashboard />
            )}
            {activeTab === 'privacy' && (
              <PrivacySettings settings={settings} updateSetting={updateSetting} />
            )}
            {activeTab === 'advanced' && (
              <AdvancedSettings settings={settings} updateSetting={updateSetting} />
            )}
          </div>
        </div>

        {/* Footer */}
        {activeTab !== 'models' && (
          <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
            <div>
              {saved && (
                <span className="text-green-600 font-medium">✓ Settings saved</span>
              )}
            </div>
            <div className="flex space-x-3">
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Close
              </button>
              <button
                onClick={saveSettings}
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// General Settings Tab
function GeneralSettings({ settings, updateSetting }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">General Settings</h3>
        <p className="text-gray-600 mb-6">Configure basic application behavior</p>
      </div>

      <SettingToggle
        label="Auto-save workflows"
        description="Automatically save your work as you go"
        checked={settings.autoSave}
        onChange={(checked) => updateSetting('autoSave', checked)}
      />

      <SettingToggle
        label="Show tutorials"
        description="Display helpful tutorials and tips for new features"
        checked={settings.showTutorials}
        onChange={(checked) => updateSetting('showTutorials', checked)}
      />

      <SettingToggle
        label="Auto-cleanup"
        description="Automatically clean up temporary files and cache"
        checked={settings.autoCleanup}
        onChange={(checked) => updateSetting('autoCleanup', checked)}
      />

      <div className="border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Max Concurrent Executions
        </label>
        <p className="text-sm text-gray-600 mb-3">
          Maximum number of workflows that can run simultaneously
        </p>
        <input
          type="number"
          min="1"
          max="10"
          value={settings.maxConcurrentExecutions}
          onChange={(e) => updateSetting('maxConcurrentExecutions', parseInt(e.target.value))}
          className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
    </div>
  );
}

// Appearance Settings Tab
function AppearanceSettings({ theme, setTheme }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Appearance</h3>
        <p className="text-gray-600 mb-6">Customize the look and feel</p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-900 mb-3">
          Theme
        </label>
        <div className="grid grid-cols-3 gap-4">
          <ThemeOption
            theme="light"
            label="Light"
            icon="☀️"
            selected={theme === 'light'}
            onSelect={() => setTheme('light')}
          />
          <ThemeOption
            theme="dark"
            label="Dark"
            icon="🌙"
            selected={theme === 'dark'}
            onSelect={() => setTheme('dark')}
          />
          <ThemeOption
            theme="auto"
            label="Auto"
            icon="🔄"
            selected={theme === 'auto'}
            onSelect={() => setTheme('auto')}
          />
        </div>
      </div>

      <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
        <p className="text-sm text-green-700">
          <strong>✓ Live Preview:</strong> Theme changes apply immediately! No restart needed.
        </p>
      </div>
    </div>
  );
}

// API Keys Settings Tab
function APIKeysSettings({ apiKeys, saveAPIKey }) {
  const providers = [
    { id: 'openai', name: 'OpenAI', description: 'GPT-5, GPT-4.1, O1, GPT-4o, DALL-E 3, Whisper' },
    { id: 'gemini', name: 'Google Gemini', description: 'Gemini 2.5 Pro/Flash (100K+ context)' },
    { id: 'claude', name: 'Anthropic Claude', description: 'Claude 3.5 Sonnet/Haiku, Claude 3 (200K context)' },
    { id: 'cohere', name: 'Cohere', description: 'Command A (256K context), Command R+' },
    { id: 'stabilityai', name: 'Stability AI', description: 'SDXL, SDXL Turbo, SD 3.5' },
    { id: 'ollama', name: 'Ollama Cloud', description: 'Use Ollama cloud-hosted models with API key or CLI sign-in' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">API Keys</h3>
        <p className="text-gray-600 mb-6">Configure API keys for cloud services</p>
      </div>

      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded mb-6">
        <p className="text-sm text-blue-700">
          <strong>Security:</strong> API keys are stored securely in your system's keychain and never sent to our servers.
        </p>
      </div>

      <div className="space-y-4">
        {providers.map(provider => (
          <APIKeyInput
            key={provider.id}
            provider={provider}
            value={apiKeys[provider.id]}
            onSave={(key) => saveAPIKey(provider.id, key)}
          />
        ))}
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h4 className="font-semibold text-gray-900 mb-3">How to get API keys:</h4>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• <strong>OpenAI:</strong> Visit <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">platform.openai.com/api-keys</a></li>
          <li>• <strong>Google Gemini:</strong> Visit <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">makersuite.google.com/app/apikey</a></li>
          <li>• <strong>Anthropic Claude:</strong> Visit <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">console.anthropic.com/settings/keys</a></li>
          <li>• <strong>Cohere:</strong> Visit <a href="https://dashboard.cohere.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">dashboard.cohere.com/api-keys</a></li>
          <li>• <strong>Stability AI:</strong> Visit <a href="https://platform.stability.ai/account/keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">platform.stability.ai/account/keys</a></li>
          <li>• <strong>Ollama Cloud:</strong> Create an API key in your Ollama account and set it as <code>OLLAMA_API_KEY</code> or paste it above. You can also sign in via CLI (<code>ollama signin</code>). See <a href="https://docs.ollama.com/cloud" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Ollama Cloud docs</a>.</li>
        </ul>
      </div>
    </div>
  );
}

// Privacy Settings Tab
function PrivacySettings({ settings, updateSetting }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Privacy & Data</h3>
        <p className="text-gray-600 mb-6">Control your data and privacy settings</p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-900 mb-3">
          Privacy Mode
        </label>
        <div className="space-y-2">
          <PrivacyOption
            value="offline"
            label="Offline Mode"
            description="No data sent to external services (local only)"
            selected={settings.privacyMode === 'offline'}
            onSelect={() => updateSetting('privacyMode', 'offline')}
          />
          <PrivacyOption
            value="minimal"
            label="Minimal"
            description="Only essential data for API calls"
            selected={settings.privacyMode === 'minimal'}
            onSelect={() => updateSetting('privacyMode', 'minimal')}
          />
          <PrivacyOption
            value="standard"
            label="Standard"
            description="Normal usage with optional analytics"
            selected={settings.privacyMode === 'standard'}
            onSelect={() => updateSetting('privacyMode', 'standard')}
          />
        </div>
      </div>

      <SettingToggle
        label="Anonymous usage statistics"
        description="Help improve PromptForge by sharing anonymous usage data"
        checked={settings.enableTelemetry}
        onChange={(checked) => updateSetting('enableTelemetry', checked)}
      />

      <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
        <p className="text-sm text-green-700">
          <strong>Your Privacy Matters:</strong> We never collect personal information, prompts, or generated content. All data stays on your device unless you explicitly use cloud services.
        </p>
      </div>
    </div>
  );
}

// Advanced Settings Tab
function AdvancedSettings({ settings, updateSetting }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Advanced Settings</h3>
        <p className="text-gray-600 mb-6">Advanced configuration options</p>
      </div>

      <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded mb-6">
        <p className="text-sm text-yellow-700">
          <strong>Warning:</strong> Changing these settings may affect application performance or stability.
        </p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Python Path
        </label>
        <p className="text-sm text-gray-600 mb-3">
          Path to Python executable (leave empty for auto-detection)
        </p>
        <input
          type="text"
          placeholder="python or /path/to/python"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Model Cache Directory
        </label>
        <p className="text-sm text-gray-600 mb-3">
          Where downloaded models are stored
        </p>
        <div className="flex space-x-2">
          <input
            type="text"
            placeholder="Default: ~/.cache/promptforge"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors">
            Browse
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <button className="w-full px-4 py-3 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors text-left">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Clear Cache</div>
              <div className="text-sm text-red-600">Remove all cached data and temporary files</div>
            </div>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
        </button>

        <button className="w-full px-4 py-3 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors text-left">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Reset to Defaults</div>
              <div className="text-sm text-red-600">Reset all settings to default values</div>
            </div>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
        </button>
      </div>
    </div>
  );
}

// Helper Components

function SettingToggle({ label, description, checked, onChange }) {
  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <label className="block text-sm font-semibold text-gray-900 mb-1">
            {label}
          </label>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
        <button
          onClick={() => onChange(!checked)}
          className={`ml-4 relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
            checked ? 'bg-blue-600' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              checked ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
}

function ThemeOption({ theme, label, icon, selected, onSelect }) {
  return (
    <button
      onClick={onSelect}
      className={`p-4 border-2 rounded-lg transition-all ${
        selected
          ? 'border-blue-600 bg-blue-50'
          : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="text-3xl mb-2">{icon}</div>
      <div className="font-semibold text-gray-900">{label}</div>
    </button>
  );
}

function APIKeyInput({ provider, value, onSave }) {
  const [key, setKey] = useState(value || '');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(key);
    setSaving(false);
  };

  const handleOllamaSignin = async () => {
    try {
      setSaving(true);
      await api.ollamaSignin();
    } catch (e) {
      console.error('Ollama sign-in failed:', e);
      alert('Ollama sign-in failed. Please try from a terminal with "ollama signin".');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-semibold text-gray-900">{provider.name}</h4>
          <p className="text-sm text-gray-600">{provider.description}</p>
        </div>
        <span className={`px-2 py-1 text-xs rounded ${
          key ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {key ? 'Configured' : 'Not Set'}
        </span>
      </div>
      <div className="flex space-x-2">
        <input
          type={show ? 'text' : 'password'}
          className="flex-1 border border-gray-300 rounded px-3 py-2"
          placeholder={`Enter ${provider.name} API key`}
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <button
          onClick={() => setShow(!show)}
          className="px-3 py-2 border rounded"
          title={show ? 'Hide' : 'Show'}
        >
          {show ? '🙈' : '👁️'}
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-3 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
        {provider.id === 'ollama' && (
          <button
            onClick={handleOllamaSignin}
            disabled={saving}
            className="px-3 py-2 border rounded"
            title="Sign in via Ollama CLI"
          >
            ☁️ Sign in
          </button>
        )}
      </div>
    </div>
  );
}

function PrivacyOption({ value, label, description, selected, onSelect }) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-3 border-2 rounded-lg transition-all ${
        selected
          ? 'border-blue-600 bg-blue-50'
          : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-center">
        <div className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
          selected ? 'border-blue-600' : 'border-gray-300'
        }`}>
          {selected && <div className="w-2 h-2 rounded-full bg-blue-600" />}
        </div>
        <div className="flex-1">
          <div className="font-semibold text-gray-900">{label}</div>
          <div className="text-sm text-gray-600">{description}</div>
        </div>
      </div>
    </button>
  );
}

export default SettingsPage;

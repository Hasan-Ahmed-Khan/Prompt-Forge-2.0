import React, { useState, useEffect } from 'react';

/**
 * Setup Wizard Component
 * First-run experience with hardware detection and model discovery
 */
function SetupWizard({ onComplete, onSkip }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [setupData, setSetupData] = useState({
    hardwareDetected: false,
    modelsDiscovered: false,
    modeSelected: null,
    preferences: {}
  });
  const [loading, setLoading] = useState(false);
  const [hardwareInfo, setHardwareInfo] = useState(null);
  const [discoveredModels, setDiscoveredModels] = useState([]);

  const steps = [
    { id: 'welcome', title: 'Welcome to PromptForge', component: WelcomeStep },
    { id: 'hardware', title: 'Hardware Detection', component: HardwareStep },
    { id: 'models', title: 'Model Discovery', component: ModelsStep },
    { id: 'mode', title: 'Choose Your Mode', component: ModeStep },
    { id: 'preferences', title: 'Preferences', component: PreferencesStep },
    { id: 'complete', title: 'Setup Complete', component: CompleteStep }
  ];

  const currentStepData = steps[currentStep];
  const StepComponent = currentStepData.component;

  const handleNext = async () => {
    if (currentStep === steps.length - 1) {
      await completeSetup();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
  };

  const completeSetup = async () => {
    console.log('Completing setup with data:', setupData);
    try {
      // Save setup completion status
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('save-setup-status', {
          completed: true,
          timestamp: new Date().toISOString(),
          ...setupData
        });
      }

      if (onComplete) {
        onComplete({
          completed: true,
          timestamp: new Date().toISOString(),
          ...setupData
        });
      }
    } catch (error) {
      console.error('Failed to complete setup:', error);
      // Still call onComplete even if save fails
      if (onComplete) {
        onComplete({
          completed: true,
          timestamp: new Date().toISOString(),
          ...setupData
        });
      }
    }
  };

  const updateSetupData = (key, value) => {
    setSetupData(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-900 bg-opacity-95 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <h2 className="text-3xl font-bold mb-2">{currentStepData.title}</h2>
          <div className="flex items-center space-x-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`h-2 flex-1 rounded-full transition-all ${
                  index <= currentStep ? 'bg-white' : 'bg-white bg-opacity-30'
                }`}
              />
            ))}
          </div>
          <p className="text-sm mt-2 text-white text-opacity-90">
            Step {currentStep + 1} of {steps.length}
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <StepComponent
            setupData={setupData}
            updateSetupData={updateSetupData}
            loading={loading}
            setLoading={setLoading}
            hardwareInfo={hardwareInfo}
            setHardwareInfo={setHardwareInfo}
            discoveredModels={discoveredModels}
            setDiscoveredModels={setDiscoveredModels}
          />
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 flex items-center justify-between bg-gray-50">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
              currentStep === 0
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Previous
          </button>

          <button
            onClick={handleSkip}
            className="text-gray-500 hover:text-gray-700 text-sm font-medium"
          >
            Skip Setup
          </button>

          <button
            onClick={handleNext}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Processing...' : currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Welcome Step
 */
function WelcomeStep() {
  return (
    <div className="text-center space-y-6">
      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>

      <h3 className="text-2xl font-bold text-gray-900">
        Welcome to PromptForge
      </h3>

      <p className="text-lg text-gray-600 max-w-2xl mx-auto">
        Your comprehensive AI content generation platform with ComfyUI-compatible workflow editor.
        Let's get you set up in just a few steps.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <FeatureCard
          icon="🎨"
          title="Simple Mode"
          description="One prompt in, magic out. Perfect for quick generations."
        />
        <FeatureCard
          icon="⚡"
          title="Advanced Mode"
          description="Full ComfyUI-compatible workflow editor for power users."
        />
        <FeatureCard
          icon="🚀"
          title="Universal Support"
          description="Works with any model - local or API-based."
        />
      </div>
    </div>
  );
}

/**
 * Hardware Detection Step
 */
function HardwareStep({ setupData, updateSetupData, loading, setLoading, hardwareInfo, setHardwareInfo }) {
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (!hardwareInfo) {
      detectHardware();
    }
  }, []);

  const detectHardware = async () => {
    setDetecting(true);
    setLoading(true);

    try {
      if (!window.electron || !window.electron.ipcRenderer) {
        throw new Error('Electron IPC not available');
      }
      const info = await window.electron.ipcRenderer.invoke('detect-hardware');
      setHardwareInfo(info);
      updateSetupData('hardwareDetected', true);
      updateSetupData('hardwareInfo', info);
    } catch (error) {
      console.error('Hardware detection failed:', error);
      // Provide fallback hardware info
      const fallbackInfo = {
        gpu: { name: 'Unknown', vram: 0, detected: false, cuda: false, rocm: false, driver: 'N/A' },
        cpu: { model: 'Unknown', cores: 0, threads: 0, speed: 0 },
        memory: { total: 0, free: 0, used: 0 },
        platform: { os: 'Unknown', arch: 'Unknown', release: 'N/A' }
      };
      setHardwareInfo(fallbackInfo);
      updateSetupData('hardwareDetected', false);
      updateSetupData('hardwareInfo', fallbackInfo);
    } finally {
      setDetecting(false);
      setLoading(false);
    }
  };

  if (detecting || !hardwareInfo) {
    return (
      <div className="text-center space-y-6">
        <div className="w-16 h-16 mx-auto border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <h3 className="text-xl font-semibold text-gray-900">Detecting Hardware...</h3>
        <p className="text-gray-600">Please wait while we scan your system</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Hardware Detected</h3>
        <p className="text-gray-600">Here's what we found on your system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GPU Info */}
        <HardwareCard
          title="Graphics Card"
          icon="🎮"
          data={[
            { label: 'Name', value: hardwareInfo.gpu.name },
            { label: 'VRAM', value: `${(hardwareInfo.gpu.vram / 1024).toFixed(1)} GB` },
            { label: 'Driver', value: hardwareInfo.gpu.driver },
            { label: 'CUDA', value: hardwareInfo.gpu.cuda ? 'Supported' : 'Not Available' }
          ]}
          status={hardwareInfo.gpu.detected ? 'success' : 'warning'}
        />

        {/* CPU Info */}
        <HardwareCard
          title="Processor"
          icon="⚙️"
          data={[
            { label: 'Model', value: hardwareInfo.cpu.model },
            { label: 'Cores', value: `${hardwareInfo.cpu.cores} cores` },
            { label: 'Threads', value: `${hardwareInfo.cpu.threads} threads` },
            { label: 'Speed', value: `${hardwareInfo.cpu.speed} GHz` }
          ]}
          status="success"
        />

        {/* Memory Info */}
        <HardwareCard
          title="System Memory"
          icon="💾"
          data={[
            { label: 'Total RAM', value: `${(hardwareInfo.memory.total / 1024 / 1024 / 1024).toFixed(1)} GB` },
            { label: 'Available', value: `${(hardwareInfo.memory.free / 1024 / 1024 / 1024).toFixed(1)} GB` },
            { label: 'Used', value: `${(hardwareInfo.memory.used / 1024 / 1024 / 1024).toFixed(1)} GB` }
          ]}
          status="success"
        />

        {/* Platform Info */}
        <HardwareCard
          title="System"
          icon="💻"
          data={[
            { label: 'Platform', value: hardwareInfo.platform.os },
            { label: 'Architecture', value: hardwareInfo.platform.arch },
            { label: 'Version', value: hardwareInfo.platform.release }
          ]}
          status="success"
        />
      </div>

      {!hardwareInfo.gpu.cuda && !hardwareInfo.gpu.rocm && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                <strong>No GPU acceleration detected.</strong> You can still use PromptForge with CPU processing or cloud GPU services.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Models Discovery Step
 */
function ModelsStep({ setupData, updateSetupData, loading, setLoading, discoveredModels, setDiscoveredModels }) {
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (discoveredModels.length === 0) {
      scanModels();
    }
  }, []);

  const scanModels = async () => {
    setScanning(true);
    setLoading(true);

    try {
      if (!window.electron || !window.electron.ipcRenderer) {
        throw new Error('Electron IPC not available');
      }
      const models = await window.electron.ipcRenderer.invoke('modelManager:scanModels');
      setDiscoveredModels(models || []);
      updateSetupData('modelsDiscovered', true);
      updateSetupData('discoveredModels', models || []);
    } catch (error) {
      console.error('Model scanning failed:', error);
      setDiscoveredModels([]);
      updateSetupData('modelsDiscovered', false);
      updateSetupData('discoveredModels', []);
    } finally {
      setScanning(false);
      setLoading(false);
    }
  };

  if (scanning) {
    return (
      <div className="text-center space-y-6">
        <div className="w-16 h-16 mx-auto border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <h3 className="text-xl font-semibold text-gray-900">Scanning for Models...</h3>
        <p className="text-gray-600">Searching common model directories</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">
          {discoveredModels.length > 0 ? 'Models Found' : 'No Models Found'}
        </h3>
        <p className="text-gray-600">
          {discoveredModels.length > 0
            ? `We found ${discoveredModels.length} model(s) on your system`
            : "Don't worry, you can download models later"}
        </p>
      </div>

      {discoveredModels.length > 0 ? (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {discoveredModels.map((model, index) => (
            <ModelCard key={index} model={model} />
          ))}
        </div>
      ) : (
        <div className="text-center space-y-6 py-8">
          <div className="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Models Detected</h4>
            <p className="text-gray-600 mb-4">
              You can download models from Hugging Face or use API-based models
            </p>
            <button
              onClick={scanModels}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Scan Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Mode Selection Step
 */
function ModeStep({ setupData, updateSetupData }) {
  const [selectedMode, setSelectedMode] = useState(setupData.modeSelected || null);

  const handleModeSelect = (mode) => {
    setSelectedMode(mode);
    updateSetupData('modeSelected', mode);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Starting Mode</h3>
        <p className="text-gray-600">You can always switch between modes later</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ModeCard
          mode="simple"
          title="Simple Mode"
          description="Perfect for quick generations. Just enter a prompt and let PromptForge handle the rest."
          icon="✨"
          features={[
            'One-prompt generation',
            'Automatic model selection',
            'Style presets',
            'Batch generation',
            'Result gallery'
          ]}
          selected={selectedMode === 'simple'}
          onSelect={() => handleModeSelect('simple')}
        />

        <ModeCard
          mode="advanced"
          title="Advanced Mode"
          description="Full control with ComfyUI-compatible workflow editor. Build complex generation pipelines."
          icon="⚡"
          features={[
            'Visual workflow editor',
            'Custom node graphs',
            'LoRA & ControlNet support',
            'Workflow templates',
            'Advanced debugging'
          ]}
          selected={selectedMode === 'advanced'}
          onSelect={() => handleModeSelect('advanced')}
        />
      </div>
    </div>
  );
}

/**
 * Preferences Step
 */
function PreferencesStep({ setupData, updateSetupData }) {
  const [preferences, setPreferences] = useState(setupData.preferences || {
    autoSave: true,
    showTutorials: true,
    enableTelemetry: false,
    theme: 'dark'
  });

  const updatePreference = (key, value) => {
    const newPreferences = { ...preferences, [key]: value };
    setPreferences(newPreferences);
    updateSetupData('preferences', newPreferences);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Customize Your Experience</h3>
        <p className="text-gray-600">Set your preferences (you can change these later)</p>
      </div>

      <div className="space-y-4">
        <PreferenceToggle
          label="Auto-save workflows"
          description="Automatically save your work as you go"
          checked={preferences.autoSave}
          onChange={(checked) => updatePreference('autoSave', checked)}
        />

        <PreferenceToggle
          label="Show tutorials"
          description="Display helpful tutorials and tips for new features"
          checked={preferences.showTutorials}
          onChange={(checked) => updatePreference('showTutorials', checked)}
        />

        <PreferenceToggle
          label="Anonymous usage statistics"
          description="Help improve PromptForge by sharing anonymous usage data"
          checked={preferences.enableTelemetry}
          onChange={(checked) => updatePreference('enableTelemetry', checked)}
        />

        <div className="border border-gray-200 rounded-lg p-4">
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Theme
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => updatePreference('theme', 'light')}
              className={`p-4 border-2 rounded-lg transition-all ${
                preferences.theme === 'light'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-2xl mb-2">☀️</div>
              <div className="font-semibold">Light</div>
            </button>
            <button
              onClick={() => updatePreference('theme', 'dark')}
              className={`p-4 border-2 rounded-lg transition-all ${
                preferences.theme === 'dark'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-2xl mb-2">🌙</div>
              <div className="font-semibold">Dark</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Complete Step
 */
function CompleteStep({ setupData }) {
  return (
    <div className="text-center space-y-6">
      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center">
        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h3 className="text-2xl font-bold text-gray-900">
        You're All Set!
      </h3>

      <p className="text-lg text-gray-600 max-w-2xl mx-auto">
        PromptForge is ready to use. {setupData.modeSelected === 'simple' ? 'Start with a simple prompt' : 'Create your first workflow'} and let the magic begin!
      </p>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-left max-w-2xl mx-auto">
        <h4 className="font-semibold text-blue-900 mb-3">Quick Tips:</h4>
        <ul className="space-y-2 text-sm text-blue-800">
          <li className="flex items-start">
            <span className="mr-2">💡</span>
            <span>Press <kbd className="px-2 py-1 bg-white rounded text-xs">Ctrl+K</kbd> to quickly switch between modes</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">📚</span>
            <span>Check out the example workflows in the gallery to get started</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">❓</span>
            <span>Click the help icon anytime for contextual assistance</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">⚙️</span>
            <span>Visit Settings to customize your experience further</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

// Helper Components

function FeatureCard({ icon, title, description }) {
  return (
    <div className="bg-gray-50 rounded-lg p-6 text-center">
      <div className="text-4xl mb-3">{icon}</div>
      <h4 className="font-semibold text-gray-900 mb-2">{title}</h4>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}

function HardwareCard({ title, icon, data, status }) {
  const statusColors = {
    success: 'border-green-500 bg-green-50',
    warning: 'border-yellow-500 bg-yellow-50',
    error: 'border-red-500 bg-red-50'
  };

  return (
    <div className={`border-2 rounded-lg p-4 ${statusColors[status] || statusColors.success}`}>
      <div className="flex items-center mb-3">
        <span className="text-2xl mr-2">{icon}</span>
        <h4 className="font-semibold text-gray-900">{title}</h4>
      </div>
      <div className="space-y-2">
        {data.map((item, index) => (
          <div key={index} className="flex justify-between text-sm">
            <span className="text-gray-600">{item.label}:</span>
            <span className="font-medium text-gray-900">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ModelCard({ model }) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-blue-500 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1">{model.name}</h4>
          <p className="text-sm text-gray-600 mb-2">{model.path}</p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">{model.type}</span>
            <span>{model.format}</span>
            <span>{(model.size / 1024 / 1024 / 1024).toFixed(2)} GB</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModeCard({ mode, title, description, icon, features, selected, onSelect }) {
  return (
    <button
      onClick={onSelect}
      className={`text-left border-2 rounded-lg p-6 transition-all ${
        selected
          ? 'border-blue-600 bg-blue-50 shadow-lg'
          : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
      }`}
    >
      <div className="text-4xl mb-3">{icon}</div>
      <h4 className="text-xl font-bold text-gray-900 mb-2">{title}</h4>
      <p className="text-gray-600 mb-4">{description}</p>
      <ul className="space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center text-sm text-gray-700">
            <svg className="w-4 h-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            {feature}
          </li>
        ))}
      </ul>
    </button>
  );
}

function PreferenceToggle({ label, description, checked, onChange }) {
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

export default SetupWizard;

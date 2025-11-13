import React, { useState } from 'react';
import { allTutorials, getTutorialById } from '../data/tutorials';
import TutorialOverlay from './TutorialOverlay';
import WorkflowGallery from './WorkflowGallery';

/**
 * Help Center Component
 * Central hub for tutorials, documentation, and help resources
 */
function HelpCenter({ onClose, currentMode = 'simple' }) {
  const [activeTab, setActiveTab] = useState('tutorials');
  const [activeTutorial, setActiveTutorial] = useState(null);
  const [showWorkflowGallery, setShowWorkflowGallery] = useState(false);

  const tutorials = allTutorials;

  const handleStartTutorial = (tutorialId) => {
    const tutorial = getTutorialById(tutorialId);
    if (tutorial) {
      setActiveTutorial(tutorial);
      if (onClose) {
        onClose();
      }
    }
  };

  const handleCompleteTutorial = (tutorialId) => {
    setActiveTutorial(null);
    // Save completion status
    localStorage.setItem(`tutorial-${tutorialId}-completed`, 'true');
  };

  const handleSkipTutorial = () => {
    setActiveTutorial(null);
  };

  const isTutorialCompleted = (tutorialId) => {
    return localStorage.getItem(`tutorial-${tutorialId}-completed`) === 'true';
  };

  const renderTutorials = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Interactive Tutorials</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tutorials.map(tutorial => (
          <div
            key={tutorial.id}
            className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-bold text-lg">{tutorial.title}</h4>
              {isTutorialCompleted(tutorial.id) && (
                <span className="text-green-600 text-xl">✓</span>
              )}
            </div>
            
            <p className="text-gray-600 text-sm mb-3">{tutorial.description}</p>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {tutorial.steps.length} steps
              </span>
              <button
                onClick={() => handleStartTutorial(tutorial.id)}
                className="px-4 py-2 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700 text-sm"
              >
                {isTutorialCompleted(tutorial.id) ? 'Restart' : 'Start Tutorial'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDocumentation = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold mb-4">Documentation</h3>
      
      {/* Quick Start */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-bold mb-2">Quick Start Guide</h4>
        <p className="text-gray-600 text-sm mb-3">
          Get up and running with PromptForge in minutes.
        </p>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
          <li>Install required models</li>
          <li>Configure your hardware settings</li>
          <li>Generate your first image</li>
          <li>Explore advanced features</li>
        </ul>
      </div>

      {/* Simple Mode */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-bold mb-2">Simple Mode</h4>
        <p className="text-gray-600 text-sm mb-3">
          Perfect for beginners. Just type what you want and let PromptForge handle the rest.
        </p>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
          <li>Writing effective prompts</li>
          <li>Using style presets</li>
          <li>Batch generation</li>
          <li>Creating variations</li>
        </ul>
      </div>

      {/* Advanced Mode */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-bold mb-2">Advanced Mode</h4>
        <p className="text-gray-600 text-sm mb-3">
          Full control with a visual workflow editor. ComfyUI compatible.
        </p>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
          <li>Understanding nodes and connections</li>
          <li>Building custom workflows</li>
          <li>Using LoRAs and ControlNets</li>
          <li>Workflow optimization</li>
        </ul>
      </div>

      {/* Model Management */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-bold mb-2">Model Management</h4>
        <p className="text-gray-600 text-sm mb-3">
          Download, organize, and manage AI models.
        </p>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
          <li>Downloading models from HuggingFace</li>
          <li>Installing from CivitAI</li>
          <li>Model compatibility</li>
          <li>Storage management</li>
        </ul>
      </div>

      {/* Troubleshooting */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-bold mb-2">Troubleshooting</h4>
        <p className="text-gray-600 text-sm mb-3">
          Common issues and how to solve them.
        </p>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
          <li>Out of memory errors</li>
          <li>Model loading failures</li>
          <li>Slow generation times</li>
          <li>Connection issues</li>
        </ul>
      </div>
    </div>
  );

  const renderExamples = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Example Workflows</h3>
      
      <p className="text-gray-600 mb-4">
        Browse pre-built workflows to learn advanced techniques and get inspired.
      </p>

      <button
        onClick={() => setShowWorkflowGallery(true)}
        className="w-full px-6 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 text-lg"
      >
        Open Workflow Gallery
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-bold mb-2">🎨 Basic Text-to-Image</h4>
          <p className="text-gray-600 text-sm">
            Simple workflow for generating images from text prompts.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-bold mb-2">🖼️ Image-to-Image</h4>
          <p className="text-gray-600 text-sm">
            Transform existing images with AI guidance.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-bold mb-2">🎭 ControlNet Pose</h4>
          <p className="text-gray-600 text-sm">
            Guide generation with pose references.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-bold mb-2">⬆️ Upscaling</h4>
          <p className="text-gray-600 text-sm">
            Enhance image resolution with AI upscaling.
          </p>
        </div>
      </div>
    </div>
  );

  const renderFAQ = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Frequently Asked Questions</h3>
      
      <div className="space-y-3">
        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            What hardware do I need?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            PromptForge works best with a dedicated GPU with at least 6GB VRAM. However, you can also use CPU processing (slower) or cloud GPU services.
          </p>
        </details>

        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            How do I download models?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            Go to the Model Dashboard and browse available models. Click the download button next to any model to install it. Models are automatically detected after download.
          </p>
        </details>

        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            Why is generation slow?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            Generation speed depends on your hardware, model size, and image resolution. Try using smaller models, reducing resolution, or enabling cloud GPU for faster results.
          </p>
        </details>

        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            Can I use my own models?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            Yes! Place your model files in the models directory and they will be automatically detected. Supported formats include .safetensors, .ckpt, and .pt files.
          </p>
        </details>

        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            What's the difference between Simple and Advanced mode?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            Simple Mode is designed for quick, easy generation with automatic settings. Advanced Mode gives you full control through a visual workflow editor, similar to ComfyUI.
          </p>
        </details>

        <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <summary className="font-semibold cursor-pointer">
            How do I report bugs or request features?
          </summary>
          <p className="text-gray-600 text-sm mt-2">
            Visit our GitHub repository to report issues or request features. You can also join our Discord community for support and discussions.
          </p>
        </details>
      </div>
    </div>
  );

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div>
              <h2 className="text-2xl font-bold">Help Center</h2>
              <p className="text-gray-600 mt-1">
                Tutorials, documentation, and support resources
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('tutorials')}
              className={`px-6 py-3 font-semibold ${
                activeTab === 'tutorials'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Tutorials
            </button>
            <button
              onClick={() => setActiveTab('documentation')}
              className={`px-6 py-3 font-semibold ${
                activeTab === 'documentation'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Documentation
            </button>
            <button
              onClick={() => setActiveTab('examples')}
              className={`px-6 py-3 font-semibold ${
                activeTab === 'examples'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Examples
            </button>
            <button
              onClick={() => setActiveTab('faq')}
              className={`px-6 py-3 font-semibold ${
                activeTab === 'faq'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              FAQ
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-6">
            {activeTab === 'tutorials' && renderTutorials()}
            {activeTab === 'documentation' && renderDocumentation()}
            {activeTab === 'examples' && renderExamples()}
            {activeTab === 'faq' && renderFAQ()}
          </div>
        </div>
      </div>

      {/* Tutorial overlay */}
      {activeTutorial && (
        <TutorialOverlay
          tutorial={activeTutorial}
          onComplete={handleCompleteTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {/* Workflow gallery */}
      {showWorkflowGallery && (
        <WorkflowGallery
          onClose={() => setShowWorkflowGallery(false)}
        />
      )}
    </>
  );
}

export default HelpCenter;

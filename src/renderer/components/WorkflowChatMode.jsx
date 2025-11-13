/**
 * Workflow Chat Mode Component
 * Adds workflow generation capability to the chat interface
 */

import React, { useState } from 'react';

function WorkflowChatMode({ 
  isActive, 
  currentModel, 
  onGenerateWorkflow, 
  onToggle 
}) {
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  // Load system prompt when mode is activated
  React.useEffect(() => {
    if (isActive && !systemPrompt) {
      loadSystemPrompt();
    }
  }, [isActive]);

  const loadSystemPrompt = async () => {
    try {
      const response = await window.electron.invoke('get-workflow-system-prompt');
      if (response.success) {
        setSystemPrompt(response.prompt);
      }
    } catch (error) {
      console.error('Failed to load system prompt:', error);
    }
  };

  const handleSaveSystemPrompt = async () => {
    setLoading(true);
    try {
      await window.electron.invoke('update-workflow-system-prompt', systemPrompt);
      alert('System prompt updated successfully!');
    } catch (error) {
      console.error('Failed to save system prompt:', error);
      alert('Failed to save system prompt');
    } finally {
      setLoading(false);
    }
  };

  if (!isActive) {
    return (
      <div className="p-3 bg-gray-800 border-t border-gray-700">
        <button
          onClick={onToggle}
          className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors flex items-center justify-center gap-2"
        >
          <span>🤖</span>
          <span>Enable Workflow Generation Mode</span>
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-700 bg-gradient-to-r from-purple-900 to-blue-900">
      {/* Mode Header */}
      <div className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🤖</span>
          <div>
            <div className="text-white font-medium">Workflow Generation Mode</div>
            <div className="text-xs text-gray-300">
              Using: {currentModel?.name || 'No model selected'}
            </div>
          </div>
        </div>
        <button
          onClick={onToggle}
          className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors"
        >
          Disable
        </button>
      </div>

      {/* Info Banner */}
      <div className="px-3 pb-3">
        <div className="p-3 bg-gray-800 bg-opacity-50 rounded text-sm text-gray-300">
          <div className="font-medium text-white mb-1">How it works:</div>
          <ul className="list-disc list-inside space-y-1">
            <li>Describe what you want to create in natural language</li>
            <li>AI will generate a complete ComfyUI workflow JSON</li>
            <li>AI will recommend the best model for your use case</li>
            <li>Click "Use Workflow" to load it into the editor</li>
          </ul>
        </div>
      </div>

      {/* System Prompt Editor */}
      <div className="px-3 pb-3">
        <button
          onClick={() => setShowSystemPrompt(!showSystemPrompt)}
          className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors"
        >
          <span>{showSystemPrompt ? '▼' : '▶'}</span>
          <span>System Prompt Configuration</span>
        </button>

        {showSystemPrompt && (
          <div className="mt-2 space-y-2">
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full h-64 px-3 py-2 bg-gray-900 text-white text-xs rounded border border-gray-600 focus:outline-none focus:border-purple-500 font-mono resize-none"
              placeholder="System prompt for workflow generation..."
            />
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400">
                This prompt guides the AI in generating workflows
              </span>
              <button
                onClick={handleSaveSystemPrompt}
                disabled={loading}
                className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Prompt'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Examples */}
      <div className="px-3 pb-3">
        <div className="text-xs text-gray-400 mb-2">Quick Examples:</div>
        <div className="flex flex-wrap gap-2">
          {[
            'Create a photorealistic portrait',
            'Generate anime character art',
            'Make a landscape painting',
            'Upscale an image 4x',
            'Apply ControlNet for pose',
          ].map((example, idx) => (
            <button
              key={idx}
              onClick={() => {
                // Trigger the example in the chat input
                const event = new CustomEvent('workflow-example', { detail: example });
                window.dispatchEvent(event);
              }}
              className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default WorkflowChatMode;

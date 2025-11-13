import React, { useState, useEffect } from 'react';

/**
 * AI Workflow Generator Component
 * Allows users to generate workflows from natural language prompts
 */
function AIWorkflowGenerator({ onWorkflowGenerated, onClose }) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  
  // LLM Configuration
  const [showConfig, setShowConfig] = useState(false);
  const [providers, setProviders] = useState([]);
  const [config, setConfig] = useState({
    provider: 'local',
    model: 'llama2',
    apiKey: '',
    temperature: 0.7,
  });

  // Scraper data
  const [scrapedData, setScrapedData] = useState({ workflows: [], models: [] });
  const [scraping, setScraping] = useState(false);

  useEffect(() => {
    loadProviders();
    loadScrapedData();
  }, []);

  const loadProviders = async () => {
    const response = await window.electron.invoke('get-llm-providers');
    if (response.success) {
      setProviders(response.providers);
    }
  };

  const loadScrapedData = async () => {
    const response = await window.electron.invoke('get-scraped-data');
    if (response.success) {
      setScrapedData(response.data);
    }
  };

  const handleScrape = async () => {
    setScraping(true);
    try {
      const workflowsResponse = await window.electron.invoke('scrape-workflows', true);
      const modelsResponse = await window.electron.invoke('scrape-models', true);
      
      if (workflowsResponse.success && modelsResponse.success) {
        setScrapedData({
          workflows: workflowsResponse.workflows,
          models: modelsResponse.models,
        });
      }
    } catch (err) {
      console.error('Scraping failed:', err);
    } finally {
      setScraping(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Configure AI generator
      await window.electron.invoke('configure-ai-generator', config);

      // Generate workflow
      const response = await window.electron.invoke('generate-workflow-from-prompt', prompt, {
        temperature: config.temperature,
      });

      if (response.success) {
        setResult(response.result);
      } else {
        setError(response.error || 'Failed to generate workflow');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleUseWorkflow = () => {
    if (result && result.workflow) {
      onWorkflowGenerated(result.workflow, result.model);
      onClose();
    }
  };

  const examplePrompts = [
    'Create a photorealistic portrait with depth of field',
    'Generate an anime-style character with vibrant colors',
    'Make a landscape painting in the style of Bob Ross',
    'Create a product photo with professional lighting',
    'Generate a cyberpunk cityscape at night',
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-white">AI Workflow Generator</h2>
            <p className="text-sm text-gray-400 mt-1">
              Describe what you want to create, and AI will generate the workflow
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Prompt Input */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              What do you want to create?
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: Create a photorealistic portrait of a person with dramatic lighting and shallow depth of field"
              className="w-full h-32 px-3 py-2 bg-gray-900 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500 resize-none"
              disabled={loading}
            />
          </div>

          {/* Example Prompts */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Example Prompts:
            </label>
            <div className="flex flex-wrap gap-2">
              {examplePrompts.map((example, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(example)}
                  className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors"
                  disabled={loading}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* Configuration */}
          <div>
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"
            >
              <span>{showConfig ? '▼' : '▶'}</span>
              <span>Advanced Configuration</span>
            </button>

            {showConfig && (
              <div className="mt-3 p-4 bg-gray-900 rounded space-y-3">
                <div>
                  <label className="block text-sm text-gray-300 mb-1">LLM Provider</label>
                  <select
                    value={config.provider}
                    onChange={(e) => setConfig({ ...config, provider: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
                  >
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name}
                      </option>
                    ))}
                  </select>
                </div>

                {config.provider !== 'local' && (
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">API Key</label>
                    <input
                      type="password"
                      value={config.apiKey}
                      onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                      placeholder="Enter your API key"
                      className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm text-gray-300 mb-1">Model</label>
                  <input
                    type="text"
                    value={config.model}
                    onChange={(e) => setConfig({ ...config, model: e.target.value })}
                    placeholder="e.g., llama2, gpt-4, gemini-pro"
                    className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-300 mb-1">
                    Temperature: {config.temperature}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={config.temperature}
                    onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm text-gray-400">
                    Scraped: {scrapedData.workflows.length} workflows, {scrapedData.models.length} models
                  </span>
                  <button
                    onClick={handleScrape}
                    disabled={scraping}
                    className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors disabled:opacity-50"
                  >
                    {scraping ? 'Scraping...' : 'Refresh Data'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-900 bg-opacity-50 border border-red-600 rounded text-red-200">
              {error}
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="p-4 bg-gray-900 rounded space-y-3">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Generated Workflow</h3>
                <p className="text-sm text-gray-300">{result.explanation}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-1">Recommended Model:</h4>
                <div className="p-3 bg-gray-800 rounded">
                  <div className="font-medium text-white">{result.model.name}</div>
                  <div className="text-sm text-gray-400 mt-1">{result.model.reason}</div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-1">Workflow Preview:</h4>
                <pre className="p-3 bg-gray-800 rounded text-xs text-gray-300 overflow-auto max-h-64">
                  {JSON.stringify(result.workflow, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          >
            Cancel
          </button>
          
          <div className="flex gap-2">
            {result && (
              <button
                onClick={handleUseWorkflow}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
              >
                Use This Workflow
              </button>
            )}
            <button
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Generating...' : 'Generate Workflow'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AIWorkflowGenerator;

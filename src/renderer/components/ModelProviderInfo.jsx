import React from 'react';

/**
 * ModelProviderInfo Component
 * Shows which providers are available with their model counts
 */
function ModelProviderInfo({ configuredProviders, totalModels, apiModels, localModels }) {
  if (configuredProviders.length === 0 && localModels === 0) {
    return null;
  }

  const providerIcons = {
    'OpenAI': '🤖',
    'Google Gemini': '💎',
    'Anthropic Claude': '🎭',
    'Cohere': '🔷',
    'Stability AI': '🎨'
  };

  return (
    <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-4 rounded-r">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-semibold text-green-800">
            {totalModels} Models Available
          </h3>
          <div className="mt-2 text-sm text-green-700">
            {apiModels > 0 && (
              <div className="mb-2">
                <p className="font-medium mb-1">API Models ({apiModels}):</p>
                <div className="flex flex-wrap gap-2">
                  {configuredProviders.map(provider => (
                    <span
                      key={provider}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800"
                    >
                      <span className="mr-1">{providerIcons[provider]}</span>
                      {provider}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {localModels > 0 && (
              <p className="text-xs text-green-600">
                + {localModels} local model{localModels !== 1 ? 's' : ''} (Ollama, HuggingFace, ComfyUI)
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModelProviderInfo;


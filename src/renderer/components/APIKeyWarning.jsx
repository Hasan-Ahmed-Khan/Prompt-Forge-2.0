import React from 'react';

/**
 * APIKeyWarning Component
 * Shows a warning when API keys are not configured
 */
function APIKeyWarning({ missingProviders, onConfigureClick }) {
  if (!missingProviders || missingProviders.length === 0) {
    return null;
  }

  return (
    <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-4 rounded-r">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-semibold text-yellow-800">
            API Keys Not Configured
          </h3>
          <div className="mt-2 text-sm text-yellow-700">
            <p className="mb-2">
              To use the latest API models, you need to configure API keys for:
            </p>
            <ul className="list-disc list-inside space-y-1 mb-3">
              {missingProviders.map(provider => (
                <li key={provider}>{provider}</li>
              ))}
            </ul>
            <p className="text-xs text-yellow-600 mb-3">
              You can still use local models (Ollama, HuggingFace, ComfyUI) without API keys.
            </p>
            <button
              onClick={onConfigureClick}
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-yellow-800 bg-yellow-100 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 transition-colors"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              Configure API Keys
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default APIKeyWarning;


import React, { useState } from 'react';

/**
 * Error Display Component
 * User-friendly error display with recovery options
 */
function ErrorDisplay({ error, onRecovery, onDismiss }) {
  const [showDetails, setShowDetails] = useState(false);
  const [executing, setExecuting] = useState(false);

  if (!error) return null;

  const handleRecovery = async (strategyId) => {
    setExecuting(true);
    try {
      await onRecovery(strategyId);
    } finally {
      setExecuting(false);
    }
  };

  const getSeverityColor = () => {
    if (!error.recoverable) return 'bg-red-100 border-red-500 text-red-900';
    return 'bg-yellow-100 border-yellow-500 text-yellow-900';
  };

  const getSeverityIcon = () => {
    if (!error.recoverable) return '❌';
    return '⚠️';
  };

  return (
    <div className={`border-l-4 p-4 mb-4 ${getSeverityColor()}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0 text-2xl mr-3">
          {getSeverityIcon()}
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-2">
            {error.userMessage || error.message}
          </h3>

          {error.recovery && error.recovery.strategies && error.recovery.strategies.length > 0 && (
            <div className="mt-3">
              <p className="text-sm mb-2 font-semibold">Recovery Options:</p>
              <div className="space-y-2">
                {error.recovery.strategies.map((strategy) => (
                  <div
                    key={strategy.id}
                    className="bg-white bg-opacity-50 p-3 rounded"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-semibold">{strategy.name}</p>
                        <p className="text-sm mt-1">{strategy.description}</p>
                      </div>
                      <button
                        onClick={() => handleRecovery(strategy.id)}
                        disabled={executing}
                        className={`ml-3 px-4 py-2 rounded text-white font-semibold ${
                          executing
                            ? 'bg-gray-400 cursor-not-allowed'
                            : strategy.id === error.recovery.recommendedStrategy
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'bg-gray-600 hover:bg-gray-700'
                        }`}
                      >
                        {executing ? 'Processing...' : 'Try This'}
                      </button>
                    </div>
                    {strategy.id === error.recovery.recommendedStrategy && (
                      <span className="inline-block mt-2 text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">
                        Recommended
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center space-x-4">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-sm underline hover:no-underline"
            >
              {showDetails ? 'Hide' : 'Show'} Technical Details
            </button>
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="text-sm underline hover:no-underline"
              >
                Dismiss
              </button>
            )}
          </div>

          {showDetails && error.technicalDetails && (
            <div className="mt-3 p-3 bg-black bg-opacity-10 rounded text-xs font-mono overflow-auto max-h-64">
              <pre>{JSON.stringify(error.technicalDetails, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ErrorDisplay;

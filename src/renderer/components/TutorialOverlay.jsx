import React, { useState, useEffect } from 'react';

/**
 * Tutorial Overlay Component
 * Interactive step-by-step tutorials for both simple and advanced modes
 */
function TutorialOverlay({ tutorial, onComplete, onSkip }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);

  const step = tutorial.steps[currentStep];
  const isLastStep = currentStep === tutorial.steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      setCompleted(true);
      if (onComplete) {
        onComplete(tutorial.id);
      }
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
      onSkip(tutorial.id);
    }
  };

  if (completed) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Backdrop with spotlight */}
      <div className="absolute inset-0 bg-black bg-opacity-70 pointer-events-auto">
        {step.target && (
          <div
            className="absolute bg-transparent border-4 border-blue-500 rounded-lg shadow-2xl"
            style={{
              ...getElementPosition(step.target),
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.7)',
            }}
          />
        )}
      </div>

      {/* Tutorial card */}
      <div
        className="absolute bg-white rounded-lg shadow-2xl p-6 max-w-md pointer-events-auto"
        style={getCardPosition(step)}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold">{step.title}</h3>
            <p className="text-sm text-gray-500">
              Step {currentStep + 1} of {tutorial.steps.length}
            </p>
          </div>
          <button
            onClick={handleSkip}
            className="text-gray-400 hover:text-gray-600 text-xl"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="mb-6">
          <p className="text-gray-700 mb-4">{step.content}</p>
          
          {step.image && (
            <img
              src={step.image}
              alt={step.title}
              className="w-full rounded border border-gray-200 mb-4"
            />
          )}

          {step.code && (
            <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-auto mb-4">
              <code>{step.code}</code>
            </pre>
          )}

          {step.tips && step.tips.length > 0 && (
            <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
              <p className="font-semibold text-blue-900 mb-2">💡 Tips:</p>
              <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
                {step.tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / tutorial.steps.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 0}
            className={`px-4 py-2 rounded font-semibold ${
              currentStep === 0
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Previous
          </button>

          <button
            onClick={handleSkip}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            Skip Tutorial
          </button>

          <button
            onClick={handleNext}
            className="px-4 py-2 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700"
          >
            {isLastStep ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Get element position for spotlight
 */
function getElementPosition(selector) {
  const element = document.querySelector(selector);
  if (!element) {
    return { top: 0, left: 0, width: 0, height: 0 };
  }

  const rect = element.getBoundingClientRect();
  return {
    top: rect.top - 8,
    left: rect.left - 8,
    width: rect.width + 16,
    height: rect.height + 16,
  };
}

/**
 * Get card position relative to target
 */
function getCardPosition(step) {
  if (!step.target) {
    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  }

  const element = document.querySelector(step.target);
  if (!element) {
    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  }

  const rect = element.getBoundingClientRect();
  const position = step.position || 'bottom';

  switch (position) {
    case 'top':
      return {
        bottom: window.innerHeight - rect.top + 20,
        left: rect.left + rect.width / 2,
        transform: 'translateX(-50%)',
      };
    case 'bottom':
      return {
        top: rect.bottom + 20,
        left: rect.left + rect.width / 2,
        transform: 'translateX(-50%)',
      };
    case 'left':
      return {
        top: rect.top + rect.height / 2,
        right: window.innerWidth - rect.left + 20,
        transform: 'translateY(-50%)',
      };
    case 'right':
      return {
        top: rect.top + rect.height / 2,
        left: rect.right + 20,
        transform: 'translateY(-50%)',
      };
    default:
      return {
        top: rect.bottom + 20,
        left: rect.left + rect.width / 2,
        transform: 'translateX(-50%)',
      };
  }
}

export default TutorialOverlay;

/**
 * Guided Tour Component
 * Interactive step-by-step tours for features
 */

import React, { useState, useEffect, useRef } from 'react';
import helpService from '../services/helpService';

const GuidedTour = ({ tourId, onComplete, onSkip }) => {
  const [tourData, setTourData] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [highlightPosition, setHighlightPosition] = useState(null);
  const tooltipRef = useRef(null);
  
  useEffect(() => {
    if (tourId) {
      helpService.defineTours();
      const tour = helpService.startTour(tourId);
      setTourData(tour);
      setCurrentStep(0);
    }
  }, [tourId]);
  
  useEffect(() => {
    if (tourData && tourData.steps[currentStep]) {
      updateHighlight();
    }
  }, [currentStep, tourData]);
  
  const updateHighlight = () => {
    const step = tourData.steps[currentStep];
    const element = document.querySelector(step.target);
    
    if (element) {
      const rect = element.getBoundingClientRect();
      setHighlightPosition({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        placement: step.placement
      });
    }
  };
  
  const handleNext = () => {
    if (currentStep < tourData.steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };
  
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const handleComplete = () => {
    helpService.endTour();
    if (onComplete) onComplete();
  };
  
  const handleSkipTour = () => {
    helpService.endTour();
    if (onSkip) onSkip();
  };
  
  if (!tourData || !highlightPosition) {
    return null;
  }
  
  const step = tourData.steps[currentStep];
  const isLastStep = currentStep === tourData.steps.length - 1;
  
  // Calculate tooltip position based on placement
  const getTooltipPosition = () => {
    const padding = 20;
    let top, left;
    
    switch (highlightPosition.placement) {
      case 'top':
        top = highlightPosition.top - padding;
        left = highlightPosition.left + highlightPosition.width / 2;
        return { top: `${top}px`, left: `${left}px`, transform: 'translate(-50%, -100%)' };
      
      case 'bottom':
        top = highlightPosition.top + highlightPosition.height + padding;
        left = highlightPosition.left + highlightPosition.width / 2;
        return { top: `${top}px`, left: `${left}px`, transform: 'translateX(-50%)' };
      
      case 'left':
        top = highlightPosition.top + highlightPosition.height / 2;
        left = highlightPosition.left - padding;
        return { top: `${top}px`, left: `${left}px`, transform: 'translate(-100%, -50%)' };
      
      case 'right':
        top = highlightPosition.top + highlightPosition.height / 2;
        left = highlightPosition.left + highlightPosition.width + padding;
        return { top: `${top}px`, left: `${left}px`, transform: 'translateY(-50%)' };
      
      case 'center':
      default:
        return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    }
  };
  
  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-50 pointer-events-none">
        {/* Dark overlay with cutout */}
        <svg className="absolute inset-0 w-full h-full">
          <defs>
            <mask id="tour-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <rect
                x={highlightPosition.left - 4}
                y={highlightPosition.top - 4}
                width={highlightPosition.width + 8}
                height={highlightPosition.height + 8}
                rx="8"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.7)"
            mask="url(#tour-mask)"
          />
        </svg>
        
        {/* Highlight border */}
        <div
          className="absolute border-4 border-blue-500 rounded-lg pointer-events-none animate-pulse"
          style={{
            top: `${highlightPosition.top - 4}px`,
            left: `${highlightPosition.left - 4}px`,
            width: `${highlightPosition.width + 8}px`,
            height: `${highlightPosition.height + 8}px`
          }}
        />
      </div>
      
      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="fixed z-50 pointer-events-auto"
        style={getTooltipPosition()}
      >
        <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl max-w-sm">
          {/* Header */}
          <div className="px-4 pt-4 pb-2">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-lg font-semibold text-white pr-4">
                {step.title}
              </h3>
              <button
                onClick={handleSkipTour}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-gray-300 text-sm">{step.content}</p>
          </div>
          
          {/* Progress */}
          <div className="px-4 py-2">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
              <span>Step {currentStep + 1} of {tourData.totalSteps}</span>
              <span>{Math.round(((currentStep + 1) / tourData.totalSteps) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-1">
              <div
                className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                style={{ width: `${((currentStep + 1) / tourData.totalSteps) * 100}%` }}
              />
            </div>
          </div>
          
          {/* Actions */}
          <div className="px-4 pb-4 pt-2 flex items-center justify-between">
            <button
              onClick={handleSkipTour}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Skip Tour
            </button>
            <div className="flex space-x-2">
              {currentStep > 0 && (
                <button
                  onClick={handlePrevious}
                  className="px-4 py-2 bg-gray-700 text-white text-sm rounded hover:bg-gray-600 transition-colors"
                >
                  Previous
                </button>
              )}
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
              >
                {isLastStep ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default GuidedTour;

import React, { useState, useEffect } from 'react';
import SetupWizard from './SetupWizard';
import TutorialOverlay from './TutorialOverlay';
import { simpleTutorials, advancedTutorials } from '../data/tutorials';

/**
 * Onboarding Manager Component
 * Manages the complete onboarding experience including setup wizard and tutorials
 */
function OnboardingManager({ children }) {
  const [setupComplete, setSetupComplete] = useState(null);
  const [showSetup, setShowSetup] = useState(false);
  const [currentTutorial, setCurrentTutorial] = useState(null);
  const [completedTutorials, setCompletedTutorials] = useState([]);
  const [setupData, setSetupData] = useState(null);

  useEffect(() => {
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    try {
      // Check if electron API is available
      if (!window.electron || !window.electron.ipcRenderer) {
        console.warn('Electron IPC not available, skipping setup');
        setSetupComplete(true);
        setShowSetup(false);
        return;
      }

      const status = await window.electron.ipcRenderer.invoke('get-setup-status');
      
      if (status && status.completed) {
        setSetupComplete(true);
        setSetupData(status);
        setCompletedTutorials(status.completedTutorials || []);
        
        // Show tutorial if enabled and not completed
        if (status.preferences?.showTutorials && shouldShowTutorial(status)) {
          showInitialTutorial(status.modeSelected);
        }
      } else {
        setSetupComplete(false);
        setShowSetup(true);
      }
    } catch (error) {
      console.error('Failed to check setup status:', error);
      setSetupComplete(false);
      setShowSetup(true);
    }
  };

  const shouldShowTutorial = (status) => {
    const mode = status.modeSelected || 'simple';
    const tutorialId = `${mode}-intro`;
    return !status.completedTutorials?.includes(tutorialId);
  };

  const showInitialTutorial = (mode) => {
    const tutorials = mode === 'simple' ? simpleTutorials : advancedTutorials;
    const introTutorial = tutorials.find(t => t.id === `${mode}-intro`);
    
    if (introTutorial) {
      setTimeout(() => {
        setCurrentTutorial(introTutorial);
      }, 1000); // Delay to let the UI settle
    }
  };

  const handleSetupComplete = async (data) => {
    console.log('Setup complete with data:', data);
    setSetupData(data);
    setSetupComplete(true);
    setShowSetup(false);

    // Show initial tutorial if enabled
    if (data.preferences?.showTutorials) {
      showInitialTutorial(data.modeSelected);
    }
  };

  const handleSetupSkip = async () => {
    console.log('Setup skipped');
    // Save minimal setup data
    const minimalSetup = {
      completed: true,
      timestamp: new Date().toISOString(),
      skipped: true,
      modeSelected: 'simple',
      preferences: {
        showTutorials: false
      }
    };

    try {
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('save-setup-status', minimalSetup);
      }
      setSetupData(minimalSetup);
      setSetupComplete(true);
      setShowSetup(false);
    } catch (error) {
      console.error('Failed to save setup status:', error);
      // Still proceed even if save fails
      setSetupData(minimalSetup);
      setSetupComplete(true);
      setShowSetup(false);
    }
  };

  const handleTutorialComplete = async (tutorialId) => {
    const updated = [...completedTutorials, tutorialId];
    setCompletedTutorials(updated);
    setCurrentTutorial(null);

    // Save completed tutorials
    try {
      await window.electron.ipcRenderer.invoke('update-setup-status', {
        completedTutorials: updated
      });
    } catch (error) {
      console.error('Failed to save tutorial completion:', error);
    }
  };

  const handleTutorialSkip = (tutorialId) => {
    setCurrentTutorial(null);
  };

  // Show setup wizard if not completed
  if (setupComplete === false && showSetup) {
    return (
      <SetupWizard
        onComplete={handleSetupComplete}
        onSkip={handleSetupSkip}
      />
    );
  }

  // Show loading while checking status
  if (setupComplete === null) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-white text-lg">Loading PromptForge...</p>
        </div>
      </div>
    );
  }

  // Render main app with optional tutorial overlay
  return (
    <>
      {children}
      {currentTutorial && (
        <TutorialOverlay
          tutorial={currentTutorial}
          onComplete={handleTutorialComplete}
          onSkip={handleTutorialSkip}
        />
      )}
    </>
  );
}

export default OnboardingManager;

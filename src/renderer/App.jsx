import React, { useState, useEffect } from 'react';
import OnboardingManager from './components/OnboardingManager';
import NavigationBar from './components/NavigationBar';
import TextGenerationSection from './components/sections/TextGenerationSection';
import ImageGenerationSection from './components/sections/ImageGenerationSection';
import VideoGenerationSection from './components/sections/VideoGenerationSection';
import AudioGenerationSection from './components/sections/AudioGenerationSection';
import WorkflowSection from './components/sections/WorkflowSection';
import WorkflowGallery from './components/WorkflowGallery';
import PresetManager from './components/PresetManager';
import HelpChatbot from './components/HelpChatbot';
import HelpCenter from './components/HelpCenter';
import SettingsPage from './components/SettingsPage';
import UniversalModelManager from './components/UniversalModelManager';
import FeaturesPanel from './components/FeaturesPanel';
import UpdateNotification from './components/UpdateNotification';
import ResourceMonitoringDashboard from './components/ResourceMonitoringDashboard';
import useSectionStore from './stores/sectionStore';
import useTheme from './hooks/useTheme';

/**
 * Main App Component
 * Multi-modal content generation with unified navigation
 * Requirements: 18.1, 18.2, 18.3
 */
function App() {
  const { activeSection, setActiveSection, getSectionMode, setSectionMode } = useSectionStore();
  const { theme, setTheme } = useTheme();
  const [showWorkflowGallery, setShowWorkflowGallery] = useState(false);
  const [showPresetManager, setShowPresetManager] = useState(false);
  const [showHelpChatbot, setShowHelpChatbot] = useState(false);
  const [showHelpCenter, setShowHelpCenter] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showModelManager, setShowModelManager] = useState(false);
  const [showFeaturesPanel, setShowFeaturesPanel] = useState(false);
  const [showResourceMonitor, setShowResourceMonitor] = useState(false);

  const handleSectionChange = (section) => {
    setActiveSection(section);
  };

  const handleModeChange = (mode) => {
    setSectionMode(activeSection, mode);
  };

  const handleWorkflowSelect = (workflow) => {
    console.log('Selected workflow:', workflow);
    setShowWorkflowGallery(false);
    // TODO: Load workflow into editor
  };

  const handlePresetSelect = (preset) => {
    console.log('Selected preset:', preset);
    setShowPresetManager(false);
    // TODO: Apply preset settings
  };

  // Keyboard shortcuts and custom events
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+H or F1 to toggle help chatbot
      if ((event.ctrlKey && event.key === 'h') || event.key === 'F1') {
        event.preventDefault();
        setShowHelpChatbot(prev => !prev);
      }
      
      // Ctrl+, to open settings
      if (event.ctrlKey && event.key === ',') {
        event.preventDefault();
        setShowSettings(true);
      }
      
      // Ctrl+M to open model manager
      if (event.ctrlKey && event.key === 'm') {
        event.preventDefault();
        setShowModelManager(true);
      }
      
      // Ctrl+R to open resource monitor
      if (event.ctrlKey && event.key === 'r') {
        event.preventDefault();
        setShowResourceMonitor(true);
      }
      
      
      // Ctrl+1-4 for section navigation
      if (event.ctrlKey && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault();
        const sections = ['text', 'image', 'video', 'audio'];
        const index = parseInt(event.key) - 1;
        if (sections[index]) {
          handleSectionChange(sections[index]);
        }
      }
    };

    const handleOpenSettings = () => {
      setShowSettings(true);
    };

    const handleOpenModelManager = () => {
      setShowModelManager(true);
    };

    const handleOpenFeatures = () => {
      setShowFeaturesPanel(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-settings', handleOpenSettings);
    window.addEventListener('open-model-manager', handleOpenModelManager);
    window.addEventListener('open-features', handleOpenFeatures);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-settings', handleOpenSettings);
      window.removeEventListener('open-model-manager', handleOpenModelManager);
      window.removeEventListener('open-features', handleOpenFeatures);
    };
  }, []);

  const renderSection = () => {
    switch (activeSection) {
      case 'text':
        return <TextGenerationSection />;
      case 'image':
        return <ImageGenerationSection />;
      case 'video':
        return <VideoGenerationSection />;
      case 'audio':
        return <AudioGenerationSection />;
      case 'workflow':
        return <WorkflowSection />;
      default:
        return <ImageGenerationSection />;
    }
  };

  return (
    <OnboardingManager>
      <div className="app-container">
        {/* Unified Navigation Bar */}
        <NavigationBar
          activeSection={activeSection}
          onSectionChange={handleSectionChange}
          mode={getSectionMode(activeSection)}
          onModeChange={handleModeChange}
          onToggleHelp={() => setShowHelpChatbot(!showHelpChatbot)}
        />

        {/* Main Content - Section-based */}
        <main className="app-main">
          {renderSection()}
        </main>

        {/* Galleries (Image section only) */}
        {activeSection === 'image' && showWorkflowGallery && (
          <WorkflowGallery
            onSelectWorkflow={handleWorkflowSelect}
            onClose={() => setShowWorkflowGallery(false)}
          />
        )}
        {activeSection === 'image' && showPresetManager && (
          <PresetManager
            onSelectPreset={handlePresetSelect}
            onClose={() => setShowPresetManager(false)}
          />
        )}

        {/* Help Chatbot - Available in all sections with integrated features */}
        <HelpChatbot
          isOpen={showHelpChatbot}
          onClose={() => setShowHelpChatbot(false)}
          onOpenFullHelp={() => setShowHelpCenter(true)}
        />

        {/* Help Center */}
        {showHelpCenter && (
          <HelpCenter
            onClose={() => setShowHelpCenter(false)}
            currentMode={getSectionMode(activeSection)}
          />
        )}

        {/* Settings Page */}
        {showSettings && (
          <SettingsPage
            onClose={() => setShowSettings(false)}
            theme={theme}
            setTheme={setTheme}
          />
        )}

        {/* Universal Model Manager */}
        {showModelManager && (
          <div className="modal-overlay" onClick={() => setShowModelManager(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setShowModelManager(false)}>
                ✕
              </button>
              <UniversalModelManager />
            </div>
          </div>
        )}

        {/* Features Panel */}
        {showFeaturesPanel && (
          <FeaturesPanel
            onClose={() => setShowFeaturesPanel(false)}
            onFeatureSelect={(feature) => {
              console.log('Selected feature:', feature);
              // TODO: Navigate to feature or open relevant section
            }}
          />
        )}

        {/* Resource Monitoring Dashboard with integrated debug features */}
        {showResourceMonitor && (
          <div className="modal-overlay" onClick={() => setShowResourceMonitor(false)}>
            <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setShowResourceMonitor(false)}>
                ✕
              </button>
              <ResourceMonitoringDashboard />
            </div>
          </div>
        )}

        {/* Update Notification */}
        <UpdateNotification />
      </div>
    </OnboardingManager>
  );
}

export default App;

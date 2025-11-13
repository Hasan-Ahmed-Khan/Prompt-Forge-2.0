import React from 'react';

/**
 * NavigationBar Component
 * Main navigation bar with section switching (Text, Image, Video, Audio)
 * Requirements: 18.1, 18.2, 18.3
 */
function NavigationBar({ activeSection, onSectionChange, mode, onModeChange, onToggleHelp }) {
  const sections = [
    { id: 'text', label: 'Text', icon: '📝' },
    { id: 'image', label: 'Image', icon: '🖼️' },
    { id: 'video', label: 'Video', icon: '🎬' },
    { id: 'audio', label: 'Audio', icon: '🎵' },
    { id: 'workflow', label: 'Workflows', icon: '🔗' }
  ];

  return (
    <nav className="navigation-bar">
      <div className="nav-brand">
        <h1 className="nav-title">PromptForge</h1>
      </div>

      {/* Section Tabs */}
      <div className="nav-sections">
        {sections.map(section => (
          <button
            key={section.id}
            className={`nav-section-btn ${activeSection === section.id ? 'active' : ''}`}
            onClick={() => onSectionChange(section.id)}
            title={`${section.label} Generation`}
          >
            <span className="nav-section-icon">{section.icon}</span>
            <span className="nav-section-label">{section.label}</span>
          </button>
        ))}
      </div>

      {/* Mode switcher removed - Advanced workflows available in Workflow section */}

      {/* Action Buttons */}
      <div className="nav-actions">
        <button
          className="nav-action-btn highlight"
          onClick={() => window.dispatchEvent(new CustomEvent('open-features'))}
          title="All Features"
        >
          ✨
        </button>
        <button
          className="nav-action-btn"
          onClick={() => window.dispatchEvent(new CustomEvent('open-model-manager'))}
          title="Model Manager"
        >
          📦
        </button>
        <button
          className="nav-action-btn"
          onClick={onToggleHelp}
          title="Help & Documentation"
        >
          ❓
        </button>
        <button
          className="nav-action-btn"
          onClick={() => window.dispatchEvent(new CustomEvent('open-settings'))}
          title="Settings"
        >
          ⚙️
        </button>
      </div>
    </nav>
  );
}

export default NavigationBar;

import React from 'react';

/**
 * SectionToolbar Component
 * Section-specific toolbar with controls
 * Requirements: 18.1, 18.3
 */
function SectionToolbar({ section, actions = [] }) {
  const getSectionTitle = () => {
    const titles = {
      text: 'Text Generation',
      image: 'Image Generation',
      video: 'Video Generation',
      audio: 'Audio Generation'
    };
    return titles[section] || 'Generation';
  };

  return (
    <div className="section-toolbar">
      <div className="toolbar-title">
        <h2>{getSectionTitle()}</h2>
      </div>
      
      <div className="toolbar-actions">
        {actions.map((action, index) => (
          <button
            key={index}
            className={`toolbar-btn ${action.variant || ''}`}
            onClick={action.onClick}
            disabled={action.disabled}
            title={action.tooltip}
          >
            {action.icon && <span className="toolbar-btn-icon">{action.icon}</span>}
            {action.label && <span className="toolbar-btn-label">{action.label}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default SectionToolbar;

import React, { useState } from 'react';
import './WelcomeScreen.css';

/**
 * Welcome Screen Component
 * User-friendly onboarding with quick start options
 */
function WelcomeScreen({ onClose, onSelectTemplate, onStartTutorial }) {
  const [selectedTab, setSelectedTab] = useState('quick-start');

  const quickStartOptions = [
    {
      id: 'text-to-image',
      icon: '🎨',
      title: 'Text to Image',
      description: 'Generate images from text descriptions',
      difficulty: 'Beginner',
      time: '2 min',
      popular: true,
    },
    {
      id: 'image-to-image',
      icon: '🖼️',
      title: 'Image to Image',
      description: 'Transform existing images with AI',
      difficulty: 'Beginner',
      time: '3 min',
    },
    {
      id: 'upscale',
      icon: '⬆️',
      title: 'Upscale Image',
      description: 'Enhance image resolution and quality',
      difficulty: 'Beginner',
      time: '2 min',
    },
    {
      id: 'inpainting',
      icon: '🎭',
      title: 'Inpainting',
      description: 'Edit specific parts of an image',
      difficulty: 'Intermediate',
      time: '5 min',
    },
    {
      id: 'controlnet',
      icon: '🎯',
      title: 'ControlNet',
      description: 'Guided image generation with control',
      difficulty: 'Advanced',
      time: '10 min',
    },
    {
      id: 'video',
      icon: '🎬',
      title: 'Video Generation',
      description: 'Create videos from images or text',
      difficulty: 'Advanced',
      time: '15 min',
    },
  ];

  const templates = [
    {
      id: 'portrait',
      name: 'Portrait Generator',
      description: 'Professional portrait generation',
      image: '👤',
      category: 'Image',
      downloads: 1234,
    },
    {
      id: 'landscape',
      name: 'Landscape Creator',
      description: 'Beautiful landscape scenes',
      image: '🏞️',
      category: 'Image',
      downloads: 987,
    },
    {
      id: 'anime',
      name: 'Anime Style',
      description: 'Anime character generation',
      image: '🎌',
      category: 'Image',
      downloads: 2156,
    },
    {
      id: 'product',
      name: 'Product Photography',
      description: 'Professional product shots',
      image: '📦',
      category: 'Image',
      downloads: 543,
    },
  ];

  const tutorials = [
    {
      id: 'basics',
      title: 'Getting Started',
      description: 'Learn the basics of PromptForge',
      duration: '5 min',
      icon: '🎓',
      difficulty: 'Beginner',
    },
    {
      id: 'workflow',
      title: 'Building Workflows',
      description: 'Create custom AI workflows',
      duration: '10 min',
      icon: '🔧',
      difficulty: 'Intermediate',
    },
    {
      id: 'advanced',
      title: 'Advanced Techniques',
      description: 'Master advanced features',
      duration: '15 min',
      icon: '⚡',
      difficulty: 'Advanced',
    },
  ];

  const getDifficultyColor = (difficulty) => {
    const colors = {
      'Beginner': '#4CAF50',
      'Intermediate': '#FF9800',
      'Advanced': '#F44336',
    };
    return colors[difficulty] || '#757575';
  };

  return (
    <div className="welcome-screen-overlay">
      <div className="welcome-screen">
        {/* Header */}
        <div className="welcome-header">
          <div className="welcome-logo">
            <span className="logo-icon">🚀</span>
            <h1>Welcome to PromptForge</h1>
          </div>
          <button className="welcome-close" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="welcome-tabs">
          <button
            className={`welcome-tab ${selectedTab === 'quick-start' ? 'active' : ''}`}
            onClick={() => setSelectedTab('quick-start')}
          >
            <span className="tab-icon">⚡</span>
            Quick Start
          </button>
          <button
            className={`welcome-tab ${selectedTab === 'templates' ? 'active' : ''}`}
            onClick={() => setSelectedTab('templates')}
          >
            <span className="tab-icon">📋</span>
            Templates
          </button>
          <button
            className={`welcome-tab ${selectedTab === 'tutorials' ? 'active' : ''}`}
            onClick={() => setSelectedTab('tutorials')}
          >
            <span className="tab-icon">🎓</span>
            Tutorials
          </button>
        </div>

        {/* Content */}
        <div className="welcome-content">
          {selectedTab === 'quick-start' && (
            <div className="quick-start-section">
              <div className="section-header">
                <h2>What would you like to create?</h2>
                <p>Choose a quick start option to begin</p>
              </div>
              <div className="quick-start-grid">
                {quickStartOptions.map(option => (
                  <div
                    key={option.id}
                    className="quick-start-card"
                    onClick={() => {
                      onSelectTemplate(option.id);
                      onClose();
                    }}
                  >
                    {option.popular && <div className="card-badge">⭐ Popular</div>}
                    <div className="card-icon">{option.icon}</div>
                    <h3>{option.title}</h3>
                    <p>{option.description}</p>
                    <div className="card-meta">
                      <span
                        className="difficulty-badge"
                        style={{ background: getDifficultyColor(option.difficulty) }}
                      >
                        {option.difficulty}
                      </span>
                      <span className="time-badge">⏱️ {option.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTab === 'templates' && (
            <div className="templates-section">
              <div className="section-header">
                <h2>Workflow Templates</h2>
                <p>Start with pre-built workflows</p>
              </div>
              <div className="templates-grid">
                {templates.map(template => (
                  <div
                    key={template.id}
                    className="template-card"
                    onClick={() => {
                      onSelectTemplate(template.id);
                      onClose();
                    }}
                  >
                    <div className="template-image">{template.image}</div>
                    <div className="template-info">
                      <h3>{template.name}</h3>
                      <p>{template.description}</p>
                      <div className="template-meta">
                        <span className="template-category">{template.category}</span>
                        <span className="template-downloads">
                          ⬇️ {template.downloads.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTab === 'tutorials' && (
            <div className="tutorials-section">
              <div className="section-header">
                <h2>Learn PromptForge</h2>
                <p>Interactive tutorials to get you started</p>
              </div>
              <div className="tutorials-list">
                {tutorials.map(tutorial => (
                  <div
                    key={tutorial.id}
                    className="tutorial-card"
                    onClick={() => {
                      onStartTutorial(tutorial.id);
                      onClose();
                    }}
                  >
                    <div className="tutorial-icon">{tutorial.icon}</div>
                    <div className="tutorial-info">
                      <h3>{tutorial.title}</h3>
                      <p>{tutorial.description}</p>
                      <div className="tutorial-meta">
                        <span
                          className="difficulty-badge"
                          style={{ background: getDifficultyColor(tutorial.difficulty) }}
                        >
                          {tutorial.difficulty}
                        </span>
                        <span className="duration-badge">⏱️ {tutorial.duration}</span>
                      </div>
                    </div>
                    <button className="tutorial-start-btn">Start →</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="welcome-footer">
          <label className="dont-show-again">
            <input type="checkbox" />
            <span>Don't show this again</span>
          </label>
          <div className="footer-actions">
            <button className="btn-secondary" onClick={onClose}>
              Skip
            </button>
            <button className="btn-primary" onClick={() => onStartTutorial('basics')}>
              Take a Tour
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WelcomeScreen;

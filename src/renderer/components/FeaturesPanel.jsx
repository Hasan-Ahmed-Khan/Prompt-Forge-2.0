import React, { useState } from 'react';
import '../styles/FeaturesPanel.css';

/**
 * Features Panel Component
 * Displays all available ComfyUI features and capabilities
 */
function FeaturesPanel({ onClose, onFeatureSelect }) {
  const [activeCategory, setActiveCategory] = useState('all');

  const features = {
    'Image Generation': [
      { id: 'txt2img', name: 'Text to Image', icon: '🎨', description: 'Generate images from text prompts', models: ['SD1.5', 'SDXL', 'Flux', 'SD3'] },
      { id: 'img2img', name: 'Image to Image', icon: '🖼️', description: 'Transform existing images', models: ['SD1.5', 'SDXL'] },
      { id: 'inpainting', name: 'Inpainting', icon: '🎭', description: 'Edit specific areas of images', models: ['SD1.5', 'SDXL'] },
      { id: 'outpainting', name: 'Outpainting', icon: '🖌️', description: 'Extend images beyond borders', models: ['SDXL'] },
      { id: 'upscaling', name: 'Upscaling', icon: '📈', description: 'Enhance image resolution', models: ['ESRGAN', 'RealESRGAN'] },
      { id: 'style-transfer', name: 'Style Transfer', icon: '🎭', description: 'Apply artistic styles', models: ['Style Models'] },
    ],
    'Image Editing': [
      { id: 'omnigen', name: 'OmniGen 2', icon: '✨', description: 'Advanced image editing', models: ['OmniGen 2'] },
      { id: 'flux-kontext', name: 'Flux Kontext', icon: '🔄', description: 'Context-aware editing', models: ['Flux Kontext'] },
      { id: 'hidream-edit', name: 'HiDream E1.1', icon: '💫', description: 'High-quality editing', models: ['HiDream E1.1'] },
      { id: 'qwen-edit', name: 'Qwen Image Edit', icon: '🎯', description: 'Intelligent editing', models: ['Qwen Image'] },
    ],
    'Video Generation': [
      { id: 'svd', name: 'Stable Video Diffusion', icon: '🎬', description: 'Generate videos from images', models: ['SVD'] },
      { id: 'mochi', name: 'Mochi', icon: '🍡', description: 'High-quality video generation', models: ['Mochi'] },
      { id: 'ltx-video', name: 'LTX-Video', icon: '📹', description: 'Long-form video generation', models: ['LTX-Video'] },
      { id: 'hunyuan-video', name: 'Hunyuan Video', icon: '🎥', description: 'Advanced video synthesis', models: ['Hunyuan Video'] },
      { id: 'wan', name: 'Wan 2.1/2.2', icon: '🌊', description: 'Next-gen video models', models: ['Wan 2.1', 'Wan 2.2'] },
    ],
    'Audio Generation': [
      { id: 'stable-audio', name: 'Stable Audio', icon: '🎵', description: 'Generate music and sounds', models: ['Stable Audio'] },
      { id: 'ace-step', name: 'ACE Step', icon: '🎼', description: 'Advanced audio synthesis', models: ['ACE Step'] },
    ],
    '3D Generation': [
      { id: 'hunyuan3d', name: 'Hunyuan3D 2.0', icon: '🎲', description: 'Generate 3D models', models: ['Hunyuan3D 2.0'] },
    ],
    'Advanced Features': [
      { id: 'controlnet', name: 'ControlNet', icon: '🎮', description: 'Precise control over generation', models: ['ControlNet'] },
      { id: 'lora', name: 'LoRA', icon: '🔧', description: 'Fine-tune models with LoRA', models: ['LoRA'] },
      { id: 'hypernetworks', name: 'Hypernetworks', icon: '🕸️', description: 'Advanced model modification', models: ['Hypernetworks'] },
      { id: 'embeddings', name: 'Textual Inversion', icon: '📚', description: 'Custom concepts and styles', models: ['Embeddings'] },
      { id: 'area-composition', name: 'Area Composition', icon: '🗺️', description: 'Multi-region control', models: ['All Models'] },
      { id: 'model-merging', name: 'Model Merging', icon: '🔀', description: 'Combine multiple models', models: ['Checkpoints'] },
    ],
    'Workflow Tools': [
      { id: 'node-editor', name: 'Visual Node Editor', icon: '🔗', description: 'Create custom workflows', models: ['All'] },
      { id: 'batch-processing', name: 'Batch Processing', icon: '📦', description: 'Process multiple items', models: ['All'] },
      { id: 'queue-system', name: 'Queue System', icon: '⏱️', description: 'Manage generation queue', models: ['All'] },
      { id: 'caching', name: 'Smart Caching', icon: '💾', description: 'Optimize performance', models: ['All'] },
      { id: 'templates', name: 'Workflow Templates', icon: '📋', description: 'Pre-built workflows', models: ['All'] },
    ],
    'API Integration': [
      { id: 'stability-ai', name: 'Stability AI', icon: '🌟', description: 'Cloud-based generation', models: ['API'] },
      { id: 'openai', name: 'OpenAI DALL-E', icon: '🤖', description: 'DALL-E integration', models: ['API'] },
      { id: 'runway', name: 'Runway ML', icon: '🛫', description: 'Video generation API', models: ['API'] },
      { id: 'luma', name: 'Luma AI', icon: '💡', description: '3D and video API', models: ['API'] },
      { id: 'replicate', name: 'Replicate', icon: '🔄', description: 'Multiple model APIs', models: ['API'] },
    ],
  };

  const categories = ['all', ...Object.keys(features)];

  const getFilteredFeatures = () => {
    if (activeCategory === 'all') {
      return Object.entries(features).flatMap(([category, items]) =>
        items.map(item => ({ ...item, category }))
      );
    }
    return features[activeCategory]?.map(item => ({ ...item, category: activeCategory })) || [];
  };

  const filteredFeatures = getFilteredFeatures();

  return (
    <div className="features-panel-overlay" onClick={onClose}>
      <div className="features-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="features-panel-header">
          <div className="features-panel-title">
            <h2>🎨 All Features</h2>
            <p>Explore all available ComfyUI capabilities</p>
          </div>
          <button className="features-panel-close" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Category Filter */}
        <div className="features-categories">
          {categories.map(category => (
            <button
              key={category}
              className={`category-btn ${activeCategory === category ? 'active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category === 'all' ? '🌟 All' : category}
            </button>
          ))}
        </div>

        {/* Features Grid */}
        <div className="features-grid">
          {filteredFeatures.map(feature => (
            <div
              key={feature.id}
              className="feature-card"
              onClick={() => {
                onFeatureSelect?.(feature);
                onClose();
              }}
            >
              <div className="feature-icon">{feature.icon}</div>
              <div className="feature-content">
                <h3 className="feature-name">{feature.name}</h3>
                <p className="feature-description">{feature.description}</p>
                <div className="feature-models">
                  {feature.models.slice(0, 3).map((model, idx) => (
                    <span key={idx} className="model-tag">{model}</span>
                  ))}
                  {feature.models.length > 3 && (
                    <span className="model-tag more">+{feature.models.length - 3}</span>
                  )}
                </div>
              </div>
              <div className="feature-arrow">→</div>
            </div>
          ))}
        </div>

        {/* Stats Footer */}
        <div className="features-panel-footer">
          <div className="feature-stat">
            <span className="stat-value">{filteredFeatures.length}</span>
            <span className="stat-label">Features</span>
          </div>
          <div className="feature-stat">
            <span className="stat-value">{Object.keys(features).length}</span>
            <span className="stat-label">Categories</span>
          </div>
          <div className="feature-stat">
            <span className="stat-value">50+</span>
            <span className="stat-label">Models</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FeaturesPanel;

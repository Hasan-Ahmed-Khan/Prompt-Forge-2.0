/**
 * Style Preset Definitions
 * Pre-configured settings for different art styles
 */

export const stylePresets = [
  {
    id: 'anime-vibrant',
    name: 'Vibrant Anime',
    description: 'Colorful anime style with high saturation and detailed characters',
    category: 'anime',
    icon: '🎌',
    tags: ['anime', 'colorful', 'character'],
    previewGradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    settings: {
      model: 'anime_vibrant_v3.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 28,
      cfg: 7.5,
      resolution: '768x1024',
      negativePrompt: 'realistic, 3d, blurry, low quality, distorted',
      loras: ['anime_detail_v2'],
      loraStrengths: [0.7]
    }
  },
  {
    id: 'anime-soft',
    name: 'Soft Anime',
    description: 'Gentle, pastel anime style with soft lighting',
    category: 'anime',
    icon: '🌸',
    tags: ['anime', 'soft', 'pastel'],
    previewGradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    settings: {
      model: 'anime_pastel.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 25,
      cfg: 6.5,
      resolution: '768x1024',
      negativePrompt: 'dark, harsh, realistic, 3d',
      loras: ['soft_lighting'],
      loraStrengths: [0.6]
    }
  },
  {
    id: 'photorealistic-portrait',
    name: 'Photorealistic Portrait',
    description: 'Ultra-realistic portrait photography with professional lighting',
    category: 'realistic',
    icon: '📸',
    tags: ['realistic', 'portrait', 'professional'],
    previewGradient: 'linear-gradient(135deg, #434343 0%, #000000 100%)',
    settings: {
      model: 'realistic_vision_v5.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 30,
      cfg: 8.0,
      resolution: '768x1024',
      negativePrompt: 'cartoon, anime, painting, illustration, blurry, distorted',
      loras: ['detail_enhancer', 'skin_detail'],
      loraStrengths: [0.5, 0.4]
    }
  },
  {
    id: 'photorealistic-landscape',
    name: 'Photorealistic Landscape',
    description: 'Stunning natural landscapes with cinematic quality',
    category: 'realistic',
    icon: '🏔️',
    tags: ['realistic', 'landscape', 'nature'],
    previewGradient: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
    settings: {
      model: 'realistic_vision_v5.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 35,
      cfg: 7.5,
      resolution: '1024x768',
      negativePrompt: 'people, cartoon, anime, blurry, low quality',
      loras: ['landscape_detail'],
      loraStrengths: [0.6]
    }
  },
  {
    id: 'oil-painting',
    name: 'Oil Painting',
    description: 'Classic oil painting style with visible brush strokes',
    category: 'artistic',
    icon: '🖼️',
    tags: ['artistic', 'painting', 'classical'],
    previewGradient: 'linear-gradient(135deg, #8e9eab 0%, #eef2f3 100%)',
    settings: {
      model: 'artistic_v2.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 30,
      cfg: 7.0,
      resolution: '1024x1024',
      negativePrompt: 'photorealistic, 3d, blurry, low quality',
      loras: ['oil_painting_style'],
      loraStrengths: [0.8]
    }
  },
  {
    id: 'watercolor',
    name: 'Watercolor',
    description: 'Soft watercolor painting with flowing colors',
    category: 'artistic',
    icon: '🎨',
    tags: ['artistic', 'watercolor', 'soft'],
    previewGradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    settings: {
      model: 'artistic_v2.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 28,
      cfg: 6.5,
      resolution: '1024x1024',
      negativePrompt: 'photorealistic, sharp, 3d, blurry',
      loras: ['watercolor_style'],
      loraStrengths: [0.75]
    }
  },
  {
    id: 'fantasy-epic',
    name: 'Epic Fantasy',
    description: 'Grand fantasy scenes with dramatic lighting and atmosphere',
    category: 'fantasy',
    icon: '🧙',
    tags: ['fantasy', 'epic', 'dramatic'],
    previewGradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    settings: {
      model: 'fantasy_v3.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 32,
      cfg: 8.0,
      resolution: '1024x768',
      negativePrompt: 'modern, realistic, blurry, low quality',
      loras: ['fantasy_lighting', 'epic_composition'],
      loraStrengths: [0.6, 0.5]
    }
  },
  {
    id: 'fantasy-magical',
    name: 'Magical Fantasy',
    description: 'Whimsical fantasy with glowing effects and magical elements',
    category: 'fantasy',
    icon: '✨',
    tags: ['fantasy', 'magical', 'glowing'],
    previewGradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    settings: {
      model: 'fantasy_v3.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 30,
      cfg: 7.5,
      resolution: '1024x1024',
      negativePrompt: 'dark, gritty, realistic, blurry',
      loras: ['magical_effects', 'glow'],
      loraStrengths: [0.7, 0.6]
    }
  },
  {
    id: '3d-render-realistic',
    name: '3D Realistic Render',
    description: 'High-quality 3D render with realistic materials and lighting',
    category: '3d',
    icon: '🎮',
    tags: ['3d', 'render', 'realistic'],
    previewGradient: 'linear-gradient(135deg, #4b6cb7 0%, #182848 100%)',
    settings: {
      model: '3d_render_v2.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 35,
      cfg: 7.0,
      resolution: '1024x1024',
      negativePrompt: '2d, flat, cartoon, blurry, low quality',
      loras: ['pbr_materials', '3d_lighting'],
      loraStrengths: [0.6, 0.5]
    }
  },
  {
    id: '3d-stylized',
    name: '3D Stylized',
    description: 'Stylized 3D with vibrant colors and clean shapes',
    category: '3d',
    icon: '🎲',
    tags: ['3d', 'stylized', 'colorful'],
    previewGradient: 'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)',
    settings: {
      model: '3d_stylized.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 28,
      cfg: 7.5,
      resolution: '1024x1024',
      negativePrompt: 'realistic, photorealistic, blurry, low quality',
      loras: ['stylized_3d'],
      loraStrengths: [0.7]
    }
  },
  {
    id: 'vintage-film',
    name: 'Vintage Film',
    description: 'Classic film photography with grain and vintage colors',
    category: 'vintage',
    icon: '📷',
    tags: ['vintage', 'film', 'retro'],
    previewGradient: 'linear-gradient(135deg, #d4a574 0%, #8b6f47 100%)',
    settings: {
      model: 'vintage_v2.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 30,
      cfg: 7.0,
      resolution: '1024x768',
      negativePrompt: 'modern, digital, clean, sharp',
      loras: ['film_grain', 'vintage_color'],
      loraStrengths: [0.6, 0.7]
    }
  },
  {
    id: 'vintage-poster',
    name: 'Vintage Poster',
    description: 'Retro poster art with bold colors and typography',
    category: 'vintage',
    icon: '🎪',
    tags: ['vintage', 'poster', 'retro'],
    previewGradient: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
    settings: {
      model: 'vintage_v2.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 25,
      cfg: 7.5,
      resolution: '768x1024',
      negativePrompt: 'modern, photorealistic, 3d, blurry',
      loras: ['poster_style', 'retro_colors'],
      loraStrengths: [0.8, 0.6]
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Futuristic cyberpunk aesthetic with neon lights',
    category: 'artistic',
    icon: '🌃',
    tags: ['cyberpunk', 'neon', 'futuristic'],
    previewGradient: 'linear-gradient(135deg, #ff00cc 0%, #333399 100%)',
    settings: {
      model: 'cyberpunk_v2.safetensors',
      sampler: 'dpm++_2m',
      scheduler: 'karras',
      steps: 32,
      cfg: 8.0,
      resolution: '1024x768',
      negativePrompt: 'natural, vintage, blurry, low quality',
      loras: ['neon_lights', 'cyberpunk_style'],
      loraStrengths: [0.7, 0.8]
    }
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Clean minimalist design with simple shapes and colors',
    category: 'artistic',
    icon: '⚪',
    tags: ['minimalist', 'clean', 'simple'],
    previewGradient: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
    settings: {
      model: 'artistic_v2.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 25,
      cfg: 6.0,
      resolution: '1024x1024',
      negativePrompt: 'detailed, complex, busy, cluttered',
      loras: ['minimalist_style'],
      loraStrengths: [0.8]
    }
  },
  {
    id: 'comic-book',
    name: 'Comic Book',
    description: 'Classic comic book style with bold lines and colors',
    category: 'artistic',
    icon: '💥',
    tags: ['comic', 'bold', 'graphic'],
    previewGradient: 'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)',
    settings: {
      model: 'comic_v2.safetensors',
      sampler: 'euler_a',
      scheduler: 'normal',
      steps: 28,
      cfg: 7.5,
      resolution: '768x1024',
      negativePrompt: 'photorealistic, soft, blurry, low quality',
      loras: ['comic_style', 'bold_lines'],
      loraStrengths: [0.8, 0.6]
    }
  }
];

/**
 * Get preset by ID
 */
export function getPresetById(id) {
  return stylePresets.find(p => p.id === id);
}

/**
 * Get presets by category
 */
export function getPresetsByCategory(category) {
  if (category === 'all') {
    return stylePresets;
  }
  return stylePresets.filter(p => p.category === category);
}

/**
 * Get preset categories
 */
export function getPresetCategories() {
  const categories = new Set(stylePresets.map(p => p.category));
  return Array.from(categories);
}

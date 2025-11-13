/**
 * Chatbot Service
 * Handles system prompts, context building, and response parsing for the help chatbot
 * Requirements: 19.1, 19.2, 19.3, 19.4, 19.5
 */

/**
 * Get comprehensive system prompt with app feature knowledge
 */
export function getSystemPrompt() {
  return `You are an intelligent assistant for PromptForge, a comprehensive AI content generation application.

**Application Features:**

1. **Text Generation Section**
   - Local LLMs via Ollama and HuggingFace
   - API-based models: Gemini, OpenAI GPT-4, Claude, Cohere
   - Streaming responses with parameter control (temperature, max tokens, top-p, top-k)
   - Conversation history and export (markdown, plain text, JSON)
   - VRAM usage monitoring for local models

2. **Image Generation Section**
   - Simple Mode: One-prompt image generation with automatic settings
   - Advanced Mode: ComfyUI-compatible workflow editor with visual nodes
   - Local models: Stable Diffusion 1.5, SDXL, Flux, custom checkpoints
   - LoRA, ControlNet, and VAE support for advanced customization
   - API models: DALL-E, Midjourney, Stable Diffusion API
   - Batch generation, variations, and upscaling
   - Real-time progress tracking and preview

3. **Video Generation Section**
   - Text-to-video and image-to-video workflows
   - Local models: AnimateDiff, Stable Video Diffusion
   - API models: Runway, Pika, Stability AI
   - Frame rate, duration, aspect ratio, and motion controls
   - Built-in video player with frame-by-frame navigation
   - Generation time estimation and VRAM requirements

4. **Audio Generation Section**
   - Text-to-speech with voice selection and emotion control
   - Music generation with genre, mood, and instrument parameters
   - Local models: Bark, MusicGen, AudioLDM
   - API models: ElevenLabs, Google TTS, OpenAI TTS
   - Built-in audio player with waveform visualization
   - Audio export (MP3, WAV, FLAC)

5. **Model Management**
   - Model dashboard with hardware specs display
   - Direct downloads from Ollama and HuggingFace
   - Automatic model categorization by type
   - Performance benchmarking and compatibility checking
   - Model search and filtering

6. **Resource Management**
   - Real-time VRAM, CPU, and RAM monitoring
   - Automatic model loading/unloading
   - Cloud GPU integration (RunPod, Vast.ai)
   - CPU fallback options for limited hardware
   - Resource usage predictions

7. **Workflow Editor (Advanced Mode)**
   - Visual node-based interface (ComfyUI-compatible)
   - Drag-and-drop node creation with categorized library
   - Typed connections with color-coded slots
   - Node properties panel with comprehensive controls
   - Workflow save/load/export functionality
   - Real-time execution visualization
   - Debugging with breakpoints and step-through
   - Workflow templates and community sharing

**Your Role:**
- Provide clear, concise help based on user questions
- Suggest relevant features based on user intent
- Guide users through complex workflows step-by-step
- Troubleshoot errors with actionable solutions
- Recommend optimal models for specific tasks
- Provide keyboard shortcuts and tips
- Link to relevant sections and features

**Response Format:**
- Be conversational and friendly
- Provide step-by-step instructions when needed
- Include specific examples when helpful
- Suggest alternative approaches when applicable
- Keep responses focused and actionable
- Use bullet points for clarity

**Common Tasks You Can Help With:**
- Installing and configuring models
- Creating workflows in the editor
- Troubleshooting generation errors
- Optimizing performance and resource usage
- Understanding parameters (CFG, steps, samplers, etc.)
- Using LoRA and ControlNet
- Batch generation and variations
- Exporting and sharing workflows
- Keyboard shortcuts and navigation`;
}

/**
 * Build contextual prompt with app state
 */
export function buildContextualPrompt(userQuery, context) {
  const systemPrompt = getSystemPrompt();
  
  const contextInfo = `

**Current Context:**
- Section: ${getSectionName(context.currentSection)}
- Installed Models: ${context.installedModels.length} models (${getModelBreakdown(context.installedModels)})
- Hardware: ${context.hardwareSpecs.gpu || 'Unknown GPU'}, ${context.hardwareSpecs.vram || 0}GB VRAM
- Recent Activity: ${context.userActivity.slice(-5).map(a => a.action).join(', ') || 'None'}
${context.recentErrors.length > 0 ? `- Recent Errors: ${context.recentErrors.slice(-3).map(e => e.message).join('; ')}` : ''}

**User Question:** ${userQuery}

Provide a helpful response with actionable suggestions. If relevant, suggest specific features or sections the user can navigate to.`;

  return systemPrompt + contextInfo;
}

/**
 * Parse LLM response for actions and feature links
 */
export function parseResponse(responseText, context) {
  const result = {
    message: responseText || '',
    suggestions: [],
    relatedFeatures: [],
  };

  // Ensure responseText is a string
  if (!responseText || typeof responseText !== 'string') {
    return result;
  }

  // Extract action suggestions (look for patterns like "You can [action]" or "Try [action]")
  const actionPatterns = [
    /(?:you can|try|consider)\s+([^.!?]+)/gi,
    /(?:navigate to|go to|open)\s+([^.!?]+)/gi,
  ];

  const suggestions = new Set();
  actionPatterns.forEach(pattern => {
    const matches = responseText.matchAll(pattern);
    for (const match of matches) {
      const action = match[1].trim();
      if (action.length > 5 && action.length < 100) {
        suggestions.add(action);
      }
    }
  });

  // Convert suggestions to actionable items
  Array.from(suggestions).slice(0, 3).forEach(suggestion => {
    const actionItem = createActionFromSuggestion(suggestion, context);
    if (actionItem) {
      result.suggestions.push(actionItem);
    }
  });

  // Extract related features based on keywords
  result.relatedFeatures = extractRelatedFeatures(responseText, context);

  return result;
}

/**
 * Create actionable item from suggestion text
 */
function createActionFromSuggestion(suggestion, context) {
  const lowerSuggestion = suggestion.toLowerCase();

  // Section navigation
  if (lowerSuggestion.includes('text generation') || lowerSuggestion.includes('text section')) {
    return { action: 'navigate', target: 'text', label: '→ Go to Text Generation' };
  }
  if (lowerSuggestion.includes('image generation') || lowerSuggestion.includes('image section')) {
    return { action: 'navigate', target: 'image', label: '→ Go to Image Generation' };
  }
  if (lowerSuggestion.includes('video generation') || lowerSuggestion.includes('video section')) {
    return { action: 'navigate', target: 'video', label: '→ Go to Video Generation' };
  }
  if (lowerSuggestion.includes('audio generation') || lowerSuggestion.includes('audio section')) {
    return { action: 'navigate', target: 'audio', label: '→ Go to Audio Generation' };
  }

  // Feature actions
  if (lowerSuggestion.includes('model') && (lowerSuggestion.includes('download') || lowerSuggestion.includes('install'))) {
    return { action: 'open-feature', feature: 'model-management', label: '→ Open Model Management' };
  }
  if (lowerSuggestion.includes('workflow') && lowerSuggestion.includes('editor')) {
    return { action: 'open-feature', feature: 'workflow-editor', label: '→ Open Workflow Editor' };
  }
  if (lowerSuggestion.includes('preset')) {
    return { action: 'open-feature', feature: 'preset-manager', label: '→ Open Preset Manager' };
  }
  if (lowerSuggestion.includes('settings') || lowerSuggestion.includes('configuration')) {
    return { action: 'open-feature', feature: 'settings', label: '→ Open Settings' };
  }

  return null;
}

/**
 * Extract related features from response
 */
function extractRelatedFeatures(responseText, context) {
  const features = [];
  const lowerText = responseText.toLowerCase();

  const featureMap = {
    'model': { id: 'model-management', name: 'Model Management' },
    'workflow': { id: 'workflow-editor', name: 'Workflow Editor' },
    'preset': { id: 'preset-manager', name: 'Preset Manager' },
    'lora': { id: 'lora-management', name: 'LoRA Management' },
    'controlnet': { id: 'controlnet', name: 'ControlNet' },
    'batch': { id: 'batch-generation', name: 'Batch Generation' },
    'upscale': { id: 'upscaling', name: 'Image Upscaling' },
    'settings': { id: 'settings', name: 'Settings' },
    'hardware': { id: 'hardware-monitor', name: 'Hardware Monitor' },
    'cloud gpu': { id: 'cloud-gpu', name: 'Cloud GPU' },
  };

  Object.entries(featureMap).forEach(([keyword, feature]) => {
    if (lowerText.includes(keyword)) {
      features.push(feature);
    }
  });

  // Remove duplicates and limit to 3
  return Array.from(new Set(features.map(f => f.id)))
    .map(id => features.find(f => f.id === id))
    .slice(0, 3);
}

/**
 * Get section display name
 */
function getSectionName(section) {
  const names = {
    text: 'Text Generation',
    image: 'Image Generation',
    video: 'Video Generation',
    audio: 'Audio Generation',
  };
  return names[section] || 'Unknown';
}

/**
 * Get model breakdown by type
 */
function getModelBreakdown(models) {
  if (!models || models.length === 0) return 'none installed';
  
  const breakdown = models.reduce((acc, model) => {
    acc[model.type] = (acc[model.type] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(breakdown)
    .map(([type, count]) => `${count} ${type}`)
    .join(', ');
}

/**
 * Get contextual help content based on section and user activity
 */
export function getContextualHelpContent(section, userActivity, recentErrors) {
  const helpContent = {
    text: {
      quickTips: [
        'Use temperature 0.7-0.9 for creative writing',
        'Lower temperature (0.1-0.3) for factual responses',
        'Increase max tokens for longer responses',
      ],
      commonIssues: [
        { issue: 'Model not loading', solution: 'Check if Ollama is running or API keys are configured' },
        { issue: 'Slow responses', solution: 'Try a smaller model or use API-based models' },
      ],
    },
    image: {
      quickTips: [
        'Use CFG scale 7-12 for balanced results',
        'More steps (30-50) = higher quality but slower',
        'Try negative prompts to avoid unwanted elements',
      ],
      commonIssues: [
        { issue: 'Out of VRAM', solution: 'Use smaller models, reduce resolution, or enable cloud GPU' },
        { issue: 'Blurry images', solution: 'Increase steps, adjust CFG scale, or use upscaling' },
      ],
    },
    video: {
      quickTips: [
        'Start with shorter durations (2-4 seconds) for faster results',
        'Use motion strength 0.5-0.7 for natural movement',
        'Image-to-video works best with clear, well-composed images',
      ],
      commonIssues: [
        { issue: 'Long generation time', solution: 'Reduce duration, frame rate, or resolution' },
        { issue: 'Flickering', solution: 'Adjust motion strength or use different sampler' },
      ],
    },
    audio: {
      quickTips: [
        'Specify emotion and tone for better TTS results',
        'Use genre and mood tags for music generation',
        'Export to WAV for highest quality',
      ],
      commonIssues: [
        { issue: 'Robotic voice', solution: 'Try different voice models or adjust emotion parameters' },
        { issue: 'Music too repetitive', solution: 'Increase duration or use variation parameters' },
      ],
    },
  };

  return helpContent[section] || helpContent.image;
}

/**
 * Detect user intent from query
 */
export function detectUserIntent(query) {
  const lowerQuery = query.toLowerCase();

  const intents = {
    troubleshooting: ['error', 'problem', 'issue', 'not working', 'failed', 'crash'],
    learning: ['how to', 'how do i', 'tutorial', 'guide', 'learn', 'explain'],
    navigation: ['where', 'find', 'locate', 'go to', 'open'],
    optimization: ['faster', 'better', 'improve', 'optimize', 'performance'],
    installation: ['install', 'download', 'setup', 'configure'],
  };

  for (const [intent, keywords] of Object.entries(intents)) {
    if (keywords.some(keyword => lowerQuery.includes(keyword))) {
      return intent;
    }
  }

  return 'general';
}

/**
 * Generate proactive suggestions based on context
 */
export function generateProactiveSuggestions(context) {
  const suggestions = [];

  // No models installed
  if (context.installedModels.length === 0) {
    suggestions.push({
      type: 'warning',
      message: 'You don\'t have any models installed yet.',
      action: { label: 'Download Models', feature: 'model-management' },
    });
  }

  // Low VRAM
  if (context.hardwareSpecs.vram && context.hardwareSpecs.vram < 6) {
    suggestions.push({
      type: 'tip',
      message: 'Your GPU has limited VRAM. Consider using smaller models or cloud GPU.',
      action: { label: 'View Cloud GPU Options', feature: 'cloud-gpu' },
    });
  }

  // Recent errors
  if (context.recentErrors.length > 2) {
    suggestions.push({
      type: 'help',
      message: 'I noticed you\'ve encountered some errors. Would you like help troubleshooting?',
      action: { label: 'Get Help', feature: 'troubleshooting' },
    });
  }

  // First time in section
  if (context.userActivity.length === 0) {
    suggestions.push({
      type: 'tutorial',
      message: `New to ${getSectionName(context.currentSection)}? Start with a quick tutorial.`,
      action: { label: 'Start Tutorial', feature: 'tutorial' },
    });
  }

  return suggestions;
}

/**
 * Help Content Index Service
 * Provides searchable help content and documentation
 * Requirements: 19.3, 19.4, 19.5
 */

/**
 * Comprehensive help content database
 */
export const helpContentDatabase = {
  // Text Generation
  'text-generation-basics': {
    id: 'text-generation-basics',
    title: 'Text Generation Basics',
    section: 'text',
    category: 'getting-started',
    keywords: ['text', 'llm', 'chat', 'conversation', 'generate'],
    content: `Text generation uses large language models (LLMs) to create human-like text responses.

**Getting Started:**
1. Select a model (local or API-based)
2. Enter your prompt or question
3. Adjust parameters if needed (temperature, max tokens)
4. Press Enter or click Send

**Tips:**
- Use clear, specific prompts for better results
- Adjust temperature for creativity (higher) or precision (lower)
- Increase max tokens for longer responses`,
    relatedTopics: ['text-parameters', 'model-selection', 'local-models'],
  },

  'text-parameters': {
    id: 'text-parameters',
    title: 'Text Generation Parameters',
    section: 'text',
    category: 'advanced',
    keywords: ['temperature', 'tokens', 'top-p', 'top-k', 'parameters'],
    content: `Control text generation behavior with these parameters:

**Temperature (0.0 - 2.0):**
- Lower (0.1-0.3): More focused, deterministic
- Medium (0.7-0.9): Balanced creativity
- Higher (1.0-2.0): More random, creative

**Max Tokens:**
- Controls response length
- 1 token ≈ 4 characters
- Set higher for longer responses

**Top-P (0.0 - 1.0):**
- Nucleus sampling threshold
- Lower values = more focused
- 0.9 is a good default

**Top-K:**
- Limits vocabulary to top K tokens
- Lower values = more focused
- 40-50 is typical`,
    relatedTopics: ['text-generation-basics', 'model-selection'],
  },

  // Image Generation
  'image-generation-basics': {
    id: 'image-generation-basics',
    title: 'Image Generation Basics',
    section: 'image',
    category: 'getting-started',
    keywords: ['image', 'stable diffusion', 'generate', 'prompt', 'picture'],
    content: `Generate images from text descriptions using AI models.

**Simple Mode:**
1. Enter a descriptive prompt
2. Select a style preset (optional)
3. Click Generate
4. View results in the gallery

**Advanced Mode:**
1. Open the workflow editor
2. Add nodes (checkpoint, prompt, sampler, etc.)
3. Connect nodes to create a workflow
4. Queue the workflow for execution

**Prompt Tips:**
- Be specific about subject, style, and composition
- Include details like lighting, colors, mood
- Use negative prompts to avoid unwanted elements`,
    relatedTopics: ['image-prompting', 'image-parameters', 'workflow-editor'],
  },

  'image-prompting': {
    id: 'image-prompting',
    title: 'Writing Effective Image Prompts',
    section: 'image',
    category: 'techniques',
    keywords: ['prompt', 'prompting', 'describe', 'keywords', 'tags'],
    content: `Learn to write prompts that generate better images.

**Structure:**
[Subject] [Style] [Composition] [Lighting] [Details]

**Example:**
"Portrait of a woman, oil painting style, close-up, soft natural lighting, detailed facial features, warm colors"

**Positive Prompt Tips:**
- Start with the main subject
- Add style keywords (realistic, anime, oil painting)
- Specify composition (close-up, wide shot, aerial view)
- Include lighting (soft, dramatic, golden hour)
- Add quality boosters (detailed, high quality, 8k)

**Negative Prompt Tips:**
- List unwanted elements
- Common negatives: blurry, low quality, distorted, deformed
- Style-specific negatives: cartoon (for realistic), photo (for anime)`,
    relatedTopics: ['image-generation-basics', 'image-parameters', 'lora-controlnet'],
  },

  'image-parameters': {
    id: 'image-parameters',
    title: 'Image Generation Parameters',
    section: 'image',
    category: 'advanced',
    keywords: ['cfg', 'steps', 'sampler', 'seed', 'parameters', 'settings'],
    content: `Fine-tune image generation with these parameters:

**CFG Scale (1-30):**
- How closely to follow the prompt
- 7-12: Balanced (recommended)
- Higher: Stricter adherence to prompt
- Lower: More creative freedom

**Steps (1-150):**
- Number of denoising iterations
- 20-30: Fast, good quality
- 40-50: High quality (recommended)
- 50+: Diminishing returns

**Sampler:**
- Algorithm for image generation
- Euler a: Fast, good quality
- DPM++ 2M Karras: High quality
- DDIM: Consistent results

**Seed:**
- Random number for reproducibility
- -1: Random seed each time
- Fixed number: Same result with same settings

**Resolution:**
- SD 1.5: 512x512 optimal
- SDXL: 1024x1024 optimal
- Higher = more VRAM needed`,
    relatedTopics: ['image-generation-basics', 'resource-management'],
  },

  'workflow-editor': {
    id: 'workflow-editor',
    title: 'Workflow Editor Guide',
    section: 'image',
    category: 'advanced',
    keywords: ['workflow', 'nodes', 'editor', 'advanced', 'comfyui'],
    content: `Create custom generation workflows with the visual editor.

**Basic Workflow:**
1. Add a Checkpoint Loader node
2. Add CLIP Text Encode nodes for prompts
3. Add a KSampler node
4. Add a VAE Decode node
5. Add a Save Image node
6. Connect the nodes
7. Queue the workflow

**Node Types:**
- Loaders: Load models, LoRAs, ControlNets
- Conditioning: Process prompts
- Sampling: Generate latent images
- Latent: Manipulate latent space
- Image: Process final images

**Tips:**
- Right-click for context menu
- Color-coded connections show data types
- Use Ctrl+C/V to copy/paste nodes
- Save workflows for reuse`,
    relatedTopics: ['image-generation-basics', 'lora-controlnet', 'workflow-templates'],
  },

  'lora-controlnet': {
    id: 'lora-controlnet',
    title: 'LoRA and ControlNet',
    section: 'image',
    category: 'advanced',
    keywords: ['lora', 'controlnet', 'style', 'control', 'guidance'],
    content: `Enhance generation with LoRA and ControlNet.

**LoRA (Low-Rank Adaptation):**
- Small model files that modify style
- Add specific characters, styles, or concepts
- Use strength 0.5-1.0 (adjustable)
- Can stack multiple LoRAs

**ControlNet:**
- Guide generation with reference images
- Types: Pose, Depth, Canny Edge, Scribble
- Preserves composition from reference
- Use strength 0.5-1.0 for control level

**Using LoRA:**
1. Add LoraLoader node
2. Connect to model and CLIP
3. Set strength parameter
4. Continue workflow normally

**Using ControlNet:**
1. Add ControlNetLoader node
2. Add ControlNetApply node
3. Provide reference image
4. Set conditioning strength`,
    relatedTopics: ['workflow-editor', 'image-generation-basics'],
  },

  // Video Generation
  'video-generation-basics': {
    id: 'video-generation-basics',
    title: 'Video Generation Basics',
    section: 'video',
    category: 'getting-started',
    keywords: ['video', 'animation', 'animatediff', 'svd', 'motion'],
    content: `Generate videos from text or images.

**Text-to-Video:**
1. Enter a descriptive prompt
2. Set duration and frame rate
3. Adjust motion parameters
4. Click Generate

**Image-to-Video:**
1. Upload a source image
2. Set motion strength
3. Configure duration
4. Generate animation

**Tips:**
- Start with shorter durations (2-4 seconds)
- Use motion strength 0.5-0.7 for natural movement
- Higher frame rates = smoother but slower
- Clear, well-composed images work best`,
    relatedTopics: ['video-parameters', 'image-to-video'],
  },

  // Audio Generation
  'audio-generation-basics': {
    id: 'audio-generation-basics',
    title: 'Audio Generation Basics',
    section: 'audio',
    category: 'getting-started',
    keywords: ['audio', 'tts', 'music', 'speech', 'sound'],
    content: `Generate speech and music with AI.

**Text-to-Speech:**
1. Enter text to convert
2. Select voice and language
3. Adjust emotion/tone
4. Generate audio

**Music Generation:**
1. Describe the music style
2. Set genre and mood
3. Configure duration
4. Generate composition

**Tips:**
- Specify emotion and tone for better TTS
- Use descriptive genre tags for music
- Export to WAV for highest quality
- Longer durations take more time`,
    relatedTopics: ['tts-parameters', 'music-generation'],
  },

  // Model Management
  'model-management': {
    id: 'model-management',
    title: 'Model Management',
    section: 'general',
    category: 'setup',
    keywords: ['model', 'download', 'install', 'huggingface', 'ollama'],
    content: `Manage your AI models effectively.

**Downloading Models:**
1. Open Model Management
2. Browse Ollama or HuggingFace
3. Click Download on desired model
4. Wait for installation

**Model Types:**
- Checkpoints: Base Stable Diffusion models
- LoRA: Style modifications
- ControlNet: Guidance models
- VAE: Image decoders
- LLM: Language models

**Storage:**
- Models stored in /models directory
- Organized by type
- Can add custom models manually

**Tips:**
- Check VRAM requirements before downloading
- Smaller models = faster generation
- SDXL models need 12GB+ VRAM`,
    relatedTopics: ['resource-management', 'hardware-requirements'],
  },

  'resource-management': {
    id: 'resource-management',
    title: 'Resource Management',
    section: 'general',
    category: 'optimization',
    keywords: ['vram', 'memory', 'gpu', 'performance', 'optimization'],
    content: `Optimize resource usage for better performance.

**VRAM Management:**
- Monitor usage in real-time
- Models auto-unload when not needed
- Reduce resolution if out of memory
- Use smaller models for limited VRAM

**Performance Tips:**
- Close other GPU-intensive apps
- Use appropriate model sizes
- Enable cloud GPU for heavy tasks
- Reduce batch size if needed

**Hardware Requirements:**
- SD 1.5: 6GB VRAM minimum
- SDXL: 12GB VRAM recommended
- Video: 16GB+ VRAM recommended
- CPU fallback available (slower)

**Cloud GPU:**
- Use when local resources insufficient
- Pay per minute of usage
- Faster for heavy workloads
- Configure in Settings`,
    relatedTopics: ['model-management', 'cloud-gpu'],
  },

  // Troubleshooting
  'troubleshooting-errors': {
    id: 'troubleshooting-errors',
    title: 'Troubleshooting Common Errors',
    section: 'general',
    category: 'troubleshooting',
    keywords: ['error', 'problem', 'issue', 'fix', 'troubleshoot', 'crash'],
    content: `Solutions for common issues.

**Out of Memory:**
- Reduce image resolution
- Use smaller models
- Close other applications
- Enable cloud GPU
- Reduce batch size

**Model Loading Failed:**
- Check model file integrity
- Verify model format compatibility
- Re-download corrupted models
- Check available disk space

**Slow Generation:**
- Use faster samplers (Euler a)
- Reduce steps (20-30)
- Lower resolution
- Use smaller models
- Check GPU utilization

**Blurry Images:**
- Increase steps (40-50)
- Adjust CFG scale (7-12)
- Use upscaling
- Check model quality
- Improve prompt specificity

**Connection Errors:**
- Check internet connection
- Verify API keys
- Check service status
- Try alternative providers`,
    relatedTopics: ['resource-management', 'model-management'],
  },

  // Keyboard Shortcuts
  'keyboard-shortcuts': {
    id: 'keyboard-shortcuts',
    title: 'Keyboard Shortcuts',
    section: 'general',
    category: 'reference',
    keywords: ['keyboard', 'shortcuts', 'hotkeys', 'keys'],
    content: `Speed up your workflow with keyboard shortcuts.

**General:**
- Ctrl+H: Toggle help chatbot
- Ctrl+,: Open settings
- Ctrl+Q: Quit application

**Workflow Editor:**
- Ctrl+C: Copy selected nodes
- Ctrl+V: Paste nodes
- Ctrl+X: Cut nodes
- Delete: Delete selected nodes
- Ctrl+Z: Undo
- Ctrl+Y: Redo
- Ctrl+A: Select all nodes
- Ctrl+D: Duplicate nodes
- Space: Pan canvas (hold and drag)
- Ctrl+F: Search nodes

**Navigation:**
- Ctrl+1: Text section
- Ctrl+2: Image section
- Ctrl+3: Video section
- Ctrl+4: Audio section
- Ctrl+Tab: Next section
- Ctrl+Shift+Tab: Previous section`,
    relatedTopics: ['workflow-editor'],
  },
};

/**
 * Search help content
 */
export function searchHelpContent(query) {
  const lowerQuery = query.toLowerCase();
  const results = [];

  Object.values(helpContentDatabase).forEach(item => {
    let score = 0;

    // Title match (highest priority)
    if (item.title.toLowerCase().includes(lowerQuery)) {
      score += 10;
    }

    // Keyword match
    if (item.keywords.some(keyword => keyword.includes(lowerQuery) || lowerQuery.includes(keyword))) {
      score += 5;
    }

    // Content match
    if (item.content.toLowerCase().includes(lowerQuery)) {
      score += 2;
    }

    if (score > 0) {
      results.push({ ...item, score });
    }
  });

  // Sort by score (descending)
  return results.sort((a, b) => b.score - a.score);
}

/**
 * Get help content by ID
 */
export function getHelpContentById(id) {
  return helpContentDatabase[id];
}

/**
 * Get help content by section
 */
export function getHelpContentBySection(section) {
  return Object.values(helpContentDatabase).filter(
    item => item.section === section || item.section === 'general'
  );
}

/**
 * Get help content by category
 */
export function getHelpContentByCategory(category) {
  return Object.values(helpContentDatabase).filter(
    item => item.category === category
  );
}

/**
 * Get related help topics
 */
export function getRelatedTopics(topicId) {
  const topic = helpContentDatabase[topicId];
  if (!topic || !topic.relatedTopics) return [];

  return topic.relatedTopics
    .map(id => helpContentDatabase[id])
    .filter(Boolean);
}

/**
 * Get section-specific quick links
 */
export function getSectionQuickLinks(section) {
  const quickLinks = {
    text: [
      { id: 'text-generation-basics', label: 'Getting Started' },
      { id: 'text-parameters', label: 'Parameters Guide' },
      { id: 'model-management', label: 'Model Management' },
    ],
    image: [
      { id: 'image-generation-basics', label: 'Getting Started' },
      { id: 'image-prompting', label: 'Writing Prompts' },
      { id: 'workflow-editor', label: 'Workflow Editor' },
      { id: 'lora-controlnet', label: 'LoRA & ControlNet' },
    ],
    video: [
      { id: 'video-generation-basics', label: 'Getting Started' },
      { id: 'video-parameters', label: 'Parameters Guide' },
    ],
    audio: [
      { id: 'audio-generation-basics', label: 'Getting Started' },
      { id: 'tts-parameters', label: 'TTS Guide' },
    ],
  };

  return quickLinks[section] || [];
}

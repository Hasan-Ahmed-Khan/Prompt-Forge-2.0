/**
 * Help Service
 * Provides contextual help, tooltips, and documentation
 */

class HelpService {
  constructor() {
    this.helpContent = new Map();
    this.tourSteps = new Map();
    this.currentTour = null;
    this.currentStep = 0;
    this.loadHelpContent();
  }
  
  /**
   * Load help content
   */
  loadHelpContent() {
    // Simple Mode Help
    this.helpContent.set('simple-mode', {
      title: 'Simple Mode',
      description: 'Generate images with a single prompt - no technical knowledge required.',
      sections: [
        {
          title: 'Getting Started',
          content: 'Simply type what you want to create in the prompt box and press Enter or click Generate.'
        },
        {
          title: 'Style Selection',
          content: 'Choose from preset styles like Anime, Realistic, or Artistic to guide the generation.'
        },
        {
          title: 'Advanced Options',
          content: 'Click "Advanced Options" to fine-tune parameters like quality, aspect ratio, and batch size.'
        }
      ],
      examples: [
        'A serene mountain landscape at sunset',
        'Anime girl with blue hair and sword',
        'Photorealistic portrait of a cat'
      ]
    });
    
    // Workflow Editor Help
    this.helpContent.set('workflow-editor', {
      title: 'Workflow Editor',
      description: 'Create complex generation workflows with full control over every parameter.',
      sections: [
        {
          title: 'Adding Nodes',
          content: 'Right-click on the canvas or use the node library on the left to add nodes to your workflow.'
        },
        {
          title: 'Connecting Nodes',
          content: 'Drag from an output slot to an input slot to create connections. Color-coded connections show data types.'
        },
        {
          title: 'Node Properties',
          content: 'Click on a node to view and edit its properties in the right panel.'
        },
        {
          title: 'Executing Workflows',
          content: 'Click "Queue Prompt" to execute your workflow. Watch real-time progress as each node processes.'
        }
      ],
      shortcuts: [
        { key: 'Ctrl+C', action: 'Copy selected nodes' },
        { key: 'Ctrl+V', action: 'Paste nodes' },
        { key: 'Delete', action: 'Delete selected nodes' },
        { key: 'Ctrl+Z', action: 'Undo' },
        { key: 'Ctrl+Y', action: 'Redo' },
        { key: 'Space', action: 'Pan canvas' }
      ]
    });
    
    // Model Management Help
    this.helpContent.set('model-management', {
      title: 'Model Management',
      description: 'Manage your AI models, download new ones, and monitor system resources.',
      sections: [
        {
          title: 'Installed Models',
          content: 'View all locally installed models with their size, type, and performance metrics.'
        },
        {
          title: 'Downloading Models',
          content: 'Browse available models from Ollama and HuggingFace. Click "Download" to install.'
        },
        {
          title: 'Hardware Monitoring',
          content: 'Monitor GPU VRAM, CPU usage, and system memory in real-time.'
        }
      ]
    });
    
    // Text Generation Help
    this.helpContent.set('text-generation', {
      title: 'Text Generation',
      description: 'Generate text using local or API-based language models.',
      sections: [
        {
          title: 'Model Selection',
          content: 'Choose between local models (Ollama, HuggingFace) or API models (Gemini, OpenAI, Claude).'
        },
        {
          title: 'Parameters',
          content: 'Adjust temperature, max tokens, top-p, and top-k to control generation behavior.'
        },
        {
          title: 'Conversation History',
          content: 'Your conversation is automatically saved. Export to markdown, text, or JSON.'
        }
      ]
    });
    
    // Image Generation Help
    this.helpContent.set('image-generation', {
      title: 'Image Generation',
      description: 'Create images using Stable Diffusion and other AI models.',
      sections: [
        {
          title: 'Prompts',
          content: 'Describe what you want to create. Be specific about style, composition, and details.'
        },
        {
          title: 'Negative Prompts',
          content: 'Specify what you don\'t want in the image (e.g., "blurry, low quality").'
        },
        {
          title: 'LoRA and ControlNet',
          content: 'Use LoRA for style modifications and ControlNet for guided generation.'
        }
      ]
    });
    
    // Video Generation Help
    this.helpContent.set('video-generation', {
      title: 'Video Generation',
      description: 'Generate videos from text or images using AI models.',
      sections: [
        {
          title: 'Text-to-Video',
          content: 'Describe the video you want to create. Specify motion, camera movement, and scene details.'
        },
        {
          title: 'Image-to-Video',
          content: 'Upload an image and animate it. Control motion strength and direction.'
        },
        {
          title: 'Parameters',
          content: 'Adjust frame rate, duration, aspect ratio, and motion settings.'
        }
      ]
    });
    
    // Audio Generation Help
    this.helpContent.set('audio-generation', {
      title: 'Audio Generation',
      description: 'Generate speech, music, and sound effects using AI.',
      sections: [
        {
          title: 'Text-to-Speech',
          content: 'Convert text to natural-sounding speech. Choose voice, emotion, and language.'
        },
        {
          title: 'Music Generation',
          content: 'Create music by specifying genre, mood, instruments, and duration.'
        },
        {
          title: 'Audio Export',
          content: 'Export generated audio in MP3, WAV, or FLAC format.'
        }
      ]
    });
  }
  
  /**
   * Get help content for a section
   */
  getHelpContent(section) {
    return this.helpContent.get(section);
  }
  
  /**
   * Search help content
   */
  searchHelp(query) {
    const results = [];
    const lowerQuery = query.toLowerCase();
    
    for (const [key, content] of this.helpContent.entries()) {
      // Search in title
      if (content.title.toLowerCase().includes(lowerQuery)) {
        results.push({ section: key, type: 'title', content });
      }
      
      // Search in description
      if (content.description.toLowerCase().includes(lowerQuery)) {
        results.push({ section: key, type: 'description', content });
      }
      
      // Search in sections
      content.sections?.forEach((section, index) => {
        if (section.title.toLowerCase().includes(lowerQuery) ||
            section.content.toLowerCase().includes(lowerQuery)) {
          results.push({ section: key, type: 'section', index, content: section });
        }
      });
    }
    
    return results;
  }
  
  /**
   * Get tooltip for an element
   */
  getTooltip(elementId) {
    const tooltips = {
      'prompt-input': 'Enter your prompt here. Be specific about what you want to create.',
      'negative-prompt': 'Specify what you don\'t want in the generation.',
      'cfg-scale': 'Controls how closely the generation follows your prompt (7-15 recommended).',
      'steps': 'Number of denoising steps. More steps = higher quality but slower (20-50 recommended).',
      'seed': 'Random seed for reproducible results. Use -1 for random.',
      'batch-size': 'Number of images to generate at once.',
      'model-selector': 'Choose the AI model to use for generation.',
      'sampler': 'Sampling method affects image quality and generation speed.',
      'scheduler': 'Noise schedule affects how the image is denoised.',
      'lora-selector': 'Add LoRA models to modify the style or content.',
      'controlnet-selector': 'Use ControlNet for guided generation with reference images.',
      'vae-selector': 'VAE affects color and detail. Use default unless you have specific needs.',
      'queue-prompt': 'Add your workflow to the execution queue.',
      'save-workflow': 'Save your workflow for later use.',
      'load-workflow': 'Load a previously saved workflow.',
      'export-workflow': 'Export workflow as JSON for sharing.'
    };
    
    return tooltips[elementId] || null;
  }
  
  /**
   * Define guided tours
   */
  defineTours() {
    // Simple Mode Tour
    this.tourSteps.set('simple-mode-tour', [
      {
        target: '#prompt-input',
        title: 'Welcome to Simple Mode!',
        content: 'Start by entering what you want to create in this prompt box.',
        placement: 'bottom'
      },
      {
        target: '#style-selector',
        title: 'Choose a Style',
        content: 'Select a preset style to guide the generation. Try Anime, Realistic, or Artistic.',
        placement: 'bottom'
      },
      {
        target: '#advanced-options',
        title: 'Advanced Options',
        content: 'Click here to access advanced parameters like quality and aspect ratio.',
        placement: 'left'
      },
      {
        target: '#generate-button',
        title: 'Generate',
        content: 'Click here to start generating! Your results will appear in the gallery below.',
        placement: 'top'
      },
      {
        target: '#result-gallery',
        title: 'Results Gallery',
        content: 'Your generated images will appear here. Click on any image to view it full-size.',
        placement: 'top'
      }
    ]);
    
    // Workflow Editor Tour
    this.tourSteps.set('workflow-editor-tour', [
      {
        target: '#node-library',
        title: 'Node Library',
        content: 'Browse available nodes organized by category. Drag nodes onto the canvas to add them.',
        placement: 'right'
      },
      {
        target: '#canvas',
        title: 'Workflow Canvas',
        content: 'This is where you build your workflow. Right-click for quick actions.',
        placement: 'center'
      },
      {
        target: '#properties-panel',
        title: 'Properties Panel',
        content: 'Click on any node to view and edit its properties here.',
        placement: 'left'
      },
      {
        target: '#queue-controls',
        title: 'Queue Controls',
        content: 'Use these controls to execute, save, and load workflows.',
        placement: 'bottom'
      },
      {
        target: '#minimap',
        title: 'Minimap',
        content: 'Navigate large workflows easily with the minimap.',
        placement: 'left'
      }
    ]);
    
    // Model Management Tour
    this.tourSteps.set('model-management-tour', [
      {
        target: '#installed-models',
        title: 'Installed Models',
        content: 'View all your locally installed models with performance metrics.',
        placement: 'right'
      },
      {
        target: '#hardware-specs',
        title: 'Hardware Monitoring',
        content: 'Monitor your GPU, CPU, and memory usage in real-time.',
        placement: 'bottom'
      },
      {
        target: '#model-browser',
        title: 'Model Browser',
        content: 'Browse and download models from Ollama and HuggingFace.',
        placement: 'left'
      },
      {
        target: '#search-filter',
        title: 'Search and Filter',
        content: 'Find models by name, type, or tags.',
        placement: 'bottom'
      }
    ]);
  }
  
  /**
   * Start a guided tour
   */
  startTour(tourId) {
    const steps = this.tourSteps.get(tourId);
    if (!steps) {
      console.error(`Tour not found: ${tourId}`);
      return null;
    }
    
    this.currentTour = tourId;
    this.currentStep = 0;
    
    return {
      tourId,
      steps,
      currentStep: 0,
      totalSteps: steps.length
    };
  }
  
  /**
   * Get next tour step
   */
  nextStep() {
    if (!this.currentTour) return null;
    
    const steps = this.tourSteps.get(this.currentTour);
    if (this.currentStep < steps.length - 1) {
      this.currentStep++;
      return {
        step: steps[this.currentStep],
        currentStep: this.currentStep,
        totalSteps: steps.length
      };
    }
    
    return null;
  }
  
  /**
   * Get previous tour step
   */
  previousStep() {
    if (!this.currentTour) return null;
    
    const steps = this.tourSteps.get(this.currentTour);
    if (this.currentStep > 0) {
      this.currentStep--;
      return {
        step: steps[this.currentStep],
        currentStep: this.currentStep,
        totalSteps: steps.length
      };
    }
    
    return null;
  }
  
  /**
   * End current tour
   */
  endTour() {
    this.currentTour = null;
    this.currentStep = 0;
  }
  
  /**
   * Get community support links
   */
  getCommunityLinks() {
    return {
      discord: 'https://discord.gg/promptforge',
      github: 'https://github.com/promptforge/promptforge',
      forum: 'https://forum.promptforge.com',
      documentation: 'https://docs.promptforge.com',
      tutorials: 'https://tutorials.promptforge.com',
      youtube: 'https://youtube.com/@promptforge'
    };
  }
  
  /**
   * Get video tutorials
   */
  getVideoTutorials() {
    return [
      {
        id: 'getting-started',
        title: 'Getting Started with PromptForge',
        description: 'Learn the basics of PromptForge in 5 minutes',
        duration: '5:23',
        url: 'https://youtube.com/watch?v=example1',
        thumbnail: '/tutorials/getting-started.jpg'
      },
      {
        id: 'simple-mode',
        title: 'Simple Mode Tutorial',
        description: 'Create amazing images with just a prompt',
        duration: '8:15',
        url: 'https://youtube.com/watch?v=example2',
        thumbnail: '/tutorials/simple-mode.jpg'
      },
      {
        id: 'workflow-editor',
        title: 'Workflow Editor Basics',
        description: 'Build your first custom workflow',
        duration: '12:45',
        url: 'https://youtube.com/watch?v=example3',
        thumbnail: '/tutorials/workflow-editor.jpg'
      },
      {
        id: 'advanced-workflows',
        title: 'Advanced Workflow Techniques',
        description: 'Master complex workflows with LoRA and ControlNet',
        duration: '18:30',
        url: 'https://youtube.com/watch?v=example4',
        thumbnail: '/tutorials/advanced-workflows.jpg'
      },
      {
        id: 'model-management',
        title: 'Managing Your Models',
        description: 'Download, organize, and optimize your model library',
        duration: '10:20',
        url: 'https://youtube.com/watch?v=example5',
        thumbnail: '/tutorials/model-management.jpg'
      }
    ];
  }
  
  /**
   * Get FAQ
   */
  getFAQ() {
    return [
      {
        question: 'How do I install new models?',
        answer: 'Go to Model Management, browse available models, and click Download. Models will be automatically installed and ready to use.'
      },
      {
        question: 'What GPU do I need?',
        answer: 'For local generation, we recommend at least 6GB VRAM for SD 1.5 models, 12GB for SDXL. You can also use cloud GPU services if your hardware is limited.'
      },
      {
        question: 'Can I use PromptForge offline?',
        answer: 'Yes! Once models are downloaded, you can use PromptForge completely offline with local models.'
      },
      {
        question: 'How do I import ComfyUI workflows?',
        answer: 'In the Workflow Editor, click File > Import and select your ComfyUI JSON file. Most ComfyUI workflows are compatible.'
      },
      {
        question: 'Where are my generated images saved?',
        answer: 'Images are saved in the output folder in your PromptForge directory. You can change this location in Settings.'
      },
      {
        question: 'How do I use LoRA models?',
        answer: 'In Simple Mode, LoRAs are automatically selected based on your prompt. In Workflow Editor, add a LoraLoader node and connect it to your model.'
      },
      {
        question: 'What is ControlNet?',
        answer: 'ControlNet allows you to guide generation with reference images (pose, depth, edges, etc.). Add a ControlNet node in the Workflow Editor.'
      },
      {
        question: 'Can I generate videos?',
        answer: 'Yes! Go to the Video Generation section to create videos from text or images using AnimateDiff or Stable Video Diffusion.'
      },
      {
        question: 'How do I update PromptForge?',
        answer: 'PromptForge checks for updates automatically. When an update is available, you\'ll see a notification. Click to download and install.'
      },
      {
        question: 'Is my data private?',
        answer: 'Yes! When using local models, all processing happens on your computer. API models send data to their respective services. Check our privacy policy for details.'
      }
    ];
  }
}

// Export singleton instance
export default new HelpService();

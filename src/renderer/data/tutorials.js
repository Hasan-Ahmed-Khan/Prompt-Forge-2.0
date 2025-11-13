/**
 * Tutorial Definitions
 * Interactive tutorials for both simple and advanced modes
 */

export const simpleTutorials = [
  {
    id: 'simple-intro',
    title: 'Welcome to Simple Mode',
    description: 'Learn the basics of generating content with PromptForge',
    steps: [
      {
        title: 'Welcome to Simple Mode',
        content: 'Simple Mode makes AI content generation as easy as typing a message. Just describe what you want, and PromptForge handles all the technical details.',
        target: null,
        position: 'center',
        tips: [
          'No technical knowledge required',
          'Automatic model selection',
          'One prompt, instant results'
        ]
      },
      {
        title: 'The Prompt Input',
        content: 'This is where you describe what you want to generate. Be as detailed or as simple as you like - PromptForge will understand.',
        target: '.prompt-input',
        position: 'bottom',
        tips: [
          'Try: "anime girl with blue hair"',
          'Try: "photorealistic mountain landscape"',
          'Try: "cute cat wearing a hat"'
        ]
      },
      {
        title: 'Style Selection',
        content: 'Choose a style preset to guide the generation. PromptForge will automatically select the best models and settings.',
        target: '.style-selector',
        position: 'bottom',
        tips: [
          'Anime: Japanese animation style',
          'Realistic: Photorealistic images',
          'Artistic: Painterly and creative styles'
        ]
      },
      {
        title: 'Generation Options',
        content: 'Adjust basic options like image size and quality. Advanced settings are available if you need them.',
        target: '.generation-options',
        position: 'left',
        tips: [
          'Higher quality takes longer',
          'Batch generation creates multiple variations',
          'You can always regenerate with different settings'
        ]
      },
      {
        title: 'Generate Button',
        content: 'Click here to start generating! You\'ll see real-time progress and preview images as they\'re created.',
        target: '.generate-button',
        position: 'top',
        tips: [
          'Generation time depends on your hardware',
          'You can queue multiple generations',
          'Cancel anytime if needed'
        ]
      },
      {
        title: 'Result Gallery',
        content: 'Your generated images appear here. Click any image to view it full-size, create variations, or upscale.',
        target: '.result-gallery',
        position: 'top',
        tips: [
          'Right-click for more options',
          'Save your favorites',
          'Create variations with one click'
        ]
      }
    ]
  },
  {
    id: 'simple-advanced-options',
    title: 'Advanced Options in Simple Mode',
    description: 'Learn about advanced features available in Simple Mode',
    steps: [
      {
        title: 'Advanced Options',
        content: 'Click the "Advanced" button to access more control over your generations without leaving Simple Mode.',
        target: '.advanced-toggle',
        position: 'bottom'
      },
      {
        title: 'Negative Prompts',
        content: 'Describe what you DON\'T want in your image. This helps refine the results.',
        target: '.negative-prompt',
        position: 'bottom',
        tips: [
          'Example: "blurry, low quality, distorted"',
          'Helps avoid common issues',
          'Optional but recommended'
        ]
      },
      {
        title: 'Seed Control',
        content: 'Use the same seed to reproduce exact results. Great for making small variations.',
        target: '.seed-input',
        position: 'bottom',
        tips: [
          'Same seed = same result',
          'Leave random for variety',
          'Copy seed from good results'
        ]
      },
      {
        title: 'Batch Generation',
        content: 'Generate multiple variations at once. Each will use a different seed.',
        target: '.batch-size',
        position: 'left',
        tips: [
          'Great for exploring options',
          'Limited by your hardware',
          'Takes longer but more efficient'
        ]
      }
    ]
  }
];

export const advancedTutorials = [
  {
    id: 'advanced-intro',
    title: 'Welcome to Advanced Mode',
    description: 'Learn the basics of the workflow editor',
    steps: [
      {
        title: 'Welcome to Advanced Mode',
        content: 'Advanced Mode gives you full control with a ComfyUI-compatible workflow editor. Build complex generation pipelines with visual nodes.',
        target: null,
        position: 'center',
        tips: [
          'Full ComfyUI compatibility',
          'Visual node-based editing',
          'Save and share workflows'
        ]
      },
      {
        title: 'The Canvas',
        content: 'This is your workflow canvas. Drag to pan, scroll to zoom. Right-click for quick actions.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Middle-click to pan',
          'Scroll to zoom',
          'Right-click for context menu'
        ]
      },
      {
        title: 'Node Library',
        content: 'All available nodes are organized here by category. Drag nodes onto the canvas to use them.',
        target: '.node-library',
        position: 'right',
        tips: [
          'Search for specific nodes',
          'Organized by function',
          'Hover for descriptions'
        ]
      },
      {
        title: 'Creating Connections',
        content: 'Click and drag from an output slot to an input slot to create connections. Colors indicate data types.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Colors must match',
          'Purple = Model',
          'Yellow = CLIP',
          'Cyan = Latent'
        ]
      },
      {
        title: 'Node Properties',
        content: 'Select a node to edit its properties here. All parameters can be adjusted in real-time.',
        target: '.node-properties',
        position: 'left',
        tips: [
          'Changes apply immediately',
          'Hover for parameter descriptions',
          'Some parameters accept connections'
        ]
      },
      {
        title: 'Workflow Queue',
        content: 'Queue your workflow for execution here. Monitor progress and manage multiple generations.',
        target: '.workflow-queue',
        position: 'bottom',
        tips: [
          'Queue multiple workflows',
          'See execution progress',
          'Cancel or pause anytime'
        ]
      },
      {
        title: 'Save and Load',
        content: 'Save your workflows to reuse later or share with others. Load example workflows to get started.',
        target: '.workflow-actions',
        position: 'bottom',
        tips: [
          'Workflows are ComfyUI-compatible',
          'Export to share',
          'Import community workflows'
        ]
      }
    ]
  },
  {
    id: 'advanced-basic-workflow',
    title: 'Creating Your First Workflow',
    description: 'Build a simple text-to-image workflow',
    steps: [
      {
        title: 'Start with a Checkpoint',
        content: 'Every workflow needs a model. Drag a "Checkpoint Loader" node onto the canvas.',
        target: '.node-library',
        position: 'right',
        tips: [
          'Find it in the "Loaders" category',
          'This loads your AI model',
          'Choose your model in properties'
        ]
      },
      {
        title: 'Add Text Encoding',
        content: 'Add two "CLIP Text Encode" nodes - one for your prompt, one for negative prompt.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Positive prompt: what you want',
          'Negative prompt: what to avoid',
          'Connect both to the checkpoint\'s CLIP output'
        ]
      },
      {
        title: 'Create Empty Latent',
        content: 'Add an "Empty Latent Image" node to define your image size.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Sets width and height',
          'Batch size for multiple images',
          'Must be multiples of 8'
        ]
      },
      {
        title: 'Add the Sampler',
        content: 'Add a "KSampler" node - this is where the magic happens!',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Connect model, conditioning, and latent',
          'Adjust steps and CFG scale',
          'Choose your sampler and scheduler'
        ]
      },
      {
        title: 'Decode and Save',
        content: 'Add "VAE Decode" and "Save Image" nodes to see your results.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'VAE decodes latent to image',
          'Save Image outputs the result',
          'You can preview without saving'
        ]
      },
      {
        title: 'Execute Your Workflow',
        content: 'Click "Queue Prompt" to run your workflow. Watch the nodes light up as they execute!',
        target: '.queue-button',
        position: 'top',
        tips: [
          'Nodes execute in order',
          'See progress in real-time',
          'Results appear when complete'
        ]
      }
    ]
  },
  {
    id: 'advanced-lora-controlnet',
    title: 'Using LoRA and ControlNet',
    description: 'Learn advanced features for better control',
    steps: [
      {
        title: 'What is LoRA?',
        content: 'LoRA (Low-Rank Adaptation) adds specific styles or concepts to your model without retraining.',
        target: null,
        position: 'center',
        tips: [
          'Adds styles, characters, or concepts',
          'Small file size',
          'Can stack multiple LoRAs'
        ]
      },
      {
        title: 'Adding LoRA',
        content: 'Add a "LoRA Loader" node and connect it between your checkpoint and sampler.',
        target: '.node-library',
        position: 'right',
        tips: [
          'Choose your LoRA file',
          'Adjust strength (0-1)',
          'Can chain multiple LoRAs'
        ]
      },
      {
        title: 'What is ControlNet?',
        content: 'ControlNet lets you guide generation with reference images (poses, edges, depth, etc.).',
        target: null,
        position: 'center',
        tips: [
          'Use reference images',
          'Control poses, composition',
          'Multiple ControlNets can be combined'
        ]
      },
      {
        title: 'Adding ControlNet',
        content: 'Add "ControlNet Loader" and "ControlNet Apply" nodes. Load your control image.',
        target: '.workflow-canvas',
        position: 'center',
        tips: [
          'Choose ControlNet type',
          'Load reference image',
          'Adjust strength for control level'
        ]
      }
    ]
  }
];

export const allTutorials = [...simpleTutorials, ...advancedTutorials];

/**
 * Get tutorial by ID
 */
export function getTutorialById(id) {
  return allTutorials.find(t => t.id === id);
}

/**
 * Get tutorials by mode
 */
export function getTutorialsByMode(mode) {
  return mode === 'simple' ? simpleTutorials : advancedTutorials;
}

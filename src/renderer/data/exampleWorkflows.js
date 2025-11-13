/**
 * Example Workflow Definitions
 * Pre-built workflows for new users to get started
 */

export const exampleWorkflows = [
  {
    id: 'basic-txt2img',
    title: 'Basic Text to Image',
    description: 'Simple text-to-image generation with checkpoint, prompts, and sampler',
    category: 'txt2img',
    difficulty: 'beginner',
    icon: '🎨',
    tags: ['beginner', 'txt2img', 'basic'],
    nodeCount: 7,
    estimatedTime: '30s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'sdxl_base.safetensors' }
        },
        '2': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'beautiful landscape, mountains, sunset', clip: ['1', 0] }
        },
        '3': {
          type: 'CLIPTextEncode',
          pos: [300, 200],
          inputs: { text: 'blurry, low quality', clip: ['1', 0] }
        },
        '4': {
          type: 'EmptyLatentImage',
          pos: [300, 350],
          inputs: { width: 1024, height: 1024, batch_size: 1 }
        },
        '5': {
          type: 'KSampler',
          pos: [600, 150],
          inputs: {
            seed: 42,
            steps: 30,
            cfg: 7.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['3', 0],
            latent_image: ['4', 0]
          }
        },
        '6': {
          type: 'VAEDecode',
          pos: [900, 150],
          inputs: { samples: ['5', 0], vae: ['1', 2] }
        },
        '7': {
          type: 'SaveImage',
          pos: [1150, 150],
          inputs: { filename_prefix: 'ComfyUI', images: ['6', 0] }
        }
      }
    }
  },
  {
    id: 'anime-style',
    title: 'Anime Style Generation',
    description: 'Generate anime-style images with optimized settings',
    category: 'txt2img',
    difficulty: 'beginner',
    icon: '🎌',
    tags: ['anime', 'style', 'txt2img'],
    nodeCount: 7,
    estimatedTime: '35s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'anime_model.safetensors' }
        },
        '2': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'anime girl, blue hair, school uniform, detailed', clip: ['1', 0] }
        },
        '3': {
          type: 'CLIPTextEncode',
          pos: [300, 200],
          inputs: { text: 'realistic, 3d, blurry, low quality', clip: ['1', 0] }
        },
        '4': {
          type: 'EmptyLatentImage',
          pos: [300, 350],
          inputs: { width: 768, height: 1024, batch_size: 1 }
        },
        '5': {
          type: 'KSampler',
          pos: [600, 150],
          inputs: {
            seed: -1,
            steps: 28,
            cfg: 7.5,
            sampler_name: 'euler_a',
            scheduler: 'normal',
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['3', 0],
            latent_image: ['4', 0]
          }
        },
        '6': {
          type: 'VAEDecode',
          pos: [900, 150],
          inputs: { samples: ['5', 0], vae: ['1', 2] }
        },
        '7': {
          type: 'SaveImage',
          pos: [1150, 150],
          inputs: { filename_prefix: 'anime', images: ['6', 0] }
        }
      }
    }
  },
  {
    id: 'photorealistic',
    title: 'Photorealistic Portrait',
    description: 'High-quality photorealistic image generation with HiRes fix',
    category: 'txt2img',
    difficulty: 'intermediate',
    icon: '📸',
    tags: ['photorealistic', 'portrait', 'hires'],
    nodeCount: 10,
    estimatedTime: '60s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'realistic_vision.safetensors' }
        },
        '2': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'professional portrait, woman, detailed face, studio lighting', clip: ['1', 0] }
        },
        '3': {
          type: 'CLIPTextEncode',
          pos: [300, 200],
          inputs: { text: 'cartoon, anime, painting, blurry', clip: ['1', 0] }
        },
        '4': {
          type: 'EmptyLatentImage',
          pos: [300, 350],
          inputs: { width: 512, height: 768, batch_size: 1 }
        },
        '5': {
          type: 'KSampler',
          pos: [600, 150],
          inputs: {
            seed: -1,
            steps: 25,
            cfg: 8.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['3', 0],
            latent_image: ['4', 0]
          }
        },
        '6': {
          type: 'LatentUpscale',
          pos: [900, 150],
          inputs: { samples: ['5', 0], upscale_method: 'nearest-exact', width: 1024, height: 1536 }
        },
        '7': {
          type: 'KSampler',
          pos: [1150, 150],
          inputs: {
            seed: -1,
            steps: 15,
            cfg: 8.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            denoise: 0.5,
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['3', 0],
            latent_image: ['6', 0]
          }
        },
        '8': {
          type: 'VAEDecode',
          pos: [1450, 150],
          inputs: { samples: ['7', 0], vae: ['1', 2] }
        },
        '9': {
          type: 'SaveImage',
          pos: [1700, 150],
          inputs: { filename_prefix: 'portrait', images: ['8', 0] }
        }
      }
    }
  },
  {
    id: 'img2img-basic',
    title: 'Image to Image',
    description: 'Transform existing images with AI',
    category: 'img2img',
    difficulty: 'beginner',
    icon: '🖼️',
    tags: ['img2img', 'transform', 'beginner'],
    nodeCount: 8,
    estimatedTime: '40s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'sdxl_base.safetensors' }
        },
        '2': {
          type: 'LoadImage',
          pos: [50, 300],
          inputs: { image: 'input.png' }
        },
        '3': {
          type: 'VAEEncode',
          pos: [300, 300],
          inputs: { pixels: ['2', 0], vae: ['1', 2] }
        },
        '4': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'oil painting style, artistic', clip: ['1', 0] }
        },
        '5': {
          type: 'CLIPTextEncode',
          pos: [300, 150],
          inputs: { text: 'blurry, low quality', clip: ['1', 0] }
        },
        '6': {
          type: 'KSampler',
          pos: [600, 150],
          inputs: {
            seed: -1,
            steps: 25,
            cfg: 7.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            denoise: 0.7,
            model: ['1', 0],
            positive: ['4', 0],
            negative: ['5', 0],
            latent_image: ['3', 0]
          }
        },
        '7': {
          type: 'VAEDecode',
          pos: [900, 150],
          inputs: { samples: ['6', 0], vae: ['1', 2] }
        },
        '8': {
          type: 'SaveImage',
          pos: [1150, 150],
          inputs: { filename_prefix: 'img2img', images: ['7', 0] }
        }
      }
    }
  },
  {
    id: 'lora-example',
    title: 'LoRA Style Transfer',
    description: 'Use LoRA to add specific styles or concepts',
    category: 'txt2img',
    difficulty: 'intermediate',
    icon: '🎭',
    tags: ['lora', 'style', 'intermediate'],
    nodeCount: 8,
    estimatedTime: '35s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'sdxl_base.safetensors' }
        },
        '2': {
          type: 'LoraLoader',
          pos: [300, 100],
          inputs: { lora_name: 'style_lora.safetensors', strength_model: 0.8, strength_clip: 0.8, model: ['1', 0], clip: ['1', 1] }
        },
        '3': {
          type: 'CLIPTextEncode',
          pos: [550, 50],
          inputs: { text: 'beautiful landscape, detailed', clip: ['2', 1] }
        },
        '4': {
          type: 'CLIPTextEncode',
          pos: [550, 200],
          inputs: { text: 'blurry, low quality', clip: ['2', 1] }
        },
        '5': {
          type: 'EmptyLatentImage',
          pos: [550, 350],
          inputs: { width: 1024, height: 1024, batch_size: 1 }
        },
        '6': {
          type: 'KSampler',
          pos: [850, 150],
          inputs: {
            seed: -1,
            steps: 30,
            cfg: 7.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            model: ['2', 0],
            positive: ['3', 0],
            negative: ['4', 0],
            latent_image: ['5', 0]
          }
        },
        '7': {
          type: 'VAEDecode',
          pos: [1150, 150],
          inputs: { samples: ['6', 0], vae: ['1', 2] }
        },
        '8': {
          type: 'SaveImage',
          pos: [1400, 150],
          inputs: { filename_prefix: 'lora', images: ['7', 0] }
        }
      }
    }
  },
  {
    id: 'controlnet-pose',
    title: 'ControlNet Pose Control',
    description: 'Guide generation with pose reference images',
    category: 'advanced',
    difficulty: 'advanced',
    icon: '🕺',
    tags: ['controlnet', 'pose', 'advanced'],
    nodeCount: 10,
    estimatedTime: '50s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'sdxl_base.safetensors' }
        },
        '2': {
          type: 'LoadImage',
          pos: [50, 300],
          inputs: { image: 'pose_reference.png' }
        },
        '3': {
          type: 'ControlNetLoader',
          pos: [300, 300],
          inputs: { control_net_name: 'control_openpose.safetensors' }
        },
        '4': {
          type: 'ControlNetApply',
          pos: [550, 200],
          inputs: { strength: 0.8, conditioning: ['5', 0], control_net: ['3', 0], image: ['2', 0] }
        },
        '5': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'person dancing, detailed', clip: ['1', 1] }
        },
        '6': {
          type: 'CLIPTextEncode',
          pos: [300, 150],
          inputs: { text: 'blurry, distorted', clip: ['1', 1] }
        },
        '7': {
          type: 'EmptyLatentImage',
          pos: [550, 400],
          inputs: { width: 768, height: 1024, batch_size: 1 }
        },
        '8': {
          type: 'KSampler',
          pos: [850, 200],
          inputs: {
            seed: -1,
            steps: 30,
            cfg: 7.5,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            model: ['1', 0],
            positive: ['4', 0],
            negative: ['6', 0],
            latent_image: ['7', 0]
          }
        },
        '9': {
          type: 'VAEDecode',
          pos: [1150, 200],
          inputs: { samples: ['8', 0], vae: ['1', 2] }
        },
        '10': {
          type: 'SaveImage',
          pos: [1400, 200],
          inputs: { filename_prefix: 'controlnet', images: ['9', 0] }
        }
      }
    }
  },
  {
    id: 'upscale-4x',
    title: '4x Image Upscaling',
    description: 'Upscale images to 4x resolution with AI enhancement',
    category: 'upscaling',
    difficulty: 'intermediate',
    icon: '🔍',
    tags: ['upscale', '4x', 'enhancement'],
    nodeCount: 6,
    estimatedTime: '45s',
    workflow: {
      nodes: {
        '1': {
          type: 'LoadImage',
          pos: [50, 100],
          inputs: { image: 'input.png' }
        },
        '2': {
          type: 'UpscaleModelLoader',
          pos: [50, 250],
          inputs: { model_name: 'RealESRGAN_x4plus.pth' }
        },
        '3': {
          type: 'ImageUpscaleWithModel',
          pos: [350, 150],
          inputs: { upscale_model: ['2', 0], image: ['1', 0] }
        },
        '4': {
          type: 'ImageScale',
          pos: [650, 150],
          inputs: { upscale_method: 'lanczos', width: 2048, height: 2048, crop: 'disabled', image: ['3', 0] }
        },
        '5': {
          type: 'SaveImage',
          pos: [950, 150],
          inputs: { filename_prefix: 'upscaled', images: ['4', 0] }
        }
      }
    }
  },
  {
    id: 'batch-variations',
    title: 'Batch Variations',
    description: 'Generate multiple variations of the same prompt',
    category: 'txt2img',
    difficulty: 'beginner',
    icon: '🎲',
    tags: ['batch', 'variations', 'beginner'],
    nodeCount: 7,
    estimatedTime: '90s',
    workflow: {
      nodes: {
        '1': {
          type: 'CheckpointLoaderSimple',
          pos: [50, 100],
          inputs: { ckpt_name: 'sdxl_base.safetensors' }
        },
        '2': {
          type: 'CLIPTextEncode',
          pos: [300, 50],
          inputs: { text: 'fantasy landscape, magical', clip: ['1', 0] }
        },
        '3': {
          type: 'CLIPTextEncode',
          pos: [300, 200],
          inputs: { text: 'blurry, low quality', clip: ['1', 0] }
        },
        '4': {
          type: 'EmptyLatentImage',
          pos: [300, 350],
          inputs: { width: 1024, height: 1024, batch_size: 4 }
        },
        '5': {
          type: 'KSampler',
          pos: [600, 150],
          inputs: {
            seed: -1,
            steps: 30,
            cfg: 7.0,
            sampler_name: 'dpm++_2m',
            scheduler: 'karras',
            model: ['1', 0],
            positive: ['2', 0],
            negative: ['3', 0],
            latent_image: ['4', 0]
          }
        },
        '6': {
          type: 'VAEDecode',
          pos: [900, 150],
          inputs: { samples: ['5', 0], vae: ['1', 2] }
        },
        '7': {
          type: 'SaveImage',
          pos: [1150, 150],
          inputs: { filename_prefix: 'batch', images: ['6', 0] }
        }
      }
    }
  }
];

/**
 * Get workflow by ID
 */
export function getWorkflowById(id) {
  return exampleWorkflows.find(w => w.id === id);
}

/**
 * Get workflows by category
 */
export function getWorkflowsByCategory(category) {
  if (category === 'all') {
    return exampleWorkflows;
  }
  return exampleWorkflows.filter(w => w.category === category);
}

/**
 * Get workflows by difficulty
 */
export function getWorkflowsByDifficulty(difficulty) {
  return exampleWorkflows.filter(w => w.difficulty === difficulty);
}

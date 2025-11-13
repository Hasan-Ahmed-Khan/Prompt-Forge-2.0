/**
 * Loader Node Definitions
 * Nodes for loading models, checkpoints, LoRAs, VAEs, etc.
 */

export const loaderNodes = {
  CheckpointLoaderSimple: {
    name: 'Checkpoint Loader (Simple)',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a checkpoint model',
    inputs: [],
    outputs: [
      { id: 'model', name: 'MODEL', type: 'MODEL' },
      { id: 'clip', name: 'CLIP', type: 'CLIP' },
      { id: 'vae', name: 'VAE', type: 'VAE' },
    ],
    properties: [
      {
        id: 'ckpt_name',
        name: 'Checkpoint',
        type: 'select',
        value: 'model.safetensors',
        options: ['model.safetensors', 'sd_xl_base.safetensors', 'sd_v1-5.ckpt'],
      },
    ],
  },

  LoraLoader: {
    name: 'LoRA Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load and apply a LoRA model',
    inputs: [
      { id: 'model', name: 'model', type: 'MODEL' },
      { id: 'clip', name: 'clip', type: 'CLIP' },
    ],
    outputs: [
      { id: 'model', name: 'MODEL', type: 'MODEL' },
      { id: 'clip', name: 'CLIP', type: 'CLIP' },
    ],
    properties: [
      {
        id: 'lora_name',
        name: 'LoRA',
        type: 'select',
        value: 'lora.safetensors',
        options: ['lora.safetensors', 'style_lora.safetensors'],
      },
      {
        id: 'strength_model',
        name: 'Strength (Model)',
        type: 'float',
        value: 1.0,
        min: -20.0,
        max: 20.0,
        step: 0.01,
      },
      {
        id: 'strength_clip',
        name: 'Strength (CLIP)',
        type: 'float',
        value: 1.0,
        min: -20.0,
        max: 20.0,
        step: 0.01,
      },
    ],
  },

  LoraLoaderModelOnly: {
    name: 'LoRA Loader (Model Only)',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load LoRA and apply only to model',
    inputs: [
      { id: 'model', name: 'model', type: 'MODEL' },
    ],
    outputs: [
      { id: 'model', name: 'MODEL', type: 'MODEL' },
    ],
    properties: [
      {
        id: 'lora_name',
        name: 'LoRA',
        type: 'select',
        value: 'lora.safetensors',
        options: [],
      },
      {
        id: 'strength_model',
        name: 'Strength (Model)',
        type: 'float',
        value: 1.0,
        min: -20.0,
        max: 20.0,
        step: 0.01,
      },
    ],
  },

  VAELoader: {
    name: 'VAE Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a VAE model',
    inputs: [],
    outputs: [
      { id: 'vae', name: 'VAE', type: 'VAE' },
    ],
    properties: [
      {
        id: 'vae_name',
        name: 'VAE',
        type: 'select',
        value: 'vae.safetensors',
        options: ['vae.safetensors', 'vae-ft-mse.safetensors'],
      },
    ],
  },

  ControlNetLoader: {
    name: 'ControlNet Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a ControlNet model',
    inputs: [],
    outputs: [
      { id: 'control_net', name: 'CONTROL_NET', type: 'CONTROL_NET' },
    ],
    properties: [
      {
        id: 'control_net_name',
        name: 'ControlNet',
        type: 'select',
        value: 'control_v11p_sd15_canny.pth',
        options: ['control_v11p_sd15_canny.pth', 'control_v11p_sd15_openpose.pth'],
      },
    ],
  },

  CLIPLoader: {
    name: 'CLIP Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a CLIP text encoder model',
    inputs: [],
    outputs: [
      { id: 'clip', name: 'CLIP', type: 'CLIP' },
    ],
    properties: [
      {
        id: 'clip_name',
        name: 'CLIP Model',
        type: 'select',
        value: '',
        options: [],
      },
      {
        id: 'type',
        name: 'Type',
        type: 'select',
        value: 'stable_diffusion',
        options: ['stable_diffusion', 'stable_cascade', 'sd3', 'stable_audio'],
      },
    ],
  },

  DualCLIPLoader: {
    name: 'Dual CLIP Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load dual CLIP models for SDXL/SD3/Flux',
    inputs: [],
    outputs: [
      { id: 'clip', name: 'CLIP', type: 'CLIP' },
    ],
    properties: [
      {
        id: 'clip_name1',
        name: 'CLIP Model 1',
        type: 'select',
        value: '',
        options: [],
      },
      {
        id: 'clip_name2',
        name: 'CLIP Model 2',
        type: 'select',
        value: '',
        options: [],
      },
      {
        id: 'type',
        name: 'Type',
        type: 'select',
        value: 'sdxl',
        options: ['sdxl', 'sd3', 'flux'],
      },
    ],
  },

  UNETLoader: {
    name: 'UNET Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a UNET diffusion model',
    inputs: [],
    outputs: [
      { id: 'model', name: 'MODEL', type: 'MODEL' },
    ],
    properties: [
      {
        id: 'unet_name',
        name: 'UNET Model',
        type: 'select',
        value: '',
        options: [],
      },
      {
        id: 'weight_dtype',
        name: 'Weight Type',
        type: 'select',
        value: 'default',
        options: ['default', 'fp8_e4m3fn', 'fp8_e4m3fn_fast', 'fp8_e5m2'],
      },
    ],
  },

  CLIPVisionLoader: {
    name: 'CLIP Vision Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a CLIP vision encoder model',
    inputs: [],
    outputs: [
      { id: 'clip_vision', name: 'CLIP_VISION', type: 'CLIP_VISION' },
    ],
    properties: [
      {
        id: 'clip_name',
        name: 'CLIP Vision Model',
        type: 'select',
        value: '',
        options: [],
      },
    ],
  },

  StyleModelLoader: {
    name: 'Style Model Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a style transfer model',
    inputs: [],
    outputs: [
      { id: 'style_model', name: 'STYLE_MODEL', type: 'STYLE_MODEL' },
    ],
    properties: [
      {
        id: 'style_model_name',
        name: 'Style Model',
        type: 'select',
        value: '',
        options: [],
      },
    ],
  },

  UpscaleModelLoader: {
    name: 'Upscale Model Loader',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load an upscale model',
    inputs: [],
    outputs: [
      { id: 'upscale_model', name: 'UPSCALE_MODEL', type: 'UPSCALE_MODEL' },
    ],
    properties: [
      {
        id: 'model_name',
        name: 'Model',
        type: 'select',
        value: '',
        options: [],
      },
    ],
  },
};

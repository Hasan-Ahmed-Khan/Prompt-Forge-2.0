/**
 * Latent Node Definitions
 * Nodes for latent space operations
 */

export const latentNodes = {
  EmptyLatentImage: {
    name: 'Empty Latent Image',
    category: 'latent',
    color: '#2e7d32',
    description: 'Create an empty latent image',
    inputs: [],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 64, max: 8192, step: 8 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 64, max: 8192, step: 8 },
      { id: 'batch_size', name: 'Batch Size', type: 'int', value: 1, min: 1, max: 64 },
    ],
  },

  LatentUpscale: {
    name: 'Latent Upscale',
    category: 'latent',
    color: '#2e7d32',
    description: 'Upscale latent image',
    inputs: [{ id: 'samples', name: 'samples', type: 'LATENT' }],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'upscale_method', name: 'Upscale Method', type: 'select', value: 'nearest-exact', options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'] },
      { id: 'width', name: 'Width', type: 'int', value: 1024, min: 64, max: 8192, step: 8 },
      { id: 'height', name: 'Height', type: 'int', value: 1024, min: 64, max: 8192, step: 8 },
      { id: 'crop', name: 'Crop', type: 'select', value: 'disabled', options: ['disabled', 'center'] },
    ],
  },

  LatentUpscaleBy: {
    name: 'Latent Upscale By',
    category: 'latent',
    color: '#2e7d32',
    description: 'Upscale latent by scale factor',
    inputs: [{ id: 'samples', name: 'samples', type: 'LATENT' }],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'upscale_method', name: 'Upscale Method', type: 'select', value: 'nearest-exact', options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'] },
      { id: 'scale_by', name: 'Scale By', type: 'float', value: 1.5, min: 0.01, max: 8.0, step: 0.01 },
    ],
  },

  LatentComposite: {
    name: 'Latent Composite',
    category: 'latent',
    color: '#2e7d32',
    description: 'Composite latent images',
    inputs: [
      { id: 'samples_to', name: 'samples_to', type: 'LATENT' },
      { id: 'samples_from', name: 'samples_from', type: 'LATENT' },
    ],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
      { id: 'feather', name: 'Feather', type: 'int', value: 0, min: 0, max: 8192 },
    ],
  },

  LatentBlend: {
    name: 'Latent Blend',
    category: 'latent',
    color: '#2e7d32',
    description: 'Blend two latent images',
    inputs: [
      { id: 'samples1', name: 'samples1', type: 'LATENT' },
      { id: 'samples2', name: 'samples2', type: 'LATENT' },
    ],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'blend_factor', name: 'Blend Factor', type: 'float', value: 0.5, min: 0.0, max: 1.0, step: 0.01 },
    ],
  },

  LatentRotate: {
    name: 'Latent Rotate',
    category: 'latent',
    color: '#2e7d32',
    description: 'Rotate latent image',
    inputs: [{ id: 'samples', name: 'samples', type: 'LATENT' }],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'rotation', name: 'Rotation', type: 'select', value: 'none', options: ['none', '90 degrees', '180 degrees', '270 degrees'] },
    ],
  },

  LatentFlip: {
    name: 'Latent Flip',
    category: 'latent',
    color: '#2e7d32',
    description: 'Flip latent image',
    inputs: [{ id: 'samples', name: 'samples', type: 'LATENT' }],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'flip_method', name: 'Flip Method', type: 'select', value: 'x-axis: vertically', options: ['x-axis: vertically', 'y-axis: horizontally'] },
    ],
  },

  LatentCrop: {
    name: 'Latent Crop',
    category: 'latent',
    color: '#2e7d32',
    description: 'Crop latent image',
    inputs: [{ id: 'samples', name: 'samples', type: 'LATENT' }],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 64, max: 8192, step: 8 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 64, max: 8192, step: 8 },
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
    ],
  },

  VAEDecode: {
    name: 'VAE Decode',
    category: 'latent',
    color: '#2e7d32',
    description: 'Decode latent to image',
    inputs: [
      { id: 'samples', name: 'samples', type: 'LATENT' },
      { id: 'vae', name: 'vae', type: 'VAE' },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },

  VAEEncode: {
    name: 'VAE Encode',
    category: 'latent',
    color: '#2e7d32',
    description: 'Encode image to latent',
    inputs: [
      { id: 'pixels', name: 'pixels', type: 'IMAGE' },
      { id: 'vae', name: 'vae', type: 'VAE' },
    ],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [],
  },
};

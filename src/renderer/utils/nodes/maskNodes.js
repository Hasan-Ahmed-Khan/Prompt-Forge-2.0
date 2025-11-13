/**
 * Mask Node Definitions
 * Nodes for mask operations
 */

export const maskNodes = {
  MaskToImage: {
    name: 'Mask To Image',
    category: 'mask',
    color: '#ff9800',
    description: 'Convert mask to image',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },

  ImageToMask: {
    name: 'Image To Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Convert image to mask',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'channel', name: 'Channel', type: 'select', value: 'red', options: ['red', 'green', 'blue', 'alpha'] },
    ],
  },

  ImageColorToMask: {
    name: 'Image Color To Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Convert specific color to mask',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'color', name: 'Color', type: 'color', value: '#000000' },
    ],
  },

  SolidMask: {
    name: 'Solid Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Create a solid mask',
    inputs: [],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'value', name: 'Value', type: 'float', value: 1.0, min: 0.0, max: 1.0, step: 0.01 },
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
    ],
  },

  InvertMask: {
    name: 'Invert Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Invert mask values',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [],
  },

  CropMask: {
    name: 'Crop Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Crop mask',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
    ],
  },

  MaskComposite: {
    name: 'Mask Composite',
    category: 'mask',
    color: '#ff9800',
    description: 'Composite masks',
    inputs: [
      { id: 'destination', name: 'destination', type: 'MASK' },
      { id: 'source', name: 'source', type: 'MASK' },
    ],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'operation', name: 'Operation', type: 'select', value: 'multiply', options: ['multiply', 'add', 'subtract', 'and', 'or', 'xor'] },
    ],
  },

  FeatherMask: {
    name: 'Feather Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Feather mask edges',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'left', name: 'Left', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'top', name: 'Top', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'right', name: 'Right', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'bottom', name: 'Bottom', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
    ],
  },

  GrowMask: {
    name: 'Grow Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Grow or shrink mask',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'expand', name: 'Expand', type: 'int', value: 0, min: -8192, max: 8192, step: 1 },
      { id: 'tapered_corners', name: 'Tapered Corners', type: 'boolean', value: true },
    ],
  },

  ThresholdMask: {
    name: 'Threshold Mask',
    category: 'mask',
    color: '#ff9800',
    description: 'Apply threshold to mask',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [{ id: 'mask', name: 'MASK', type: 'MASK' }],
    properties: [
      { id: 'value', name: 'Value', type: 'float', value: 0.5, min: 0.0, max: 1.0, step: 0.01 },
    ],
  },

  MaskPreview: {
    name: 'Mask Preview',
    category: 'mask',
    color: '#ff9800',
    description: 'Preview mask',
    inputs: [{ id: 'mask', name: 'mask', type: 'MASK' }],
    outputs: [],
    properties: [],
  },

  LatentCompositeMasked: {
    name: 'Latent Composite Masked',
    category: 'mask',
    color: '#ff9800',
    description: 'Composite latents with mask',
    inputs: [
      { id: 'destination', name: 'destination', type: 'LATENT' },
      { id: 'source', name: 'source', type: 'LATENT' },
      { id: 'mask', name: 'mask', type: 'MASK', optional: true },
    ],
    outputs: [{ id: 'latent', name: 'LATENT', type: 'LATENT' }],
    properties: [
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 8 },
      { id: 'resize_source', name: 'Resize Source', type: 'boolean', value: false },
    ],
  },

  ImageCompositeMasked: {
    name: 'Image Composite Masked',
    category: 'mask',
    color: '#ff9800',
    description: 'Composite images with mask',
    inputs: [
      { id: 'destination', name: 'destination', type: 'IMAGE' },
      { id: 'source', name: 'source', type: 'IMAGE' },
      { id: 'mask', name: 'mask', type: 'MASK', optional: true },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'resize_source', name: 'Resize Source', type: 'boolean', value: false },
    ],
  },
};

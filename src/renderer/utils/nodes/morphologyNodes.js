/**
 * Morphology Node Definitions
 * Nodes for morphological operations and color space conversion
 */

export const morphologyNodes = {
  Morphology: {
    name: 'Image Morphology',
    category: 'morphology',
    color: '#9c27b0',
    description: 'Perform morphological operations',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'operation', name: 'Operation', type: 'select', value: 'erode', options: ['erode', 'dilate', 'open', 'close', 'gradient', 'bottom_hat', 'top_hat'] },
      { id: 'kernel_size', name: 'Kernel Size', type: 'int', value: 3, min: 3, max: 999, step: 1 },
    ],
  },

  ImageRGBToYUV: {
    name: 'Image RGB To YUV',
    category: 'morphology',
    color: '#9c27b0',
    description: 'Convert RGB to YUV color space',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [
      { id: 'Y', name: 'Y', type: 'IMAGE' },
      { id: 'U', name: 'U', type: 'IMAGE' },
      { id: 'V', name: 'V', type: 'IMAGE' },
    ],
    properties: [],
  },

  ImageYUVToRGB: {
    name: 'Image YUV To RGB',
    category: 'morphology',
    color: '#9c27b0',
    description: 'Convert YUV to RGB color space',
    inputs: [
      { id: 'Y', name: 'Y', type: 'IMAGE' },
      { id: 'U', name: 'U', type: 'IMAGE' },
      { id: 'V', name: 'V', type: 'IMAGE' },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },
};

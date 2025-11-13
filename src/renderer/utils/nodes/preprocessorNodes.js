/**
 * Preprocessor Node Definitions
 * ControlNet preprocessors for image analysis
 */

export const preprocessorNodes = {
  'CannyEdgePreprocessor': {
    name: 'Canny Edge',
    category: 'image/preprocessors',
    color: '#8b5cf6',
    description: 'Detect edges using Canny algorithm',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
    ],
    properties: [
      {
        id: 'low_threshold',
        name: 'Low Threshold',
        type: 'float',
        value: 0.4,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'high_threshold',
        name: 'High Threshold',
        type: 'float',
        value: 0.8,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'resolution',
        name: 'Resolution',
        type: 'int',
        value: 512,
        min: 64,
        max: 2048,
        step: 64,
      },
    ],
  },

  'LineArtPreprocessor': {
    name: 'LineArt',
    category: 'image/preprocessors',
    color: '#8b5cf6',
    description: 'Extract line art from images',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
    ],
    properties: [
      {
        id: 'coarse',
        name: 'Coarse',
        type: 'boolean',
        value: false,
      },
      {
        id: 'resolution',
        name: 'Resolution',
        type: 'int',
        value: 512,
        min: 64,
        max: 2048,
        step: 64,
      },
    ],
  },

  'LeReS-DepthMapPreprocessor': {
    name: 'LeReS Depth Map',
    category: 'image/preprocessors',
    color: '#8b5cf6',
    description: 'Generate depth maps using LeReS',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
    ],
    properties: [
      {
        id: 'rm_nearest',
        name: 'Remove Nearest',
        type: 'float',
        value: 0.0,
        min: 0.0,
        max: 100.0,
        step: 0.1,
      },
      {
        id: 'rm_background',
        name: 'Remove Background',
        type: 'float',
        value: 0.0,
        min: 0.0,
        max: 100.0,
        step: 0.1,
      },
      {
        id: 'boost',
        name: 'Boost',
        type: 'boolean',
        value: false,
      },
      {
        id: 'resolution',
        name: 'Resolution',
        type: 'int',
        value: 512,
        min: 64,
        max: 2048,
        step: 64,
      },
    ],
  },

  'MiDaS-DepthMapPreprocessor': {
    name: 'MiDaS Depth Map',
    category: 'image/preprocessors',
    color: '#8b5cf6',
    description: 'Generate depth maps using MiDaS',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
    ],
    properties: [
      {
        id: 'a',
        name: 'Alpha',
        type: 'float',
        value: 6.2,
        min: 0.0,
        max: 15.0,
        step: 0.1,
      },
      {
        id: 'bg_threshold',
        name: 'Background Threshold',
        type: 'float',
        value: 0.1,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'resolution',
        name: 'Resolution',
        type: 'int',
        value: 512,
        min: 64,
        max: 2048,
        step: 64,
      },
    ],
  },

  'OpenposePreprocessor': {
    name: 'OpenPose',
    category: 'image/preprocessors',
    color: '#8b5cf6',
    description: 'Detect human poses',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
    ],
    properties: [
      {
        id: 'detect_hand',
        name: 'Detect Hand',
        type: 'boolean',
        value: true,
      },
      {
        id: 'detect_body',
        name: 'Detect Body',
        type: 'boolean',
        value: true,
      },
      {
        id: 'detect_face',
        name: 'Detect Face',
        type: 'boolean',
        value: true,
      },
      {
        id: 'resolution',
        name: 'Resolution',
        type: 'int',
        value: 512,
        min: 64,
        max: 2048,
        step: 64,
      },
    ],
  },
};

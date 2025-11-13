/**
 * ControlNet Node Definitions
 * Nodes for ControlNet loading and application
 */

export const controlnetNodes = {
  ControlNetLoader: {
    name: 'Load ControlNet Model',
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
        options: [
          'control_v11p_sd15_canny.pth',
          'control_v11p_sd15_depth.pth',
          'control_v11p_sd15_openpose.pth',
          'control_v11p_sd15_lineart.pth',
        ],
      },
    ],
  },

  DiffControlNetLoader: {
    name: 'Load Diff ControlNet',
    category: 'loaders',
    color: '#4a7c59',
    description: 'Load a differential ControlNet model',
    inputs: [
      { id: 'model', name: 'model', type: 'MODEL' },
    ],
    outputs: [
      { id: 'control_net', name: 'CONTROL_NET', type: 'CONTROL_NET' },
    ],
    properties: [
      {
        id: 'control_net_name',
        name: 'ControlNet',
        type: 'select',
        value: 'control_v11p_sd15_canny.pth',
        options: [
          'control_v11p_sd15_canny.pth',
          'control_v11p_sd15_depth.pth',
          'control_v11p_sd15_openpose.pth',
        ],
      },
    ],
  },

  ControlNetApply: {
    name: 'Apply ControlNet',
    category: 'conditioning',
    color: '#a1b5d8',
    description: 'Apply ControlNet to conditioning',
    inputs: [
      { id: 'conditioning', name: 'conditioning', type: 'CONDITIONING' },
      { id: 'control_net', name: 'control_net', type: 'CONTROL_NET' },
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [
      {
        id: 'strength',
        name: 'Strength',
        type: 'float',
        value: 1.0,
        min: 0.0,
        max: 10.0,
        step: 0.01,
      },
    ],
  },
};

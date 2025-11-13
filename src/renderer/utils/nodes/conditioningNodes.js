/**
 * Conditioning Node Definitions
 * Nodes for text encoding and conditioning manipulation
 */

export const conditioningNodes = {
  CLIPTextEncode: {
    name: 'CLIP Text Encode',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Encode text prompt using CLIP',
    inputs: [
      { id: 'clip', name: 'clip', type: 'CLIP' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [
      {
        id: 'text',
        name: 'Text',
        type: 'multiline',
        value: '',
        description: 'Enter your prompt here',
      },
    ],
  },

  CLIPSetLastLayer: {
    name: 'CLIP Set Last Layer',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Set which CLIP layer to stop at',
    inputs: [
      { id: 'clip', name: 'clip', type: 'CLIP' },
    ],
    outputs: [
      { id: 'clip', name: 'CLIP', type: 'CLIP' },
    ],
    properties: [
      {
        id: 'stop_at_clip_layer',
        name: 'Stop at Layer',
        type: 'int',
        value: -1,
        min: -24,
        max: -1,
      },
    ],
  },

  ConditioningCombine: {
    name: 'Conditioning Combine',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Combine multiple conditioning inputs',
    inputs: [
      { id: 'conditioning_1', name: 'conditioning_1', type: 'CONDITIONING' },
      { id: 'conditioning_2', name: 'conditioning_2', type: 'CONDITIONING' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [],
  },

  ConditioningAverage: {
    name: 'Conditioning Average',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Average multiple conditioning inputs',
    inputs: [
      { id: 'conditioning_to', name: 'conditioning_to', type: 'CONDITIONING' },
      { id: 'conditioning_from', name: 'conditioning_from', type: 'CONDITIONING' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [
      {
        id: 'conditioning_to_strength',
        name: 'Strength (To)',
        type: 'float',
        value: 1.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
    ],
  },

  ConditioningConcat: {
    name: 'Conditioning Concat',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Concatenate conditioning tensors',
    inputs: [
      { id: 'conditioning_to', name: 'conditioning_to', type: 'CONDITIONING' },
      { id: 'conditioning_from', name: 'conditioning_from', type: 'CONDITIONING' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [],
  },

  ConditioningSetArea: {
    name: 'Conditioning Set Area',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Set conditioning to specific area',
    inputs: [
      { id: 'conditioning', name: 'conditioning', type: 'CONDITIONING' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [
      {
        id: 'width',
        name: 'Width',
        type: 'int',
        value: 512,
        min: 64,
        max: 8192,
        step: 8,
      },
      {
        id: 'height',
        name: 'Height',
        type: 'int',
        value: 512,
        min: 64,
        max: 8192,
        step: 8,
      },
      {
        id: 'x',
        name: 'X',
        type: 'int',
        value: 0,
        min: 0,
        max: 8192,
        step: 8,
      },
      {
        id: 'y',
        name: 'Y',
        type: 'int',
        value: 0,
        min: 0,
        max: 8192,
        step: 8,
      },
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

  ConditioningSetAreaPercentage: {
    name: 'Conditioning Set Area %',
    category: 'conditioning',
    color: '#a1887f',
    description: 'Set conditioning area by percentage',
    inputs: [
      { id: 'conditioning', name: 'conditioning', type: 'CONDITIONING' },
    ],
    outputs: [
      { id: 'conditioning', name: 'CONDITIONING', type: 'CONDITIONING' },
    ],
    properties: [
      {
        id: 'width',
        name: 'Width %',
        type: 'float',
        value: 1.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'height',
        name: 'Height %',
        type: 'float',
        value: 1.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'x',
        name: 'X %',
        type: 'float',
        value: 0.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
      {
        id: 'y',
        name: 'Y %',
        type: 'float',
        value: 0.0,
        min: 0.0,
        max: 1.0,
        step: 0.01,
      },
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

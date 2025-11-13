/**
 * Utility Node Definitions
 * Utility and helper nodes
 */

export const utilityNodes = {
  PrimitiveNode: {
    name: 'Primitive',
    category: 'utility',
    color: '#616161',
    description: 'Store a primitive value',
    inputs: [],
    outputs: [{ id: 'value', name: 'VALUE', type: 'STRING' }],
    properties: [
      { id: 'value', name: 'Value', type: 'string', value: '' },
    ],
  },

  Reroute: {
    name: 'Reroute',
    category: 'utility',
    color: '#616161',
    description: 'Reroute connections',
    inputs: [{ id: 'input', name: '*', type: 'STRING' }],
    outputs: [{ id: 'output', name: '*', type: 'STRING' }],
    properties: [],
  },

  Note: {
    name: 'Note',
    category: 'utility',
    color: '#616161',
    description: 'Add a note to the workflow',
    inputs: [],
    outputs: [],
    properties: [
      { id: 'text', name: 'Text', type: 'multiline', value: '' },
    ],
  },

  Switch: {
    name: 'Switch',
    category: 'utility',
    color: '#616161',
    description: 'Switch between inputs',
    inputs: [
      { id: 'input1', name: 'input1', type: 'STRING' },
      { id: 'input2', name: 'input2', type: 'STRING' },
    ],
    outputs: [{ id: 'output', name: 'OUTPUT', type: 'STRING' }],
    properties: [
      { id: 'select', name: 'Select', type: 'int', value: 1, min: 1, max: 2 },
    ],
  },
};

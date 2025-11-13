/**
 * Control Flow Node Definitions
 * Nodes for workflow control flow
 */

export const controlFlowNodes = {
  Conditional: {
    name: 'Conditional',
    category: 'control_flow',
    color: '#ff6b6b',
    description: 'Execute different branches based on conditions',
    inputs: [{ id: 'input', name: 'input', type: 'STRING' }],
    outputs: [
      { id: 'true_output', name: 'TRUE', type: 'STRING' },
      { id: 'false_output', name: 'FALSE', type: 'STRING' },
    ],
    properties: [
      { id: 'operator', name: 'Operator', type: 'select', value: 'equals', options: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains', 'exists'] },
      { id: 'compare_value', name: 'Compare Value', type: 'string', value: '' },
    ],
  },

  Loop: {
    name: 'Loop',
    category: 'control_flow',
    color: '#ff6b6b',
    description: 'Iterate over a range or array',
    inputs: [{ id: 'input', name: 'input', type: 'STRING' }],
    outputs: [
      { id: 'item', name: 'ITEM', type: 'STRING' },
      { id: 'index', name: 'INDEX', type: 'INT' },
      { id: 'complete', name: 'COMPLETE', type: 'STRING' },
    ],
    properties: [
      { id: 'loop_type', name: 'Loop Type', type: 'select', value: 'range', options: ['range', 'array', 'count'] },
      { id: 'start', name: 'Start', type: 'int', value: 0 },
      { id: 'end', name: 'End', type: 'int', value: 10 },
      { id: 'step', name: 'Step', type: 'int', value: 1 },
    ],
  },

  Variable: {
    name: 'Variable',
    category: 'control_flow',
    color: '#ff6b6b',
    description: 'Get or set a workflow variable',
    inputs: [{ id: 'value', name: 'value', type: 'STRING' }],
    outputs: [{ id: 'output', name: 'OUTPUT', type: 'STRING' }],
    properties: [
      { id: 'variable_name', name: 'Variable Name', type: 'string', value: '' },
      { id: 'operation', name: 'Operation', type: 'select', value: 'get', options: ['get', 'set'] },
    ],
  },

  Subroutine: {
    name: 'Subroutine',
    category: 'control_flow',
    color: '#ff6b6b',
    description: 'Call a reusable workflow subroutine',
    inputs: [{ id: 'trigger', name: 'trigger', type: 'STRING' }],
    outputs: [{ id: 'result', name: 'RESULT', type: 'STRING' }],
    properties: [
      { id: 'subroutine_name', name: 'Subroutine', type: 'string', value: '' },
    ],
  },
};

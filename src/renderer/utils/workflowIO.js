/**
 * Workflow Import/Export Utilities
 * ComfyUI-compatible workflow format
 */

import { nodeDefinitions } from './nodeDefinitions';

/**
 * Export workflow to ComfyUI API format
 * Format: {"last_node_id": N, "last_link_id": M, "nodes": [...], "links": [...], "groups": [], "config": {}, "extra": {...}, "version": 0.4}
 */
export function exportWorkflow(nodes, edges) {
  const comfyNodes = [];
  const comfyLinks = [];
  const nodeIdMap = new Map(); // Map ReactFlow IDs to ComfyUI numeric IDs
  let nextNodeId = 1;
  let nextLinkId = 1;

  // First pass: Create nodes and assign IDs
  nodes.forEach((node) => {
    const comfyId = nextNodeId++;
    nodeIdMap.set(node.id, comfyId);

    // Extract widget values from properties
    const widgetValues = node.data.properties?.map(prop => prop.value) || [];

    const comfyNode = {
      id: comfyId,
      type: node.data.label || node.type.replace('custom-', ''),
      pos: [node.position.x, node.position.y],
      size: node.data.size || { 0: 315, 1: 106 },
      flags: node.data.flags || {},
      order: node.data.order || 0,
      mode: node.data.mode || 0,
      inputs: (node.data.inputs || []).map(input => ({
        name: input.name,
        type: input.type,
        link: null, // Will be filled in second pass
      })),
      outputs: (node.data.outputs || []).map((output, idx) => ({
        name: output.name,
        type: output.type,
        links: [], // Will be filled in second pass
        slot_index: idx,
      })),
      properties: {
        'Node name for S&R': node.data.label || node.type,
      },
      widgets_values: widgetValues,
      color: node.data.color || '#222',
      bgcolor: node.data.bgcolor || '#000',
    };

    comfyNodes.push(comfyNode);
  });

  // Second pass: Create links and update node connections
  edges.forEach((edge) => {
    const sourceComfyId = nodeIdMap.get(edge.source);
    const targetComfyId = nodeIdMap.get(edge.target);

    if (!sourceComfyId || !targetComfyId) return;

    const sourceNode = comfyNodes.find(n => n.id === sourceComfyId);
    const targetNode = comfyNodes.find(n => n.id === targetComfyId);

    if (!sourceNode || !targetNode) return;

    // Find output and input indices
    const sourceOutputIdx = sourceNode.outputs.findIndex(o => 
      edge.sourceHandle && edge.sourceHandle.includes(o.name.toLowerCase())
    ) || 0;
    
    const targetInputIdx = targetNode.inputs.findIndex(i => 
      edge.targetHandle && edge.targetHandle.includes(i.name.toLowerCase())
    ) || 0;

    const linkId = nextLinkId++;

    // Add link to links array
    // Format: [link_id, source_node_id, source_slot, target_node_id, target_slot, type]
    comfyLinks.push([
      linkId,
      sourceComfyId,
      sourceOutputIdx,
      targetComfyId,
      targetInputIdx,
      sourceNode.outputs[sourceOutputIdx]?.type || 'UNKNOWN'
    ]);

    // Update node connections
    if (sourceNode.outputs[sourceOutputIdx]) {
      sourceNode.outputs[sourceOutputIdx].links.push(linkId);
    }
    
    if (targetNode.inputs[targetInputIdx]) {
      targetNode.inputs[targetInputIdx].link = linkId;
    }
  });

  // Build final workflow in ComfyUI API format
  const workflow = {
    last_node_id: nextNodeId - 1,
    last_link_id: nextLinkId - 1,
    nodes: comfyNodes,
    links: comfyLinks,
    groups: [],
    config: {},
    extra: {
      ds: {
        scale: 1,
        offset: [0, 0],
      },
      groupNodes: {},
    },
    version: 0.4,
  };

  return workflow;
}

/**
 * Import workflow from ComfyUI-compatible JSON format
 * Supports both old format (nodes as object) and new format (nodes as array)
 * Also handles wrapper format with id, revision, last_node_id, etc.
 */
export function importWorkflow(workflow) {
  const nodes = [];
  const edges = [];
  const nodeIdMap = new Map(); // Map ComfyUI node IDs to ReactFlow node IDs

  // Handle wrapper format (with id, revision, last_node_id, etc.)
  // If workflow has these top-level fields, it's already in the correct format
  // Otherwise, assume it's the old format where the entire object is the nodes
  let workflowData = workflow;
  
  // Check if this is a wrapped workflow (has id, revision, nodes as properties)
  if (workflow.id && workflow.nodes && Array.isArray(workflow.nodes)) {
    workflowData = workflow;
  } else if (!workflow.nodes && !workflow.links) {
    // Old format: entire object is the nodes dictionary
    workflowData = { nodes: workflow };
  }

  // Normalize workflow format
  let workflowNodes = workflowData.nodes;
  let workflowLinks = workflowData.links || [];
  
  // Check if nodes is an array (new format) or object (old format)
  const isNewFormat = Array.isArray(workflowNodes);
  
  if (isNewFormat) {
    // New format: nodes is an array, links is an array
    workflowNodes.forEach((comfyNode, index) => {
      const nodeType = comfyNode.type;
      const comfyId = String(comfyNode.id);
      let definition = nodeDefinitions[nodeType];

      // If node type is unknown, create a generic definition
      if (!definition) {
        console.warn(`Unknown node type: ${nodeType}, creating generic definition`);
        definition = {
          name: nodeType,
          category: 'unknown',
          color: '#666',
          inputs: (comfyNode.inputs || []).map((input, idx) => ({
            id: `input-${idx}`,
            name: input.name,
            type: input.type,
          })),
          outputs: (comfyNode.outputs || []).map((output, idx) => ({
            id: `output-${idx}`,
            name: output.name,
            type: output.type,
          })),
          properties: (comfyNode.widgets_values || []).map((value, idx) => ({
            id: `prop-${idx}`,
            name: `Property ${idx + 1}`,
            type: typeof value === 'number' ? 'float' : 'string',
            value: value,
          })),
        };
      }

      const reactFlowId = `${nodeType}-${Date.now()}-${comfyId}`;
      nodeIdMap.set(comfyId, reactFlowId);

      // Extract properties from widget_values
      const properties = definition.properties.map((prop, idx) => ({
        ...prop,
        value: comfyNode.widgets_values?.[idx] !== undefined 
          ? comfyNode.widgets_values[idx] 
          : prop.value,
      }));

      const node = {
        id: reactFlowId,
        type: 'custom',
        position: {
          x: comfyNode.pos?.[0] || Math.random() * 400 + 100,
          y: comfyNode.pos?.[1] || Math.random() * 400 + 100,
        },
        data: {
          label: comfyNode.properties?.['Node name for S&R'] || definition.name,
          category: definition.category,
          color: definition.color,
          inputs: (comfyNode.inputs || []).map((input, idx) => ({
            id: `input-${idx}`,
            name: input.name,
            type: input.type,
          })),
          outputs: (comfyNode.outputs || []).map((output, idx) => ({
            id: `output-${idx}`,
            name: output.name,
            type: output.type,
          })),
          properties,
        },
      };

      nodes.push(node);
    });

    // Convert links to edges
    workflowLinks.forEach((link) => {
      // Link format: [id, sourceNodeId, sourceSlot, targetNodeId, targetSlot, type]
      const [linkId, sourceNodeId, sourceSlot, targetNodeId, targetSlot, linkType] = link;
      
      const sourceReactId = nodeIdMap.get(String(sourceNodeId));
      const targetReactId = nodeIdMap.get(String(targetNodeId));

      if (sourceReactId && targetReactId) {
        edges.push({
          id: `edge-${linkId}`,
          source: sourceReactId,
          sourceHandle: `output-${sourceSlot}`,
          target: targetReactId,
          targetHandle: `input-${targetSlot}`,
          type: 'default',
          animated: false,
        });
      }
    });

    return { nodes, edges };
  }

  // Old format: nodes is an object
  Object.entries(workflowNodes || {}).forEach(([comfyId, comfyNode]) => {
    const nodeType = comfyNode.class_type;
    const definition = nodeDefinitions[nodeType];

    if (!definition) {
      console.warn(`Unknown node type: ${nodeType}`);
      return;
    }

    const reactFlowId = `${nodeType}-${Date.now()}-${comfyId}`;
    nodeIdMap.set(comfyId, reactFlowId);

    // Extract properties from inputs
    const properties = definition.properties.map((prop) => ({
      ...prop,
      value: comfyNode.inputs[prop.id] !== undefined 
        ? comfyNode.inputs[prop.id] 
        : prop.value,
    }));

    const node = {
      id: reactFlowId,
      type: 'custom',
      position: {
        x: Math.random() * 400 + 100,
        y: Math.random() * 400 + 100,
      },
      data: {
        label: comfyNode._meta?.title || definition.name,
        category: definition.category,
        color: definition.color,
        inputs: definition.inputs.map((input, idx) => ({
          ...input,
          id: input.id || `input-${idx}`,
        })),
        outputs: definition.outputs.map((output, idx) => ({
          ...output,
          id: output.id || `output-${idx}`,
        })),
        properties,
      },
    };

    nodes.push(node);
  });

  // Convert edges from ComfyUI format
  Object.entries(workflow.nodes || {}).forEach(([targetComfyId, comfyNode]) => {
    const targetNodeId = nodeIdMap.get(targetComfyId);
    if (!targetNodeId) return;

    const targetNode = nodes.find((n) => n.id === targetNodeId);
    if (!targetNode) return;

    Object.entries(comfyNode.inputs || {}).forEach(([inputName, inputValue]) => {
      // Check if input is a connection (array format)
      if (Array.isArray(inputValue) && inputValue.length === 2) {
        const [sourceComfyId, sourceOutputIndex] = inputValue;
        const sourceNodeId = nodeIdMap.get(String(sourceComfyId));

        if (sourceNodeId) {
          const sourceNode = nodes.find((n) => n.id === sourceNodeId);
          if (sourceNode) {
            // Find matching input and output
            const targetInput = targetNode.data.inputs?.find(
              (input) => input.name === inputName
            );
            const sourceOutput = sourceNode.data.outputs?.[sourceOutputIndex];

            if (targetInput && sourceOutput) {
              edges.push({
                id: `edge-${sourceNodeId}-${targetNodeId}-${Date.now()}`,
                source: sourceNodeId,
                sourceHandle: sourceOutput.id,
                target: targetNodeId,
                targetHandle: targetInput.id,
                type: 'default',
                animated: false,
              });
            }
          }
        }
      }
    });
  });

  return { nodes, edges };
}

export default { exportWorkflow, importWorkflow };

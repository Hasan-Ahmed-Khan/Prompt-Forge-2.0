/**
 * Utility functions for workflow management
 */

/**
 * Validate ComfyUI-compatible workflow structure
 */
export function validateWorkflow(workflow) {
  if (!workflow || typeof workflow !== 'object') {
    return { valid: false, error: 'Workflow must be an object' };
  }

  const errors = [];

  // Check each node
  for (const [nodeId, node] of Object.entries(workflow)) {
    if (!node.class_type) {
      errors.push(`Node ${nodeId} missing class_type`);
    }

    if (!node.inputs) {
      errors.push(`Node ${nodeId} missing inputs`);
    }
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Convert ReactFlow nodes/edges to ComfyUI workflow format
 */
export function convertToComfyUIFormat(nodes, edges) {
  const workflow = {};

  nodes.forEach((node, index) => {
    workflow[node.id] = {
      class_type: node.data.type || node.type,
      inputs: {},
      _meta: {
        title: node.data.label
      }
    };

    // Add connections from edges
    edges.forEach(edge => {
      if (edge.target === node.id) {
        const sourceNode = nodes.find(n => n.id === edge.source);
        if (sourceNode) {
          workflow[node.id].inputs[edge.targetHandle || 'input'] = [
            edge.source,
            parseInt(edge.sourceHandle) || 0
          ];
        }
      }
    });
  });

  return workflow;
}

/**
 * Convert ComfyUI workflow to ReactFlow format
 */
export function convertFromComfyUIFormat(workflow) {
  const nodes = [];
  const edges = [];
  let edgeId = 0;

  Object.entries(workflow).forEach(([nodeId, node], index) => {
    // Create node
    nodes.push({
      id: nodeId,
      type: 'default',
      position: { x: (index % 5) * 200, y: Math.floor(index / 5) * 150 },
      data: {
        label: node._meta?.title || node.class_type,
        type: node.class_type
      }
    });

    // Create edges from inputs
    if (node.inputs) {
      Object.entries(node.inputs).forEach(([inputName, inputValue]) => {
        if (Array.isArray(inputValue) && inputValue.length === 2) {
          edges.push({
            id: `e${edgeId++}`,
            source: inputValue[0],
            target: nodeId,
            sourceHandle: inputValue[1].toString(),
            targetHandle: inputName
          });
        }
      });
    }
  });

  return { nodes, edges };
}

/**
 * Generate a simple workflow from prompt
 */
export function generateSimpleWorkflow(prompt, options = {}) {
  const {
    model = 'sdxl_base.safetensors',
    steps = 30,
    cfg = 7.0,
    sampler = 'dpm++_2m',
    scheduler = 'karras',
    width = 1024,
    height = 1024,
    seed = Math.floor(Math.random() * 1000000)
  } = options;

  return {
    "1": {
      "class_type": "CheckpointLoaderSimple",
      "inputs": {
        "ckpt_name": model
      }
    },
    "2": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": prompt,
        "clip": ["1", 1]
      }
    },
    "3": {
      "class_type": "CLIPTextEncode",
      "inputs": {
        "text": "blurry, low quality, distorted",
        "clip": ["1", 1]
      }
    },
    "4": {
      "class_type": "EmptyLatentImage",
      "inputs": {
        "width": width,
        "height": height,
        "batch_size": 1
      }
    },
    "5": {
      "class_type": "KSampler",
      "inputs": {
        "seed": seed,
        "steps": steps,
        "cfg": cfg,
        "sampler_name": sampler,
        "scheduler": scheduler,
        "denoise": 1.0,
        "model": ["1", 0],
        "positive": ["2", 0],
        "negative": ["3", 0],
        "latent_image": ["4", 0]
      }
    },
    "6": {
      "class_type": "VAEDecode",
      "inputs": {
        "samples": ["5", 0],
        "vae": ["1", 2]
      }
    },
    "7": {
      "class_type": "SaveImage",
      "inputs": {
        "filename_prefix": "PromptForge",
        "images": ["6", 0]
      }
    }
  };
}

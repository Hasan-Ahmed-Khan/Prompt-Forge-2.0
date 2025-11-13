#!/usr/bin/env python3
"""
ComfyUI Python Bridge
Handles execution of ComfyUI nodes from JavaScript
"""

import sys
import json
import os
import traceback
from pathlib import Path

# Add ComfyUI to path
if len(sys.argv) > 1:
    comfyui_path = sys.argv[1]
    sys.path.insert(0, comfyui_path)
    sys.path.insert(0, os.path.join(comfyui_path, "comfy"))

# Try to import ComfyUI modules
COMFYUI_AVAILABLE = False
try:
    import torch
    import nodes
    import comfy.samplers
    import comfy.sd
    import comfy.utils
    import folder_paths
    
    # Import extra nodes
    try:
        from comfy_extras import nodes_mask
    except:
        nodes_mask = None
    try:
        from comfy_extras import nodes_morphology
    except:
        nodes_morphology = None
    try:
        from comfy_extras import nodes_images
    except:
        nodes_images = None
    try:
        from comfy_extras import nodes_advanced_samplers
    except:
        nodes_advanced_samplers = None
    try:
        from comfy_extras import nodes_controlnet
    except:
        nodes_controlnet = None
    
    COMFYUI_AVAILABLE = True
    print("ComfyUI modules loaded successfully", file=sys.stderr, flush=True)
except Exception as e:
    print(f"Warning: ComfyUI modules not fully available: {e}", file=sys.stderr, flush=True)
    print(f"Traceback: {traceback.format_exc()}", file=sys.stderr, flush=True)
    # Create dummy objects to prevent errors
    nodes = None
    torch = None
    folder_paths = None

class NodeExecutor:
    """Executes ComfyUI nodes"""
    
    def __init__(self):
        if not COMFYUI_AVAILABLE:
            self.node_classes = {}
            self.node_instances = {}
            return
            
        self.node_classes = self._load_node_classes()
        self.node_instances = {}
        
    def _load_node_classes(self):
        """Load all available node classes"""
        if not COMFYUI_AVAILABLE:
            return {}
            
        node_classes = {}
        
        # Core nodes from nodes.py
        if nodes and hasattr(nodes, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes.NODE_CLASS_MAPPINGS)
        
        # Extra nodes
        if nodes_mask and hasattr(nodes_mask, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes_mask.NODE_CLASS_MAPPINGS)
        if nodes_morphology and hasattr(nodes_morphology, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes_morphology.NODE_CLASS_MAPPINGS)
        if nodes_images and hasattr(nodes_images, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes_images.NODE_CLASS_MAPPINGS)
        if nodes_advanced_samplers and hasattr(nodes_advanced_samplers, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes_advanced_samplers.NODE_CLASS_MAPPINGS)
        if nodes_controlnet and hasattr(nodes_controlnet, 'NODE_CLASS_MAPPINGS'):
            node_classes.update(nodes_controlnet.NODE_CLASS_MAPPINGS)
            
        return node_classes
    
    def get_node_instance(self, node_name):
        """Get or create node instance"""
        if not COMFYUI_AVAILABLE:
            raise RuntimeError("ComfyUI not available")
            
        if node_name not in self.node_instances:
            if node_name not in self.node_classes:
                raise ValueError(f"Unknown node: {node_name}")
            self.node_instances[node_name] = self.node_classes[node_name]()
        return self.node_instances[node_name]
    
    def execute_node(self, node_name, inputs):
        """Execute a node with given inputs"""
        if not COMFYUI_AVAILABLE:
            raise RuntimeError("ComfyUI not available - cannot execute nodes")
            
        # Map JavaScript node names to Python node names
        node_mapping = {
            'clip_text_encode': 'CLIPTextEncode',
            'conditioning_average': 'ConditioningAverage',
            'conditioning_set_area': 'ConditioningSetArea',
            'ksampler': 'KSampler',
            'ksampler_advanced': 'KSamplerAdvanced',
            'empty_latent_image': 'EmptyLatentImage',
            'latent_upscale': 'LatentUpscale',
            'latent_composite': 'LatentComposite',
            'vae_decode': 'VAEDecode',
            'vae_encode': 'VAEEncode',
            'checkpoint_loader_simple': 'CheckpointLoaderSimple',
            'lora_loader': 'LoraLoader',
            'vae_loader': 'VAELoader',
            'controlnet_loader': 'ControlNetLoader',
            'upscale_model_loader': 'UpscaleModelLoader',
            'load_image': 'LoadImage',
            'save_image': 'SaveImage',
            'image_scale': 'ImageScale',
            'image_scale_by': 'ImageScaleBy',
            'image_upscale_with_model': 'ImageUpscaleWithModel',
            'image_batch': 'ImageBatch',
            'sampler_custom': 'SamplerCustom',
            'controlnet_apply': 'ControlNetApply',
            'preview_image': 'PreviewImage',
        }
        
        # Get actual node name
        actual_node_name = node_mapping.get(node_name, node_name)
        
        # Get node instance
        node = self.get_node_instance(actual_node_name)
        
        # Get the function to call
        function_name = node.FUNCTION if hasattr(node, 'FUNCTION') else 'execute'
        if not hasattr(node, function_name):
            raise ValueError(f"Node {actual_node_name} has no function {function_name}")
        
        # Execute the node
        func = getattr(node, function_name)
        result = func(**inputs)
        
        # Convert result to serializable format
        return self._serialize_result(result, node)
    
    def _serialize_result(self, result, node):
        """Convert node result to JSON-serializable format"""
        if isinstance(result, tuple):
            # Get return names
            return_names = node.RETURN_NAMES if hasattr(node, 'RETURN_NAMES') else None
            if return_names:
                return dict(zip(return_names, [self._serialize_value(v) for v in result]))
            else:
                return_types = node.RETURN_TYPES if hasattr(node, 'RETURN_TYPES') else []
                names = [f"output_{i}" for i in range(len(result))]
                return dict(zip(names, [self._serialize_value(v) for v in result]))
        else:
            return self._serialize_value(result)
    
    def _serialize_value(self, value):
        """Serialize a single value"""
        if torch and isinstance(value, torch.Tensor):
            # Store tensor reference
            return {
                '_type': 'tensor',
                'shape': list(value.shape),
                'dtype': str(value.dtype),
                '_id': id(value)
            }
        elif isinstance(value, dict):
            return {k: self._serialize_value(v) for k, v in value.items()}
        elif isinstance(value, (list, tuple)):
            return [self._serialize_value(v) for v in value]
        else:
            return value

def send_response(request_id, success, result=None, error=None):
    """Send response back to JavaScript"""
    response = {
        'type': 'response',
        'requestId': request_id,
        'success': success,
        'result': result,
        'error': error
    }
    print(json.dumps(response), flush=True)

def send_initialized():
    """Send initialization complete message"""
    response = {
        'type': 'initialized',
        'comfyui_available': COMFYUI_AVAILABLE
    }
    print(json.dumps(response), flush=True)

def main():
    """Main bridge loop"""
    try:
        executor = NodeExecutor()
        
        # Send initialized message immediately
        send_initialized()
        print(f"Python bridge initialized (ComfyUI available: {COMFYUI_AVAILABLE})", file=sys.stderr, flush=True)
        
        # Process requests from stdin
        for line in sys.stdin:
            try:
                request = json.loads(line.strip())
                request_type = request.get('type')
                request_id = request.get('requestId')
                
                if request_type == 'execute':
                    if not COMFYUI_AVAILABLE:
                        send_response(request_id, False, error="ComfyUI not available")
                        continue
                        
                    node_name = request.get('nodeName')
                    inputs = request.get('inputs', {})
                    
                    try:
                        result = executor.execute_node(node_name, inputs)
                        send_response(request_id, True, result=result)
                    except Exception as e:
                        error_msg = f"{type(e).__name__}: {str(e)}\n{traceback.format_exc()}"
                        send_response(request_id, False, error=error_msg)
                
                elif request_type == 'get_available_models':
                    if not COMFYUI_AVAILABLE or not folder_paths:
                        send_response(request_id, False, error="ComfyUI not available")
                        continue
                        
                    model_type = request.get('inputs', {}).get('modelType')
                    try:
                        models = folder_paths.get_filename_list(model_type)
                        send_response(request_id, True, result={'models': models})
                    except Exception as e:
                        send_response(request_id, False, error=str(e))
                
                else:
                    send_response(request_id, False, error=f"Unknown request type: {request_type}")
                    
            except Exception as e:
                print(json.dumps({
                    'type': 'error',
                    'error': f"Bridge error: {str(e)}\n{traceback.format_exc()}"
                }), flush=True)
    except Exception as e:
        print(f"Fatal error in bridge: {e}", file=sys.stderr, flush=True)
        print(f"Traceback: {traceback.format_exc()}", file=sys.stderr, flush=True)
        # Still send initialized message so app doesn't hang
        send_initialized()

if __name__ == '__main__':
    main()

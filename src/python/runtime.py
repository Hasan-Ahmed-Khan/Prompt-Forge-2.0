#!/usr/bin/env python3
"""
Python ML Runtime for PromptForge
Handles model loading, inference, and workflow execution
Communicates with Node.js via JSON over stdin/stdout
"""

import sys
import json
import traceback
from typing import Dict, Any, Optional

# Import image processing module
try:
    from image_processing import ImageProcessor
    IMAGE_PROCESSING_AVAILABLE = True
except ImportError:
    IMAGE_PROCESSING_AVAILABLE = False
    print("Warning: Image processing module not available", file=sys.stderr)

# Import vision models module
try:
    from vision_models import VisionModelManager
    VISION_MODELS_AVAILABLE = True
except ImportError:
    VISION_MODELS_AVAILABLE = False
    print("Warning: Vision models module not available", file=sys.stderr)

# Import LoRA and ControlNet module
try:
    from lora_controlnet import LoRAControlNetManager
    LORA_CONTROLNET_AVAILABLE = True
except ImportError:
    LORA_CONTROLNET_AVAILABLE = False
    print("Warning: LoRA/ControlNet module not available", file=sys.stderr)

# Import video generation module
try:
    from video_generation import VideoGenerationManager
    VIDEO_GENERATION_AVAILABLE = True
except ImportError:
    VIDEO_GENERATION_AVAILABLE = False
    print("Warning: Video generation module not available", file=sys.stderr)

class PythonRuntime:
    def __init__(self):
        self.loaded_models = {}
        self.model_registry = []
        self.image_processor = ImageProcessor() if IMAGE_PROCESSING_AVAILABLE else None
        self.vision_manager = VisionModelManager() if VISION_MODELS_AVAILABLE else None
        self.lora_controlnet_manager = LoRAControlNetManager() if LORA_CONTROLNET_AVAILABLE else None
        self.video_manager = VideoGenerationManager() if VIDEO_GENERATION_AVAILABLE else None
        
    def log(self, message: str):
        """Send log message to Node.js"""
        self.send_message({
            'type': 'log',
            'message': message
        })
    
    def send_message(self, data: Dict[str, Any]):
        """Send JSON message to Node.js"""
        try:
            print(json.dumps(data), flush=True)
        except Exception as e:
            sys.stderr.write(f"Failed to send message: {e}\n")
            sys.stderr.flush()
    
    def send_response(self, request_id: int, result: Any = None, error: str = None):
        """Send response to specific request"""
        self.send_message({
            'type': 'response',
            'requestId': request_id,
            'result': result,
            'error': error
        })
    
    def send_progress(self, progress: float, message: str = ''):
        """Send progress update"""
        self.send_message({
            'type': 'progress',
            'progress': progress,
            'message': message
        })
    
    def handle_command(self, request_id: int, command: str, params: Dict[str, Any]):
        """Handle command from Node.js"""
        try:
            if command == 'execute_node':
                result = self.execute_node(
                    params.get('nodeClass'),
                    params.get('inputs', {}),
                    params.get('options', {})
                )
                self.send_response(request_id, result)
            
            elif command == 'execute_workflow':
                result = self.execute_workflow(params.get('workflow'), params.get('options', {}))
                self.send_response(request_id, result)
            
            elif command == 'scan_models':
                result = self.scan_models()
                self.send_response(request_id, result)
            
            elif command == 'load_model':
                result = self.load_model(params.get('modelPath'), params.get('backend', 'auto'))
                self.send_response(request_id, result)
            
            elif command == 'unload_model':
                result = self.unload_model(params.get('modelId'))
                self.send_response(request_id, result)
            
            elif command == 'get_system_info':
                result = self.get_system_info()
                self.send_response(request_id, result)
            
            elif command == 'get_vram_usage':
                result = self.get_vram_usage()
                self.send_response(request_id, result)
            
            # Image processing commands
            elif command == 'load_image':
                result = self.load_image(params)
                self.send_response(request_id, result)
            
            elif command == 'preprocess_image':
                result = self.preprocess_image(params)
                self.send_response(request_id, result)
            
            elif command == 'create_mask_from_image':
                result = self.create_mask_from_image(params)
                self.send_response(request_id, result)
            
            elif command == 'preprocess_inpaint':
                result = self.preprocess_inpaint(params)
                self.send_response(request_id, result)
            
            elif command == 'preprocess_outpaint':
                result = self.preprocess_outpaint(params)
                self.send_response(request_id, result)
            
            elif command == 'vae_encode_image':
                result = self.vae_encode_image(params)
                self.send_response(request_id, result)
            
            # Vision model commands
            elif command == 'load_clip_vision':
                result = self.load_clip_vision(params)
                self.send_response(request_id, result)
            
            elif command == 'clip_vision_encode':
                result = self.clip_vision_encode(params)
                self.send_response(request_id, result)
            
            elif command == 'clip_interrogate':
                result = self.clip_interrogate(params)
                self.send_response(request_id, result)
            
            elif command == 'generate_caption':
                result = self.generate_caption(params)
                self.send_response(request_id, result)
            
            elif command == 'analyze_image':
                result = self.analyze_image(params)
                self.send_response(request_id, result)
            
            # LoRA and ControlNet commands
            elif command == 'apply_lora_stack':
                result = self.apply_lora_stack(params)
                self.send_response(request_id, result)
            
            elif command == 'suggest_loras':
                result = self.suggest_loras(params)
                self.send_response(request_id, result)
            
            elif command == 'controlnet_preprocess':
                result = self.controlnet_preprocess(params)
                self.send_response(request_id, result)
            
            elif command == 'apply_multi_controlnet':
                result = self.apply_multi_controlnet(params)
                self.send_response(request_id, result)
            
            # Video generation commands
            elif command == 'load_animatediff_pipeline':
                result = self.load_animatediff_pipeline(params)
                self.send_response(request_id, result)
            
            elif command == 'load_svd_pipeline':
                result = self.load_svd_pipeline(params)
                self.send_response(request_id, result)
            
            elif command == 'generate_video_animatediff':
                result = self.generate_video_animatediff(params)
                self.send_response(request_id, result)
            
            elif command == 'generate_video_svd':
                result = self.generate_video_svd(params)
                self.send_response(request_id, result)
            
            elif command == 'unload_video_pipeline':
                result = self.unload_video_pipeline(params)
                self.send_response(request_id, result)
            
            elif command == 'get_loaded_video_pipelines':
                result = self.get_loaded_video_pipelines(params)
                self.send_response(request_id, result)
            
            else:
                self.send_response(request_id, error=f"Unknown command: {command}")
        
        except Exception as e:
            error_msg = f"{str(e)}\n{traceback.format_exc()}"
            self.send_response(request_id, error=error_msg)
    
    def execute_node(self, node_class: str, inputs: Dict[str, Any], options: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a single ComfyUI node"""
        self.log(f"Executing node: {node_class}")
        
        # Send node start event
        self.send_message({
            'type': 'node_start',
            'nodeClass': node_class,
            'timestamp': self.get_timestamp()
        })
        
        # Placeholder implementation
        # TODO: Implement actual node execution
        # This will be implemented in later tasks when we add the node library
        
        result = {
            'status': 'completed',
            'outputs': {},
            'executionTime': 0.0
        }
        
        # Send node complete event
        self.send_message({
            'type': 'node_complete',
            'nodeClass': node_class,
            'timestamp': self.get_timestamp()
        })
        
        return result
    
    def execute_workflow(self, workflow: Dict[str, Any], options: Dict[str, Any]) -> Dict[str, Any]:
        """Execute ComfyUI-style workflow"""
        self.log(f"Executing workflow with {len(workflow)} nodes")
        
        # Placeholder implementation
        # TODO: Implement actual workflow execution engine
        
        return {
            'status': 'completed',
            'message': 'Workflow execution not yet implemented',
            'results': []
        }
    
    def get_timestamp(self) -> float:
        """Get current timestamp"""
        import time
        return time.time()
    
    def scan_models(self) -> list:
        """Scan for available models"""
        self.log("Scanning for models...")
        
        # Placeholder implementation
        # TODO: Implement actual model scanning
        
        return []
    
    def load_model(self, model_path: str, backend: str) -> Dict[str, Any]:
        """Load a model"""
        self.log(f"Loading model: {model_path} with backend: {backend}")
        
        # Placeholder implementation
        # TODO: Implement actual model loading
        
        return {
            'status': 'loaded',
            'modelId': 'placeholder',
            'modelPath': model_path,
            'backend': backend
        }
    
    def unload_model(self, model_id: str) -> Dict[str, Any]:
        """Unload a model"""
        self.log(f"Unloading model: {model_id}")
        
        # Placeholder implementation
        
        return {
            'status': 'unloaded',
            'modelId': model_id
        }
    
    def get_system_info(self) -> Dict[str, Any]:
        """Get system hardware information"""
        import platform
        
        info = {
            'platform': platform.system(),
            'python_version': platform.python_version(),
            'architecture': platform.machine()
        }
        
        # Try to get GPU info
        try:
            import torch
            info['cuda_available'] = torch.cuda.is_available()
            if torch.cuda.is_available():
                info['cuda_version'] = torch.version.cuda
                info['gpu_count'] = torch.cuda.device_count()
                info['gpu_name'] = torch.cuda.get_device_name(0)
        except ImportError:
            info['cuda_available'] = False
        
        return info
    
    def get_vram_usage(self) -> Dict[str, Any]:
        """Get VRAM usage information"""
        usage = {
            'available': False,
            'total': 0,
            'used': 0,
            'free': 0,
            'unit': 'bytes'
        }
        
        try:
            import torch
            if torch.cuda.is_available():
                usage['available'] = True
                usage['total'] = torch.cuda.get_device_properties(0).total_memory
                usage['used'] = torch.cuda.memory_allocated(0)
                usage['free'] = usage['total'] - usage['used']
                usage['cached'] = torch.cuda.memory_reserved(0)
        except ImportError:
            pass
        
        return usage
    
    # Image processing methods
    def load_image(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Load image from path or buffer"""
        if not self.image_processor:
            raise Exception("Image processing not available")
        
        image_path = params.get('imagePath')
        image_buffer = params.get('imageBuffer')
        
        if image_buffer:
            image, mask = self.image_processor.load_image_from_buffer(image_buffer)
        elif image_path:
            image, mask = self.image_processor.load_image_from_path(image_path)
        else:
            raise Exception("No image path or buffer provided")
        
        return {
            'image': image.tolist(),
            'mask': mask.tolist() if mask is not None else None
        }
    
    def preprocess_image(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Preprocess image"""
        if not self.image_processor:
            raise Exception("Image processing not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        result = self.image_processor.preprocess_image(
            image,
            params['target_width'],
            params['target_height'],
            params.get('resize_mode', 'fit'),
            params.get('normalize', True),
            params.get('pad_color', '#000000')
        )
        
        return {'image': result.tolist()}
    
    def create_mask_from_image(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Create mask from image"""
        if not self.image_processor:
            raise Exception("Image processing not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        mask = self.image_processor.create_mask_from_image(
            image,
            params.get('method', 'alpha'),
            params.get('threshold', 0.5),
            params.get('color', '#000000'),
            params.get('tolerance', 0.1),
            params.get('invert', False)
        )
        
        return {'mask': mask.tolist()}
    
    def preprocess_inpaint(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Preprocess for inpainting"""
        if not self.image_processor:
            raise Exception("Image processing not available")
        
        import numpy as np
        image = np.array(params['image'])
        mask = np.array(params['mask'])
        
        result_image, result_mask = self.image_processor.preprocess_inpaint(
            image,
            mask,
            params.get('grow_mask', 6),
            params.get('blur_mask', 6)
        )
        
        return {
            'image': result_image.tolist(),
            'mask': result_mask.tolist()
        }
    
    def preprocess_outpaint(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Preprocess for outpainting"""
        if not self.image_processor:
            raise Exception("Image processing not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        result_image, result_mask = self.image_processor.preprocess_outpaint(
            image,
            params.get('left', 0),
            params.get('right', 0),
            params.get('top', 0),
            params.get('bottom', 0),
            params.get('feather', 40)
        )
        
        return {
            'image': result_image.tolist(),
            'mask': result_mask.tolist()
        }
    
    def vae_encode_image(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Encode image to latent space using VAE"""
        # Placeholder - will be implemented with actual VAE model
        self.log("VAE encoding not yet implemented, returning placeholder")
        
        import numpy as np
        image = np.array(params['image'])
        
        # Placeholder: return downsampled version as "latent"
        # In real implementation, this would use the VAE encoder
        h, w = image.shape[:2]
        latent = np.random.randn(1, 4, h // 8, w // 8).astype(np.float32)
        
        return {'latent': latent.tolist()}
    
    # Vision model methods
    def load_clip_vision(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Load CLIP vision model"""
        if not self.vision_manager:
            raise Exception("Vision models not available")
        
        return self.vision_manager.load_clip_vision(params['clip_name'])
    
    def clip_vision_encode(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Encode image with CLIP vision"""
        if not self.vision_manager:
            raise Exception("Vision models not available")
        
        import numpy as np
        image = np.array(params['image'])
        clip_vision = params['clip_vision']
        
        return self.vision_manager.clip_vision_encode(image, clip_vision)
    
    def clip_interrogate(self, params: Dict[str, Any]) -> Dict[str, str]:
        """Generate prompt from image using CLIP"""
        if not self.vision_manager:
            raise Exception("Vision models not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        return self.vision_manager.clip_interrogate(
            image,
            params.get('mode', 'best'),
            params.get('max_flavors', 32)
        )
    
    def generate_caption(self, params: Dict[str, Any]) -> Dict[str, str]:
        """Generate caption for image"""
        if not self.vision_manager:
            raise Exception("Vision models not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        return self.vision_manager.generate_caption(
            image,
            params.get('model', 'blip2'),
            params.get('prompt', ''),
            params.get('max_length', 50),
            params.get('temperature', 1.0)
        )
    
    def analyze_image(self, params: Dict[str, Any]) -> Dict[str, str]:
        """Analyze image comprehensively"""
        if not self.vision_manager:
            raise Exception("Vision models not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        return self.vision_manager.analyze_image(
            image,
            params.get('analyze_objects', True),
            params.get('analyze_style', True),
            params.get('analyze_colors', True),
            params.get('analyze_composition', False)
        )
    
    # LoRA and ControlNet methods
    def apply_lora_stack(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Apply multiple LoRAs"""
        if not self.lora_controlnet_manager:
            raise Exception("LoRA/ControlNet manager not available")
        
        return self.lora_controlnet_manager.apply_lora_stack(
            params['model'],
            params['clip'],
            params['loras']
        )
    
    def suggest_loras(self, params: Dict[str, Any]) -> Dict[str, str]:
        """Suggest LoRAs based on prompt"""
        if not self.lora_controlnet_manager:
            raise Exception("LoRA/ControlNet manager not available")
        
        return self.lora_controlnet_manager.suggest_loras(
            params['prompt'],
            params.get('max_suggestions', 3),
            params.get('category_filter', 'all')
        )
    
    def controlnet_preprocess(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Preprocess image for ControlNet"""
        if not self.lora_controlnet_manager:
            raise Exception("LoRA/ControlNet manager not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        return self.lora_controlnet_manager.controlnet_preprocess(
            image,
            params['preprocessor'],
            params.get('resolution', 512),
            params.get('threshold_a', 100),
            params.get('threshold_b', 200)
        )
    
    def apply_multi_controlnet(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Apply multiple ControlNets"""
        if not self.lora_controlnet_manager:
            raise Exception("LoRA/ControlNet manager not available")
        
        return self.lora_controlnet_manager.apply_multi_controlnet(
            params['conditioning'],
            params['controlnets']
        )
    
    # Video generation methods
    def load_animatediff_pipeline(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Load AnimateDiff pipeline"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        return self.video_manager.load_animatediff_pipeline(
            params['model_path'],
            params.get('motion_module_path')
        )
    
    def load_svd_pipeline(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Load Stable Video Diffusion pipeline"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        return self.video_manager.load_svd_pipeline(
            params.get('model_path', 'stabilityai/stable-video-diffusion-img2vid')
        )
    
    def generate_video_animatediff(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Generate video using AnimateDiff"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        return self.video_manager.generate_video_animatediff(
            params['pipeline_id'],
            params['prompt'],
            params.get('negative_prompt', ''),
            params.get('num_frames', 16),
            params.get('num_inference_steps', 25),
            params.get('guidance_scale', 7.5),
            params.get('width', 512),
            params.get('height', 512),
            params.get('fps', 8),
            params.get('seed')
        )
    
    def generate_video_svd(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Generate video using Stable Video Diffusion"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        import numpy as np
        image = np.array(params['image'])
        
        return self.video_manager.generate_video_svd(
            params['pipeline_id'],
            image,
            params.get('num_frames', 25),
            params.get('num_inference_steps', 25),
            params.get('fps', 7),
            params.get('motion_bucket_id', 127),
            params.get('noise_aug_strength', 0.02),
            params.get('decode_chunk_size', 8),
            params.get('seed')
        )
    
    def unload_video_pipeline(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Unload video pipeline"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        return self.video_manager.unload_pipeline(params['pipeline_id'])
    
    def get_loaded_video_pipelines(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Get loaded video pipelines"""
        if not self.video_manager:
            raise Exception("Video generation not available")
        
        return self.video_manager.get_loaded_pipelines()
    
    def run(self):
        """Main event loop"""
        # Signal ready
        print("READY", flush=True)
        self.log("Python runtime started")
        
        # Process commands from stdin
        for line in sys.stdin:
            try:
                data = json.loads(line.strip())
                request_id = data.get('requestId')
                command = data.get('command')
                params = data.get('params', {})
                
                if request_id and command:
                    self.handle_command(request_id, command, params)
            
            except json.JSONDecodeError as e:
                sys.stderr.write(f"Invalid JSON: {e}\n")
                sys.stderr.flush()
            except Exception as e:
                sys.stderr.write(f"Error processing command: {e}\n")
                sys.stderr.flush()

if __name__ == '__main__':
    runtime = PythonRuntime()
    runtime.run()

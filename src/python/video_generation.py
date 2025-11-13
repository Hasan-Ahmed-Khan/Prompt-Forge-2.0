#!/usr/bin/env python3
"""
Video Generation Module for PromptForge
Handles AnimateDiff and Stable Video Diffusion pipelines
"""

import torch
import numpy as np
from typing import Dict, Any, List, Optional, Tuple
from PIL import Image
import os
import tempfile

class VideoGenerationManager:
    """Manages video generation pipelines"""
    
    def __init__(self):
        self.loaded_pipelines = {}
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.dtype = torch.float16 if torch.cuda.is_available() else torch.float32
        
    def load_animatediff_pipeline(self, model_path: str, motion_module_path: Optional[str] = None) -> Dict[str, Any]:
        """
        Load AnimateDiff pipeline
        
        Args:
            model_path: Path to base Stable Diffusion model
            motion_module_path: Path to motion module (optional)
            
        Returns:
            Pipeline info dictionary
        """
        try:
            from diffusers import AnimateDiffPipeline, MotionAdapter, DDIMScheduler
            from diffusers.utils import export_to_video
            
            pipeline_id = f"animatediff_{model_path}"
            
            if pipeline_id in self.loaded_pipelines:
                return {
                    'status': 'already_loaded',
                    'pipeline_id': pipeline_id
                }
            
            # Load motion adapter if provided
            if motion_module_path:
                adapter = MotionAdapter.from_pretrained(motion_module_path, torch_dtype=self.dtype)
            else:
                # Use default motion module
                adapter = MotionAdapter.from_pretrained(
                    "guoyww/animatediff-motion-adapter-v1-5-2",
                    torch_dtype=self.dtype
                )
            
            # Load pipeline
            pipe = AnimateDiffPipeline.from_pretrained(
                model_path,
                motion_adapter=adapter,
                torch_dtype=self.dtype
            )
            
            # Use DDIM scheduler for better quality
            pipe.scheduler = DDIMScheduler.from_config(
                pipe.scheduler.config,
                beta_schedule="linear",
                steps_offset=1,
                clip_sample=False
            )
            
            # Enable optimizations
            if self.device == "cuda":
                pipe.enable_model_cpu_offload()
                pipe.enable_vae_slicing()
            
            pipe = pipe.to(self.device)
            
            self.loaded_pipelines[pipeline_id] = {
                'pipeline': pipe,
                'type': 'animatediff',
                'model_path': model_path
            }
            
            return {
                'status': 'loaded',
                'pipeline_id': pipeline_id,
                'device': self.device
            }
            
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def load_svd_pipeline(self, model_path: str = "stabilityai/stable-video-diffusion-img2vid") -> Dict[str, Any]:
        """
        Load Stable Video Diffusion pipeline
        
        Args:
            model_path: Path or HuggingFace model ID
            
        Returns:
            Pipeline info dictionary
        """
        try:
            from diffusers import StableVideoDiffusionPipeline
            from diffusers.utils import export_to_video
            
            pipeline_id = f"svd_{model_path}"
            
            if pipeline_id in self.loaded_pipelines:
                return {
                    'status': 'already_loaded',
                    'pipeline_id': pipeline_id
                }
            
            # Load pipeline
            pipe = StableVideoDiffusionPipeline.from_pretrained(
                model_path,
                torch_dtype=self.dtype,
                variant="fp16" if self.device == "cuda" else None
            )
            
            # Enable optimizations
            if self.device == "cuda":
                pipe.enable_model_cpu_offload()
                pipe.enable_vae_slicing()
            
            pipe = pipe.to(self.device)
            
            self.loaded_pipelines[pipeline_id] = {
                'pipeline': pipe,
                'type': 'svd',
                'model_path': model_path
            }
            
            return {
                'status': 'loaded',
                'pipeline_id': pipeline_id,
                'device': self.device
            }
            
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def generate_video_animatediff(
        self,
        pipeline_id: str,
        prompt: str,
        negative_prompt: str = "",
        num_frames: int = 16,
        num_inference_steps: int = 25,
        guidance_scale: float = 7.5,
        width: int = 512,
        height: int = 512,
        fps: int = 8,
        seed: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Generate video using AnimateDiff
        
        Args:
            pipeline_id: Pipeline identifier
            prompt: Text prompt
            negative_prompt: Negative prompt
            num_frames: Number of frames to generate
            num_inference_steps: Number of denoising steps
            guidance_scale: Guidance scale
            width: Video width
            height: Video height
            fps: Frames per second
            seed: Random seed
            
        Returns:
            Generation result with video path
        """
        try:
            if pipeline_id not in self.loaded_pipelines:
                return {
                    'status': 'error',
                    'error': f'Pipeline not loaded: {pipeline_id}'
                }
            
            pipeline_info = self.loaded_pipelines[pipeline_id]
            pipe = pipeline_info['pipeline']
            
            # Set seed if provided
            generator = None
            if seed is not None:
                generator = torch.Generator(device=self.device).manual_seed(seed)
            
            # Generate video
            output = pipe(
                prompt=prompt,
                negative_prompt=negative_prompt,
                num_frames=num_frames,
                num_inference_steps=num_inference_steps,
                guidance_scale=guidance_scale,
                width=width,
                height=height,
                generator=generator
            )
            
            frames = output.frames[0]
            
            # Save video to temporary file
            from diffusers.utils import export_to_video
            temp_dir = tempfile.gettempdir()
            video_path = os.path.join(temp_dir, f"animatediff_{seed or 'random'}.mp4")
            export_to_video(frames, video_path, fps=fps)
            
            return {
                'status': 'success',
                'video_path': video_path,
                'num_frames': len(frames),
                'fps': fps,
                'width': width,
                'height': height
            }
            
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def generate_video_svd(
        self,
        pipeline_id: str,
        image: np.ndarray,
        num_frames: int = 25,
        num_inference_steps: int = 25,
        fps: int = 7,
        motion_bucket_id: int = 127,
        noise_aug_strength: float = 0.02,
        decode_chunk_size: int = 8,
        seed: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Generate video using Stable Video Diffusion (image-to-video)
        
        Args:
            pipeline_id: Pipeline identifier
            image: Input image as numpy array
            num_frames: Number of frames to generate
            num_inference_steps: Number of denoising steps
            fps: Frames per second
            motion_bucket_id: Motion intensity (higher = more motion)
            noise_aug_strength: Noise augmentation strength
            decode_chunk_size: Decode chunk size for memory efficiency
            seed: Random seed
            
        Returns:
            Generation result with video path
        """
        try:
            if pipeline_id not in self.loaded_pipelines:
                return {
                    'status': 'error',
                    'error': f'Pipeline not loaded: {pipeline_id}'
                }
            
            pipeline_info = self.loaded_pipelines[pipeline_id]
            pipe = pipeline_info['pipeline']
            
            # Convert numpy array to PIL Image
            if isinstance(image, np.ndarray):
                image = Image.fromarray(image.astype('uint8'))
            
            # Resize image to required dimensions (1024x576 for SVD)
            image = image.resize((1024, 576))
            
            # Set seed if provided
            generator = None
            if seed is not None:
                generator = torch.Generator(device=self.device).manual_seed(seed)
            
            # Generate video
            output = pipe(
                image=image,
                num_frames=num_frames,
                num_inference_steps=num_inference_steps,
                fps=fps,
                motion_bucket_id=motion_bucket_id,
                noise_aug_strength=noise_aug_strength,
                decode_chunk_size=decode_chunk_size,
                generator=generator
            )
            
            frames = output.frames[0]
            
            # Save video to temporary file
            from diffusers.utils import export_to_video
            temp_dir = tempfile.gettempdir()
            video_path = os.path.join(temp_dir, f"svd_{seed or 'random'}.mp4")
            export_to_video(frames, video_path, fps=fps)
            
            return {
                'status': 'success',
                'video_path': video_path,
                'num_frames': len(frames),
                'fps': fps,
                'width': 1024,
                'height': 576
            }
            
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def unload_pipeline(self, pipeline_id: str) -> Dict[str, Any]:
        """
        Unload a video generation pipeline
        
        Args:
            pipeline_id: Pipeline identifier
            
        Returns:
            Status dictionary
        """
        try:
            if pipeline_id in self.loaded_pipelines:
                del self.loaded_pipelines[pipeline_id]
                
                # Clear CUDA cache if available
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                
                return {
                    'status': 'unloaded',
                    'pipeline_id': pipeline_id
                }
            else:
                return {
                    'status': 'not_found',
                    'pipeline_id': pipeline_id
                }
                
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def get_loaded_pipelines(self) -> Dict[str, Any]:
        """
        Get list of loaded pipelines
        
        Returns:
            Dictionary of loaded pipelines
        """
        return {
            pipeline_id: {
                'type': info['type'],
                'model_path': info['model_path']
            }
            for pipeline_id, info in self.loaded_pipelines.items()
        }

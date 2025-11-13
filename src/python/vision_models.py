"""
Vision Models Module for PromptForge
Handles CLIP, image captioning, and vision analysis
"""

import numpy as np
from typing import Dict, Any, Optional, List
import json

class VisionModelManager:
    """Manages vision models for image analysis and captioning"""
    
    def __init__(self):
        self.clip_models = {}
        self.caption_models = {}
        self.loaded_models = {}
    
    def load_clip_vision(self, clip_name: str) -> Dict[str, Any]:
        """
        Load CLIP vision model
        """
        try:
            # Check if already loaded
            if clip_name in self.clip_models:
                return {'clip_vision': self.clip_models[clip_name]}
            
            # Try to import transformers
            try:
                from transformers import CLIPProcessor, CLIPModel
                import torch
                
                # Map model names to HuggingFace model IDs
                model_map = {
                    'ViT-L-14': 'openai/clip-vit-large-patch14',
                    'ViT-H-14': 'laion/CLIP-ViT-H-14-laion2B-s32B-b79K',
                    'ViT-g-14': 'laion/CLIP-ViT-g-14-laion2B-s12B-b42K',
                    'ViT-B-32': 'openai/clip-vit-base-patch32',
                    'ViT-B-16': 'openai/clip-vit-base-patch16',
                }
                
                model_id = model_map.get(clip_name, 'openai/clip-vit-large-patch14')
                
                # Load model and processor
                model = CLIPModel.from_pretrained(model_id)
                processor = CLIPProcessor.from_pretrained(model_id)
                
                # Move to GPU if available
                device = 'cuda' if torch.cuda.is_available() else 'cpu'
                model = model.to(device)
                model.eval()
                
                clip_data = {
                    'model': model,
                    'processor': processor,
                    'device': device,
                    'name': clip_name,
                }
                
                self.clip_models[clip_name] = clip_data
                
                return {'clip_vision': clip_data}
            
            except ImportError:
                # Fallback: return placeholder
                return {
                    'clip_vision': {
                        'name': clip_name,
                        'placeholder': True,
                        'message': 'CLIP model not available - transformers not installed'
                    }
                }
        
        except Exception as e:
            raise Exception(f"Failed to load CLIP vision model: {str(e)}")
    
    def clip_vision_encode(self, image: np.ndarray, clip_vision: Dict[str, Any]) -> Dict[str, Any]:
        """
        Encode image using CLIP vision model
        """
        try:
            if clip_vision.get('placeholder'):
                # Return placeholder embedding
                return {
                    'embedding': np.random.randn(768).tolist(),
                    'placeholder': True
                }
            
            from PIL import Image
            import torch
            
            model = clip_vision['model']
            processor = clip_vision['processor']
            device = clip_vision['device']
            
            # Convert numpy array to PIL Image
            if image.max() <= 1.0:
                image = (image * 255).astype(np.uint8)
            pil_image = Image.fromarray(image)
            
            # Process image
            inputs = processor(images=pil_image, return_tensors="pt")
            inputs = {k: v.to(device) for k, v in inputs.items()}
            
            # Get image features
            with torch.no_grad():
                image_features = model.get_image_features(**inputs)
            
            # Normalize features
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            
            return {
                'embedding': image_features.cpu().numpy().tolist()
            }
        
        except Exception as e:
            raise Exception(f"Failed to encode image with CLIP: {str(e)}")
    
    def clip_interrogate(
        self,
        image: np.ndarray,
        mode: str = 'best',
        max_flavors: int = 32
    ) -> Dict[str, str]:
        """
        Generate prompt from image using CLIP interrogation
        """
        try:
            # Try to use clip-interrogator if available
            try:
                from clip_interrogator import Config, Interrogator
                from PIL import Image
                
                # Convert numpy to PIL
                if image.max() <= 1.0:
                    image = (image * 255).astype(np.uint8)
                pil_image = Image.fromarray(image)
                
                # Configure interrogator
                config = Config()
                config.clip_model_name = "ViT-L-14/openai"
                config.chunk_size = 2048
                config.flavor_intermediate_count = max_flavors
                
                # Create interrogator
                ci = Interrogator(config)
                
                # Generate prompt based on mode
                if mode == 'fast':
                    prompt = ci.interrogate_fast(pil_image)
                elif mode == 'classic':
                    prompt = ci.interrogate_classic(pil_image)
                elif mode == 'negative':
                    prompt = ci.interrogate_negative(pil_image)
                else:  # best
                    prompt = ci.interrogate(pil_image)
                
                return {'prompt': prompt}
            
            except ImportError:
                # Fallback: use basic CLIP with predefined labels
                return self._basic_clip_interrogate(image, mode)
        
        except Exception as e:
            raise Exception(f"Failed to interrogate image: {str(e)}")
    
    def _basic_clip_interrogate(self, image: np.ndarray, mode: str) -> Dict[str, str]:
        """
        Basic CLIP interrogation using predefined labels
        """
        # Predefined style and subject labels
        styles = [
            "photograph", "digital art", "painting", "illustration", "3d render",
            "sketch", "anime", "realistic", "abstract", "minimalist"
        ]
        
        subjects = [
            "person", "landscape", "portrait", "animal", "building", "object",
            "nature", "urban", "interior", "food", "vehicle", "abstract"
        ]
        
        qualities = [
            "high quality", "detailed", "professional", "artistic", "beautiful",
            "dramatic lighting", "vibrant colors", "sharp focus"
        ]
        
        # Simple placeholder - in real implementation would use CLIP similarity
        prompt_parts = [
            np.random.choice(subjects),
            np.random.choice(styles),
            ", ".join(np.random.choice(qualities, size=2, replace=False))
        ]
        
        prompt = ", ".join(prompt_parts)
        
        return {'prompt': prompt}
    
    def generate_caption(
        self,
        image: np.ndarray,
        model: str = 'blip2',
        prompt: str = '',
        max_length: int = 50,
        temperature: float = 1.0
    ) -> Dict[str, str]:
        """
        Generate caption for image using various models
        """
        try:
            if model in ['gpt4v', 'gemini-vision']:
                return self._generate_caption_api(image, model, prompt, max_length)
            else:
                return self._generate_caption_local(image, model, prompt, max_length, temperature)
        
        except Exception as e:
            raise Exception(f"Failed to generate caption: {str(e)}")
    
    def _generate_caption_local(
        self,
        image: np.ndarray,
        model: str,
        prompt: str,
        max_length: int,
        temperature: float
    ) -> Dict[str, str]:
        """
        Generate caption using local models (BLIP, GIT)
        """
        try:
            from transformers import AutoProcessor, AutoModelForCausalLM, BlipProcessor, BlipForConditionalGeneration
            from PIL import Image
            import torch
            
            # Convert numpy to PIL
            if image.max() <= 1.0:
                image = (image * 255).astype(np.uint8)
            pil_image = Image.fromarray(image)
            
            device = 'cuda' if torch.cuda.is_available() else 'cpu'
            
            # Load appropriate model
            if model == 'blip':
                processor = BlipProcessor.from_pretrained("Salesforce/blip-image-captioning-base")
                model_obj = BlipForConditionalGeneration.from_pretrained("Salesforce/blip-image-captioning-base")
            elif model == 'blip2':
                processor = AutoProcessor.from_pretrained("Salesforce/blip2-opt-2.7b")
                model_obj = AutoModelForCausalLM.from_pretrained("Salesforce/blip2-opt-2.7b")
            elif model == 'git-large':
                processor = AutoProcessor.from_pretrained("microsoft/git-large-coco")
                model_obj = AutoModelForCausalLM.from_pretrained("microsoft/git-large-coco")
            else:
                raise ValueError(f"Unknown local model: {model}")
            
            model_obj = model_obj.to(device)
            
            # Process image
            if prompt:
                inputs = processor(pil_image, text=prompt, return_tensors="pt").to(device)
            else:
                inputs = processor(pil_image, return_tensors="pt").to(device)
            
            # Generate caption
            with torch.no_grad():
                outputs = model_obj.generate(
                    **inputs,
                    max_length=max_length,
                    temperature=temperature,
                    do_sample=temperature > 0,
                )
            
            caption = processor.decode(outputs[0], skip_special_tokens=True)
            
            return {'caption': caption}
        
        except ImportError:
            # Fallback: return placeholder
            return {
                'caption': f"[Placeholder caption - {model} not available. Install transformers library.]"
            }
        except Exception as e:
            raise Exception(f"Failed to generate caption with {model}: {str(e)}")
    
    def _generate_caption_api(
        self,
        image: np.ndarray,
        model: str,
        prompt: str,
        max_length: int
    ) -> Dict[str, str]:
        """
        Generate caption using cloud APIs (GPT-4V, Gemini Vision)
        """
        # Placeholder for API integration
        # In production, this would call OpenAI or Google APIs
        return {
            'caption': f"[API caption generation with {model} - requires API key configuration]"
        }
    
    def analyze_image(
        self,
        image: np.ndarray,
        analyze_objects: bool = True,
        analyze_style: bool = True,
        analyze_colors: bool = True,
        analyze_composition: bool = False
    ) -> Dict[str, str]:
        """
        Comprehensive image analysis
        """
        try:
            analysis_parts = []
            tags = []
            metadata = {}
            
            # Basic image info
            h, w = image.shape[:2]
            metadata['dimensions'] = f"{w}x{h}"
            metadata['aspect_ratio'] = f"{w/h:.2f}"
            
            # Color analysis
            if analyze_colors:
                colors = self._analyze_colors(image)
                analysis_parts.append(f"Colors: {colors['description']}")
                tags.extend(colors['tags'])
                metadata['dominant_colors'] = colors['dominant']
            
            # Style analysis (placeholder)
            if analyze_style:
                style = self._analyze_style(image)
                analysis_parts.append(f"Style: {style['description']}")
                tags.extend(style['tags'])
            
            # Object detection (placeholder)
            if analyze_objects:
                objects = self._detect_objects(image)
                analysis_parts.append(f"Objects: {objects['description']}")
                tags.extend(objects['tags'])
            
            # Composition analysis
            if analyze_composition:
                composition = self._analyze_composition(image)
                analysis_parts.append(f"Composition: {composition['description']}")
            
            return {
                'analysis': ". ".join(analysis_parts),
                'tags': ", ".join(set(tags)),
                'metadata': json.dumps(metadata)
            }
        
        except Exception as e:
            raise Exception(f"Failed to analyze image: {str(e)}")
    
    def _analyze_colors(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze image colors"""
        # Calculate dominant colors
        pixels = image.reshape(-1, 3)
        
        # Simple color analysis
        mean_color = pixels.mean(axis=0)
        brightness = mean_color.mean()
        
        # Determine color description
        if brightness > 0.7:
            brightness_desc = "bright"
        elif brightness < 0.3:
            brightness_desc = "dark"
        else:
            brightness_desc = "medium"
        
        # Determine dominant hue
        if mean_color[0] > mean_color[1] and mean_color[0] > mean_color[2]:
            hue_desc = "reddish"
        elif mean_color[1] > mean_color[0] and mean_color[1] > mean_color[2]:
            hue_desc = "greenish"
        elif mean_color[2] > mean_color[0] and mean_color[2] > mean_color[1]:
            hue_desc = "bluish"
        else:
            hue_desc = "neutral"
        
        return {
            'description': f"{brightness_desc}, {hue_desc} tones",
            'tags': [brightness_desc, hue_desc],
            'dominant': [int(c * 255) for c in mean_color]
        }
    
    def _analyze_style(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze image style (placeholder)"""
        # Placeholder - would use style classification model
        return {
            'description': "photographic style",
            'tags': ["photograph", "realistic"]
        }
    
    def _detect_objects(self, image: np.ndarray) -> Dict[str, Any]:
        """Detect objects in image (placeholder)"""
        # Placeholder - would use object detection model
        return {
            'description': "various objects detected",
            'tags': ["objects", "scene"]
        }
    
    def _analyze_composition(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze image composition"""
        h, w = image.shape[:2]
        aspect = w / h
        
        if aspect > 1.5:
            comp = "wide landscape composition"
        elif aspect < 0.7:
            comp = "tall portrait composition"
        else:
            comp = "balanced square composition"
        
        return {
            'description': comp
        }

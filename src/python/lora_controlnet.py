"""
LoRA and ControlNet Module for PromptForge
Handles LoRA loading, merging, and ControlNet preprocessing
"""

import numpy as np
from typing import Dict, Any, List, Optional
import re

class LoRAControlNetManager:
    """Manages LoRA and ControlNet operations"""
    
    def __init__(self):
        self.loaded_loras = {}
        self.loaded_controlnets = {}
        self.lora_database = self._build_lora_database()
    
    def _build_lora_database(self) -> Dict[str, Dict[str, Any]]:
        """
        Build database of available LoRAs with metadata
        In production, this would load from a real database
        """
        return {
            'anime_style': {
                'category': 'style',
                'keywords': ['anime', 'manga', 'cartoon', 'cel shaded'],
                'description': 'Anime/manga art style'
            },
            'realistic_photo': {
                'category': 'style',
                'keywords': ['realistic', 'photorealistic', 'photo', 'photography'],
                'description': 'Photorealistic style'
            },
            'oil_painting': {
                'category': 'style',
                'keywords': ['oil painting', 'painted', 'artistic', 'canvas'],
                'description': 'Oil painting style'
            },
            'cyberpunk': {
                'category': 'concept',
                'keywords': ['cyberpunk', 'neon', 'futuristic', 'sci-fi'],
                'description': 'Cyberpunk aesthetic'
            },
            'fantasy': {
                'category': 'concept',
                'keywords': ['fantasy', 'magical', 'medieval', 'dragon'],
                'description': 'Fantasy theme'
            },
        }
    
    def apply_lora_stack(
        self,
        model: Dict[str, Any],
        clip: Dict[str, Any],
        loras: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Apply multiple LoRAs to model and CLIP
        """
        try:
            # In production, this would actually load and merge LoRA weights
            # For now, return placeholder with metadata
            
            applied_loras = []
            total_model_strength = 0
            total_clip_strength = 0
            
            for lora in loras:
                name = lora['name']
                strength_model = lora['strength_model']
                strength_clip = lora['strength_clip']
                
                applied_loras.append({
                    'name': name,
                    'strength_model': strength_model,
                    'strength_clip': strength_clip
                })
                
                total_model_strength += abs(strength_model)
                total_clip_strength += abs(strength_clip)
            
            # Create modified model/clip with LoRA metadata
            modified_model = {
                **model,
                'loras': applied_loras,
                'total_lora_strength': total_model_strength
            }
            
            modified_clip = {
                **clip,
                'loras': applied_loras,
                'total_lora_strength': total_clip_strength
            }
            
            return {
                'model': modified_model,
                'clip': modified_clip
            }
        
        except Exception as e:
            raise Exception(f"Failed to apply LoRA stack: {str(e)}")
    
    def suggest_loras(
        self,
        prompt: str,
        max_suggestions: int = 3,
        category_filter: str = 'all'
    ) -> Dict[str, str]:
        """
        Suggest LoRAs based on prompt analysis
        """
        try:
            prompt_lower = prompt.lower()
            suggestions = []
            reasoning_parts = []
            
            # Score each LoRA based on keyword matches
            scores = {}
            for lora_name, lora_data in self.lora_database.items():
                # Skip if category filter doesn't match
                if category_filter != 'all' and lora_data['category'] != category_filter:
                    continue
                
                score = 0
                matched_keywords = []
                
                for keyword in lora_data['keywords']:
                    if keyword in prompt_lower:
                        score += 1
                        matched_keywords.append(keyword)
                
                if score > 0:
                    scores[lora_name] = {
                        'score': score,
                        'keywords': matched_keywords,
                        'description': lora_data['description']
                    }
            
            # Sort by score and take top suggestions
            sorted_loras = sorted(scores.items(), key=lambda x: x[1]['score'], reverse=True)
            top_loras = sorted_loras[:max_suggestions]
            
            # Build suggestions and reasoning
            for lora_name, data in top_loras:
                suggestions.append(lora_name)
                reasoning_parts.append(
                    f"{lora_name}: {data['description']} "
                    f"(matched: {', '.join(data['keywords'])})"
                )
            
            if not suggestions:
                suggestions = ['No specific LoRA suggestions for this prompt']
                reasoning_parts = ['Prompt does not match any known LoRA keywords']
            
            return {
                'suggestions': '\n'.join(suggestions),
                'reasoning': '\n'.join(reasoning_parts)
            }
        
        except Exception as e:
            raise Exception(f"Failed to suggest LoRAs: {str(e)}")
    
    def controlnet_preprocess(
        self,
        image: np.ndarray,
        preprocessor: str,
        resolution: int = 512,
        threshold_a: int = 100,
        threshold_b: int = 200
    ) -> Dict[str, Any]:
        """
        Preprocess image for ControlNet
        """
        try:
            # Try to import controlnet_aux for preprocessing
            try:
                from controlnet_aux import (
                    CannyDetector,
                    MidasDetector,
                    OpenposeDetector,
                    HEDdetector,
                    MLSDdetector,
                )
                from PIL import Image
                
                # Convert numpy to PIL
                if image.max() <= 1.0:
                    image = (image * 255).astype(np.uint8)
                pil_image = Image.fromarray(image)
                
                # Resize to target resolution
                pil_image = pil_image.resize((resolution, resolution), Image.LANCZOS)
                
                # Apply appropriate preprocessor
                if preprocessor == 'canny':
                    detector = CannyDetector()
                    result = detector(pil_image, low_threshold=threshold_a, high_threshold=threshold_b)
                
                elif preprocessor == 'depth':
                    detector = MidasDetector.from_pretrained("lllyasviel/Annotators")
                    result = detector(pil_image)
                
                elif preprocessor == 'openpose':
                    detector = OpenposeDetector.from_pretrained("lllyasviel/Annotators")
                    result = detector(pil_image)
                
                elif preprocessor == 'hed':
                    detector = HEDdetector.from_pretrained("lllyasviel/Annotators")
                    result = detector(pil_image)
                
                elif preprocessor == 'mlsd':
                    detector = MLSDdetector.from_pretrained("lllyasviel/Annotators")
                    result = detector(pil_image)
                
                else:
                    # Fallback: return grayscale
                    result = pil_image.convert('L').convert('RGB')
                
                # Convert back to numpy
                result_array = np.array(result).astype(np.float32) / 255.0
                
                return {'image': result_array.tolist()}
            
            except ImportError:
                # Fallback: basic preprocessing
                return self._basic_controlnet_preprocess(image, preprocessor, threshold_a, threshold_b)
        
        except Exception as e:
            raise Exception(f"Failed to preprocess for ControlNet: {str(e)}")
    
    def _basic_controlnet_preprocess(
        self,
        image: np.ndarray,
        preprocessor: str,
        threshold_a: int,
        threshold_b: int
    ) -> Dict[str, Any]:
        """
        Basic ControlNet preprocessing without external libraries
        """
        try:
            import cv2
            
            # Convert to uint8 if needed
            if image.max() <= 1.0:
                image = (image * 255).astype(np.uint8)
            
            if preprocessor == 'canny':
                # Canny edge detection
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
                edges = cv2.Canny(gray, threshold_a, threshold_b)
                result = cv2.cvtColor(edges, cv2.COLOR_GRAY2RGB)
            
            elif preprocessor == 'depth':
                # Simple depth estimation (placeholder)
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
                result = cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB)
            
            else:
                # Default: grayscale
                gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
                result = cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB)
            
            # Normalize
            result = result.astype(np.float32) / 255.0
            
            return {'image': result.tolist()}
        
        except Exception as e:
            # Ultimate fallback: return original image
            return {'image': image.tolist()}
    
    def apply_multi_controlnet(
        self,
        conditioning: Dict[str, Any],
        controlnets: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Apply multiple ControlNets to conditioning
        """
        try:
            # In production, this would actually apply ControlNet conditioning
            # For now, return placeholder with metadata
            
            applied_controlnets = []
            total_strength = 0
            
            for cn in controlnets:
                control_net = cn['control_net']
                image = cn['image']
                strength = cn['strength']
                
                applied_controlnets.append({
                    'control_net': control_net,
                    'strength': strength,
                    'image_shape': np.array(image).shape if isinstance(image, list) else image.shape
                })
                
                total_strength += strength
            
            # Create modified conditioning with ControlNet metadata
            modified_conditioning = {
                **conditioning,
                'controlnets': applied_controlnets,
                'total_controlnet_strength': total_strength
            }
            
            return {
                'conditioning': modified_conditioning
            }
        
        except Exception as e:
            raise Exception(f"Failed to apply multi-ControlNet: {str(e)}")

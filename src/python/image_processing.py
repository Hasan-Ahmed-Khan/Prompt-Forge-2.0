"""
Image Processing Module for PromptForge
Handles image loading, preprocessing, and manipulation
"""

import numpy as np
from PIL import Image, ImageFilter, ImageOps
import io
import base64
from typing import Dict, Any, Tuple, Optional

class ImageProcessor:
    """Handles all image processing operations"""
    
    @staticmethod
    def load_image_from_path(image_path: str) -> Tuple[np.ndarray, Optional[np.ndarray]]:
        """
        Load image from file path
        Returns: (image_array, mask_array or None)
        """
        try:
            img = Image.open(image_path)
            
            # Convert to RGB if needed
            if img.mode == 'RGBA':
                # Extract alpha channel as mask
                mask = np.array(img.split()[-1]).astype(np.float32) / 255.0
                img = img.convert('RGB')
            elif img.mode != 'RGB':
                img = img.convert('RGB')
                mask = None
            else:
                mask = None
            
            # Convert to numpy array [H, W, C] normalized to [0, 1]
            image_array = np.array(img).astype(np.float32) / 255.0
            
            return image_array, mask
        except Exception as e:
            raise Exception(f"Failed to load image: {str(e)}")
    
    @staticmethod
    def load_image_from_buffer(image_buffer_b64: str) -> Tuple[np.ndarray, Optional[np.ndarray]]:
        """
        Load image from base64 encoded buffer
        Returns: (image_array, mask_array or None)
        """
        try:
            image_bytes = base64.b64decode(image_buffer_b64)
            img = Image.open(io.BytesIO(image_bytes))
            
            # Convert to RGB if needed
            if img.mode == 'RGBA':
                mask = np.array(img.split()[-1]).astype(np.float32) / 255.0
                img = img.convert('RGB')
            elif img.mode != 'RGB':
                img = img.convert('RGB')
                mask = None
            else:
                mask = None
            
            image_array = np.array(img).astype(np.float32) / 255.0
            
            return image_array, mask
        except Exception as e:
            raise Exception(f"Failed to load image from buffer: {str(e)}")
    
    @staticmethod
    def preprocess_image(
        image: np.ndarray,
        target_width: int,
        target_height: int,
        resize_mode: str = 'fit',
        normalize: bool = True,
        pad_color: str = '#000000'
    ) -> np.ndarray:
        """
        Preprocess image with resizing and normalization
        """
        try:
            # Convert to PIL Image
            img = Image.fromarray((image * 255).astype(np.uint8))
            orig_width, orig_height = img.size
            
            if resize_mode == 'stretch':
                # Simple resize
                img = img.resize((target_width, target_height), Image.LANCZOS)
            
            elif resize_mode == 'crop':
                # Center crop
                aspect_ratio = target_width / target_height
                img_aspect = orig_width / orig_height
                
                if img_aspect > aspect_ratio:
                    # Image is wider, crop width
                    new_width = int(orig_height * aspect_ratio)
                    left = (orig_width - new_width) // 2
                    img = img.crop((left, 0, left + new_width, orig_height))
                else:
                    # Image is taller, crop height
                    new_height = int(orig_width / aspect_ratio)
                    top = (orig_height - new_height) // 2
                    img = img.crop((0, top, orig_width, top + new_height))
                
                img = img.resize((target_width, target_height), Image.LANCZOS)
            
            elif resize_mode == 'pad':
                # Pad to fit
                img.thumbnail((target_width, target_height), Image.LANCZOS)
                
                # Parse pad color
                if pad_color.startswith('#'):
                    pad_color = tuple(int(pad_color[i:i+2], 16) for i in (1, 3, 5))
                else:
                    pad_color = (0, 0, 0)
                
                # Create padded image
                padded = Image.new('RGB', (target_width, target_height), pad_color)
                paste_x = (target_width - img.width) // 2
                paste_y = (target_height - img.height) // 2
                padded.paste(img, (paste_x, paste_y))
                img = padded
            
            else:  # 'fit'
                # Resize to fit within bounds
                img.thumbnail((target_width, target_height), Image.LANCZOS)
                
                # Pad to exact size
                padded = Image.new('RGB', (target_width, target_height), (0, 0, 0))
                paste_x = (target_width - img.width) // 2
                paste_y = (target_height - img.height) // 2
                padded.paste(img, (paste_x, paste_y))
                img = padded
            
            # Convert back to numpy
            result = np.array(img).astype(np.float32)
            
            if normalize:
                result = result / 255.0
            
            return result
        except Exception as e:
            raise Exception(f"Failed to preprocess image: {str(e)}")
    
    @staticmethod
    def create_mask_from_image(
        image: np.ndarray,
        method: str = 'alpha',
        threshold: float = 0.5,
        color: str = '#000000',
        tolerance: float = 0.1,
        invert: bool = False
    ) -> np.ndarray:
        """
        Create mask from image using various methods
        """
        try:
            if method == 'alpha':
                # This should be handled during image loading
                # Create a full mask if no alpha
                mask = np.ones((image.shape[0], image.shape[1]), dtype=np.float32)
            
            elif method == 'threshold':
                # Threshold based on luminance
                gray = np.mean(image, axis=2)
                mask = (gray > threshold).astype(np.float32)
            
            elif method == 'luminance':
                # Use luminance as mask
                mask = np.mean(image, axis=2).astype(np.float32)
            
            elif method == 'color':
                # Color-based masking
                if color.startswith('#'):
                    target_color = np.array([int(color[i:i+2], 16) for i in (1, 3, 5)]) / 255.0
                else:
                    target_color = np.array([0, 0, 0])
                
                # Calculate color distance
                diff = np.sqrt(np.sum((image - target_color) ** 2, axis=2))
                mask = (diff < tolerance).astype(np.float32)
            
            else:
                raise ValueError(f"Unknown mask method: {method}")
            
            if invert:
                mask = 1.0 - mask
            
            return mask
        except Exception as e:
            raise Exception(f"Failed to create mask: {str(e)}")
    
    @staticmethod
    def preprocess_inpaint(
        image: np.ndarray,
        mask: np.ndarray,
        grow_mask: int = 6,
        blur_mask: int = 6
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Preprocess image and mask for inpainting
        """
        try:
            # Convert mask to PIL Image
            mask_img = Image.fromarray((mask * 255).astype(np.uint8), mode='L')
            
            # Grow mask (dilation)
            if grow_mask > 0:
                mask_img = mask_img.filter(ImageFilter.MaxFilter(grow_mask * 2 + 1))
            
            # Blur mask (feathering)
            if blur_mask > 0:
                mask_img = mask_img.filter(ImageFilter.GaussianBlur(blur_mask))
            
            # Convert back to numpy
            processed_mask = np.array(mask_img).astype(np.float32) / 255.0
            
            return image, processed_mask
        except Exception as e:
            raise Exception(f"Failed to preprocess inpaint: {str(e)}")
    
    @staticmethod
    def preprocess_outpaint(
        image: np.ndarray,
        left: int = 0,
        right: int = 0,
        top: int = 0,
        bottom: int = 0,
        feather: int = 40
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Extend image canvas and create mask for outpainting
        """
        try:
            h, w = image.shape[:2]
            new_h = h + top + bottom
            new_w = w + left + right
            
            # Create extended image
            extended = np.zeros((new_h, new_w, 3), dtype=np.float32)
            extended[top:top+h, left:left+w] = image
            
            # Create mask (1 for areas to inpaint, 0 for original)
            mask = np.ones((new_h, new_w), dtype=np.float32)
            mask[top:top+h, left:left+w] = 0
            
            # Feather the mask edges
            if feather > 0:
                mask_img = Image.fromarray((mask * 255).astype(np.uint8), mode='L')
                
                # Create feathered transition
                for i in range(feather):
                    alpha = i / feather
                    # Top edge
                    if top > 0 and i < top:
                        mask[top - i - 1, left:left+w] = alpha
                    # Bottom edge
                    if bottom > 0 and i < bottom:
                        mask[top + h + i, left:left+w] = alpha
                    # Left edge
                    if left > 0 and i < left:
                        mask[top:top+h, left - i - 1] = alpha
                    # Right edge
                    if right > 0 and i < right:
                        mask[top:top+h, left + w + i] = alpha
            
            return extended, mask
        except Exception as e:
            raise Exception(f"Failed to preprocess outpaint: {str(e)}")
    
    @staticmethod
    def image_to_tensor(image: np.ndarray) -> Dict[str, Any]:
        """
        Convert numpy image to tensor format for model input
        """
        # Add batch dimension if needed
        if len(image.shape) == 3:
            image = np.expand_dims(image, axis=0)
        
        return {
            'samples': image,
            'shape': image.shape,
            'dtype': str(image.dtype)
        }
    
    @staticmethod
    def tensor_to_image(tensor: Dict[str, Any]) -> np.ndarray:
        """
        Convert tensor format back to numpy image
        """
        samples = tensor.get('samples', tensor)
        
        # Remove batch dimension if present
        if isinstance(samples, np.ndarray) and len(samples.shape) == 4:
            samples = samples[0]
        
        return samples

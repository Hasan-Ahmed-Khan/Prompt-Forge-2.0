# Video Generation Nodes

This directory contains ComfyUI-compatible nodes for video generation using AnimateDiff and Stable Video Diffusion (SVD).

## Available Nodes

### Loaders

#### LoadAnimateDiffModel
Loads an AnimateDiff model for text-to-video generation.

**Inputs:**
- `model_path` (STRING, required): Path to base Stable Diffusion model
- `motion_module_path` (STRING, optional): Path to motion module (uses default if not provided)

**Outputs:**
- `pipeline` (ANIMATEDIFF_PIPELINE): Loaded AnimateDiff pipeline

**Example:**
```json
{
  "model_path": "runwayml/stable-diffusion-v1-5",
  "motion_module_path": ""
}
```

#### LoadSVDModel
Loads a Stable Video Diffusion model for image-to-video generation.

**Inputs:**
- `model_path` (STRING, optional): HuggingFace model ID or local path (default: "stabilityai/stable-video-diffusion-img2vid")

**Outputs:**
- `pipeline` (SVD_PIPELINE): Loaded SVD pipeline

### Generation

#### AnimateDiffGenerate
Generates video from text prompt using AnimateDiff.

**Inputs:**
- `pipeline` (ANIMATEDIFF_PIPELINE, required): AnimateDiff pipeline
- `prompt` (STRING, required): Text prompt describing the video
- `negative_prompt` (STRING, optional): Negative prompt
- `num_frames` (INT, optional): Number of frames (8-64, default: 16)
- `num_inference_steps` (INT, optional): Denoising steps (1-100, default: 25)
- `guidance_scale` (FLOAT, optional): CFG scale (1.0-20.0, default: 7.5)
- `width` (INT, optional): Video width (256-1024, default: 512)
- `height` (INT, optional): Video height (256-1024, default: 512)
- `fps` (INT, optional): Frames per second (1-30, default: 8)
- `seed` (INT, optional): Random seed (-1 for random)

**Outputs:**
- `video` (VIDEO): Generated video

**Example:**
```json
{
  "prompt": "a cat walking in a garden, high quality, detailed",
  "negative_prompt": "blurry, low quality, distorted",
  "num_frames": 16,
  "fps": 8,
  "seed": 42
}
```

#### SVDGenerate
Generates video from image using Stable Video Diffusion.

**Inputs:**
- `pipeline` (SVD_PIPELINE, required): SVD pipeline
- `image` (IMAGE, required): Input image
- `num_frames` (INT, optional): Number of frames (14-50, default: 25)
- `num_inference_steps` (INT, optional): Denoising steps (1-100, default: 25)
- `fps` (INT, optional): Frames per second (1-30, default: 7)
- `motion_bucket_id` (INT, optional): Motion intensity (1-255, default: 127, higher = more motion)
- `noise_aug_strength` (FLOAT, optional): Noise augmentation (0.0-1.0, default: 0.02)
- `decode_chunk_size` (INT, optional): Decode chunk size for memory efficiency (1-16, default: 8)
- `seed` (INT, optional): Random seed (-1 for random)

**Outputs:**
- `video` (VIDEO): Generated video

**Example:**
```json
{
  "num_frames": 25,
  "fps": 7,
  "motion_bucket_id": 127,
  "seed": 42
}
```

### Output

#### SaveVideo
Saves generated video to disk.

**Inputs:**
- `video` (VIDEO, required): Video to save
- `filename_prefix` (STRING, optional): Filename prefix (default: "video")

**Outputs:** None (output node)

**Behavior:**
- Saves videos to `{userData}/output/videos/{date}/`
- Automatically generates unique filenames with timestamps
- Cleans up temporary files

#### PreviewVideo
Previews video in the UI.

**Inputs:**
- `video` (VIDEO, required): Video to preview

**Outputs:** None (output node)

**Behavior:**
- Sends video preview event to UI via WebSocket
- Displays video in built-in video player with controls

## Workflow Templates

### Text-to-Video (AnimateDiff)
Template ID: `text-to-video-animatediff`

Generates video from text prompt using AnimateDiff.

**Workflow:**
1. LoadAnimateDiffModel
2. AnimateDiffGenerate
3. PreviewVideo + SaveVideo

### Image-to-Video (SVD)
Template ID: `image-to-video-svd`

Generates video from image using Stable Video Diffusion.

**Workflow:**
1. LoadImage
2. LoadSVDModel
3. SVDGenerate
4. PreviewVideo + SaveVideo

## Python Backend

The video generation functionality is implemented in `src/python/video_generation.py` using:
- **diffusers**: AnimateDiff and SVD pipelines
- **torch**: GPU acceleration
- **imageio**: Video encoding

### Requirements
```
diffusers>=0.21.0
torch>=2.0.0
imageio>=2.31.0
imageio-ffmpeg>=0.4.9
```

### Memory Optimization
- Model CPU offloading for lower VRAM usage
- VAE slicing for memory efficiency
- Configurable decode chunk size for SVD

## Usage Examples

### Text-to-Video with AnimateDiff
```javascript
// Load model
const pipeline = await loadAnimateDiffModel({
  model_path: "runwayml/stable-diffusion-v1-5"
});

// Generate video
const video = await generateVideoAnimateDiff({
  pipeline_id: pipeline,
  prompt: "a cat walking in a garden",
  num_frames: 16,
  fps: 8
});

// Save video
await saveVideo(video, "my_video");
```

### Image-to-Video with SVD
```javascript
// Load image
const image = await loadImage("path/to/image.png");

// Load SVD model
const pipeline = await loadSVDModel();

// Generate video
const video = await generateVideoSVD({
  pipeline_id: pipeline,
  image: image,
  num_frames: 25,
  motion_bucket_id: 127
});

// Preview video
await previewVideo(video);
```

## Performance Tips

1. **Frame Count**: Start with fewer frames (16-25) for faster generation
2. **Resolution**: Lower resolutions generate faster (512x512 for AnimateDiff)
3. **Motion Intensity**: Lower motion_bucket_id values for SVD result in smoother, more subtle motion
4. **Inference Steps**: 20-30 steps usually provide good quality
5. **Memory**: Use decode_chunk_size=4 for SVD if running out of VRAM

## Troubleshooting

### Out of Memory
- Reduce `num_frames`
- Lower `width` and `height`
- Increase `decode_chunk_size` (SVD only)
- Enable model CPU offloading (automatic)

### Slow Generation
- Reduce `num_inference_steps`
- Use smaller models
- Reduce frame count
- Ensure CUDA is available

### Poor Quality
- Increase `num_inference_steps`
- Adjust `guidance_scale` (AnimateDiff)
- Try different `motion_bucket_id` values (SVD)
- Use better quality input images (SVD)

# New Nodes Usage Guide

Quick reference for using the 60+ newly added nodes.

---

## 1. Schedulers - Controlling Noise Schedules

### Basic Usage
```javascript
// Use Karras scheduler (popular for quality)
const karras = new KarrasSchedulerNode();
const { SIGMAS } = await karras.execute({
  steps: 20,
  denoise: 1.0
});

// Use DDIM scheduler (faster)
const ddim = new DDIMSchedulerNode();
const { SIGMAS } = await ddim.execute({
  steps: 15,
  denoise: 1.0
});
```

### Available Schedulers
- **KarrasScheduler** - Best for quality (most popular)
- **DDIMScheduler** - Fast, deterministic
- **DPMScheduler** - Good balance of speed/quality
- **ExponentialScheduler** - Smooth exponential decay
- **AlignYourStepsScheduler** - Optimized per model type (SD1/SDXL/SVD)
- **BasicScheduler** - Simple linear
- **NormalScheduler** - Normal distribution
- **SimpleScheduler** - Uniform spacing
- **SGMUniformScheduler** - SGM uniform

### When to Use
- **Quality priority**: KarrasScheduler
- **Speed priority**: DDIMScheduler, SimpleScheduler
- **SDXL models**: AlignYourStepsScheduler with model_type='SDXL'
- **Video models**: AlignYourStepsScheduler with model_type='SVD'

---

## 2. Text/Prompt Nodes - Encoding Text

### Basic Text Encoding
```javascript
// SDXL dual text encoding
const sdxlEncode = new CLIPTextEncodeSDXLNode();
const { CONDITIONING } = await sdxlEncode.execute({
  clip: clipModel,
  text_g: "a beautiful landscape",  // Global prompt
  text_l: "mountains, lake, sunset", // Local prompt
  width: 1024,
  height: 1024
});
```

### Combining Prompts
```javascript
// Combine multiple conditioning
const combine = new ConditioningCombineNode();
const { CONDITIONING } = await combine.execute({
  conditioning_1: positivePrompt,
  conditioning_2: stylePrompt
});

// Average conditioning with weights
const average = new ConditioningAverageNode();
const { CONDITIONING } = await average.execute({
  conditioning_to: mainPrompt,
  conditioning_from: secondaryPrompt,
  conditioning_to_strength: 0.7  // 70% main, 30% secondary
});
```

### CLIP Layer Control
```javascript
// Use specific CLIP layer
const setLayer = new CLIPSetLastLayerNode();
const { CLIP } = await setLayer.execute({
  clip: clipModel,
  stop_at_clip_layer: -2  // Stop at second-to-last layer
});
```

---

## 3. VAE Nodes - Latent ↔ Pixel Conversion

### Tiled VAE (for large images)
```javascript
// Encode large image with tiling (saves VRAM)
const vaeEncodeTiled = new VAEEncodeTiledNode();
const { LATENT } = await vaeEncodeTiled.execute({
  pixels: largeImage,
  vae: vaeModel,
  tile_size: 512  // Process in 512x512 tiles
});

// Decode large latent with tiling
const vaeDecodeTiled = new VAEDecodeTiledNode();
const { IMAGE } = await vaeDecodeTiled.execute({
  samples: latent,
  vae: vaeModel,
  tile_size: 512
});
```

### Inpainting
```javascript
// Encode for inpainting
const vaeInpaint = new VAEEncodeForInpaintNode();
const { LATENT } = await vaeInpaint.execute({
  pixels: image,
  vae: vaeModel,
  mask: maskImage,
  grow_mask_by: 6  // Expand mask by 6 pixels
});
```

---

## 4. Postprocessing - Polishing Outputs

### Upscaling
```javascript
// AI upscaling with model
const upscale = new ImageUpscaleWithModelNode();
const { IMAGE } = await upscale.execute({
  upscale_model: esrganModel,  // ESRGAN, RealESRGAN, etc.
  image: generatedImage
});
```

### Face Restoration
```javascript
// Load face restore model
const loadModel = new LoadFaceRestoreModelNode();
const { FACE_RESTORE_MODEL } = await loadModel.execute({
  model_name: 'GFPGANv1.4.pth'
});

// Restore faces
const restore = new FaceRestoreWithModelNode();
const { IMAGE } = await restore.execute({
  face_restore_model: model,
  image: imageWithFaces,
  fidelity: 0.8  // Balance between quality and original face
});
```

### Color Correction
```javascript
// Adjust colors
const colorCorrect = new ColorCorrectNode();
const { IMAGE } = await colorCorrect.execute({
  image: generatedImage,
  brightness: 0.1,   // +10% brightness
  contrast: 1.2,     // +20% contrast
  saturation: 1.1,   // +10% saturation
  hue: 0             // No hue shift
});
```

### Sharpening & Denoising
```javascript
// Sharpen image
const sharpen = new ImageSharpenNode();
const { IMAGE } = await sharpen.execute({
  image: generatedImage,
  strength: 0.5
});

// Denoise image
const denoise = new ImageDenoiseNode();
const { IMAGE } = await denoise.execute({
  image: noisyImage,
  strength: 0.5
});
```

---

## 5. Output/Save Nodes - Getting Results

### Save Images
```javascript
// Save animated WEBP
const saveWebp = new SaveAnimatedWEBPNode();
await saveWebp.execute({
  images: imageSequence,
  filename_prefix: 'animation',
  fps: 30,
  lossless: false,
  quality: 80
});

// Save animated PNG
const savePng = new SaveAnimatedPNGNode();
await savePng.execute({
  images: imageSequence,
  filename_prefix: 'animation',
  fps: 24
});
```

### Preview in UI
```javascript
// Show preview
const preview = new PreviewImageNode();
const { ui } = await preview.execute({
  images: generatedImages
});
// ui.images contains preview data
```

### Save Video
```javascript
// Save as video
const saveVideo = new SaveVideoNode();
await saveVideo.execute({
  images: frameSequence,
  filename_prefix: 'video',
  fps: 30,
  format: 'mp4'  // or 'webm', 'gif'
});
```

---

## 6. Batch/Workflow Control - Complex Workflows

### Loops
```javascript
// Loop iteration
const loopStart = new LoopStartNode();
const { iteration } = await loopStart.execute({
  iterations: 10
});

// ... process iteration ...

const loopEnd = new LoopEndNode();
await loopEnd.execute({
  iteration: iteration
});
```

### Conditionals
```javascript
// If/else branching
const ifNode = new IfNode();
const { result } = await ifNode.execute({
  condition: score > 0.5,
  if_true: highQualityPath,
  if_false: lowQualityPath
});

// Switch between multiple options
const switchNode = new SwitchNode();
const { output } = await switchNode.execute({
  select: 2,  // Select input_2
  input_0: option0,
  input_1: option1,
  input_2: option2,
  input_3: option3,
  input_4: option4
});
```

### Batching
```javascript
// Create batch from multiple images
const batch = new BatchNode();
const { IMAGE } = await batch.execute({
  image1: firstImage,
  image2: secondImage
});
```

---

## 7. Math/Logic Nodes - Calculations

### Math Operations
```javascript
// Integer math
const intMath = new IntMathNode();
const { INT } = await intMath.execute({
  a: 10,
  b: 5,
  operation: 'multiply'  // add, subtract, multiply, divide, modulo, power
});

// Float math
const floatMath = new FloatMathNode();
const { FLOAT } = await floatMath.execute({
  a: 3.14,
  b: 2.0,
  operation: 'multiply'
});
```

### Comparisons
```javascript
// Compare values
const compare = new CompareNode();
const { BOOLEAN } = await compare.execute({
  a: 10,
  b: 5,
  comparison: 'greater_than'  // ==, !=, <, >, <=, >=
});
```

### Conversions
```javascript
// Int to Float
const intToFloat = new IntToFloatNode();
const { FLOAT } = await intToFloat.execute({ int: 42 });

// Float to Int
const floatToInt = new FloatToIntNode();
const { INT } = await floatToInt.execute({
  float: 3.7,
  rounding: 'round'  // floor, ceil, round
});
```

### Random Values
```javascript
// Random integer
const randomInt = new RandomIntNode();
const { INT } = await randomInt.execute({
  min: 0,
  max: 100,
  seed: 12345
});

// Random float
const randomFloat = new RandomFloatNode();
const { FLOAT } = await randomFloat.execute({
  min: 0.0,
  max: 1.0,
  seed: 12345
});
```

### Clamping
```javascript
// Clamp value between min/max
const clamp = new ClampNode();
const { FLOAT } = await clamp.execute({
  value: 1.5,
  min: 0.0,
  max: 1.0
});
// Result: 1.0
```

---

## 8. ControlNet Preprocessors - Guided Generation

### Edge Detection
```javascript
// Canny edge detection
const canny = new CannyEdgePreprocessorNode();
const { IMAGE } = await canny.execute({
  image: inputImage,
  low_threshold: 100,
  high_threshold: 200
});

// HED edge detection
const hed = new HEDPreprocessorNode();
const { IMAGE } = await hed.execute({
  image: inputImage,
  safe: 'enable'
});
```

### Depth Maps
```javascript
// Midas depth estimation
const midas = new MidasDepthPreprocessorNode();
const { IMAGE } = await midas.execute({
  image: inputImage,
  a: 6.2,  // Depth parameters
  bg_threshold: 0.1
});
```

### Pose Detection
```javascript
// OpenPose human pose
const openpose = new OpenposePreprocessorNode();
const { IMAGE } = await openpose.execute({
  image: inputImage,
  detect_hand: 'enable',
  detect_body: 'enable',
  detect_face: 'enable'
});
```

### Line Art
```javascript
// Line art extraction
const lineArt = new LineArtPreprocessorNode();
const { IMAGE } = await lineArt.execute({
  image: inputImage,
  coarse: 'disable'
});

// Scribble style
const scribble = new ScribblePreprocessorNode();
const { IMAGE } = await scribble.execute({
  image: inputImage,
  resolution: 512
});
```

### Other Preprocessors
```javascript
// Normal map generation
const normalMap = new NormalMapPreprocessorNode();
const { IMAGE } = await normalMap.execute({
  image: inputImage,
  bg_threshold: 0.4
});

// Semantic segmentation
const segmentation = new SegmentationPreprocessorNode();
const { IMAGE } = await segmentation.execute({
  image: inputImage,
  resolution: 512
});
```

---

## Complete Workflow Example

Here's how these nodes work together in a complete workflow:

```javascript
// 1. Load models
const checkpoint = await checkpointLoader.execute({ ckpt_name: 'sdxl.safetensors' });
const vae = await vaeLoader.execute({ vae_name: 'sdxl_vae.safetensors' });

// 2. Encode text with SDXL
const positive = await clipTextEncodeSDXL.execute({
  clip: checkpoint.CLIP,
  text_g: "masterpiece, best quality, beautiful landscape",
  text_l: "mountains, lake, sunset, dramatic lighting",
  width: 1024,
  height: 1024
});

// 3. Create scheduler
const sigmas = await karrasScheduler.execute({
  steps: 30,
  denoise: 1.0
});

// 4. Sample with scheduler
const latent = await ksampler.execute({
  model: checkpoint.MODEL,
  positive: positive.CONDITIONING,
  negative: negativeConditioning,
  latent_image: emptyLatent,
  sigmas: sigmas.SIGMAS,
  seed: 42
});

// 5. Decode with tiled VAE (for large images)
const image = await vaeDecodeTiled.execute({
  samples: latent.LATENT,
  vae: vae.VAE,
  tile_size: 512
});

// 6. Postprocess
const upscaled = await imageUpscale.execute({
  upscale_model: esrganModel,
  image: image.IMAGE
});

const colorCorrected = await colorCorrect.execute({
  image: upscaled.IMAGE,
  brightness: 0.05,
  contrast: 1.1,
  saturation: 1.05
});

const sharpened = await imageSharpen.execute({
  image: colorCorrected.IMAGE,
  strength: 0.3
});

// 7. Save result
await saveImage.execute({
  images: sharpened.IMAGE,
  filename_prefix: 'final_output'
});

// 8. Preview in UI
await previewImage.execute({
  images: sharpened.IMAGE
});
```

---

## Tips & Best Practices

### Schedulers
- Start with **KarrasScheduler** for best quality
- Use **DDIMScheduler** when speed matters
- For SDXL, try **AlignYourStepsScheduler** with model_type='SDXL'
- More steps = better quality but slower (20-30 is typical)

### Text Encoding
- For SDXL, always use **CLIPTextEncodeSDXLNode** (dual encoders)
- Use **ConditioningAverage** to blend multiple prompts
- Adjust **stop_at_clip_layer** for different styles (-1 to -2 typical)

### VAE
- Use **tiled VAE** for images > 1024x1024 to save VRAM
- Tile size 512 is a good default
- For inpainting, use **VAEEncodeForInpaintNode**

### Postprocessing
- Order matters: Upscale → Face Restore → Color Correct → Sharpen
- Don't over-sharpen (0.3-0.5 strength is typical)
- Face restoration works best with fidelity 0.7-0.9

### Batch Processing
- Use **LoopStart/LoopEnd** for iterations
- Use **IfNode** for conditional logic
- Use **BatchNode** to process multiple images together

### Math/Logic
- Use **RandomInt/RandomFloat** with seeds for reproducibility
- **Clamp** values before passing to nodes with strict ranges
- Use **Compare** nodes for dynamic workflow decisions

### Preprocessors
- Match preprocessor to ControlNet model type
- Lower resolution = faster but less detail
- Canny is fastest, OpenPose is most detailed

---

## Troubleshooting

### Scheduler Issues
- If sampling fails, try **SimpleScheduler** first
- Check that steps > 0 and denoise is 0.0-1.0
- Some samplers work better with specific schedulers

### Text Encoding Issues
- Ensure CLIP model is loaded before encoding
- For SDXL, both text_g and text_l are required
- Check that width/height match your latent size

### VAE Issues
- If out of VRAM, reduce tile_size (try 256 or 384)
- Ensure VAE model matches checkpoint (SDXL VAE for SDXL models)
- Check that latent dimensions match image dimensions

### Postprocessing Issues
- If upscaling fails, check upscale_model is loaded
- Face restoration requires face detection - may fail if no faces
- Color correction values outside ranges will be clamped

---

## Next Steps

1. **Test individual nodes** - Try each node type separately
2. **Build simple workflows** - Combine 3-4 nodes to test integration
3. **Add Python bridge** - Connect nodes that need Python backend
4. **Create presets** - Save common node combinations
5. **Optimize performance** - Profile and optimize slow nodes

See **NEW_NODES_ADDED.md** for complete implementation details.

# Node Categories Quick Reference

Quick lookup for all 200+ nodes organized by category.

---

## 🎯 Essential Categories (Complete End-to-End Pipeline)

### 1. Schedulers (9 nodes) - `sampling/schedulers`
Controls noise schedules for sampling quality/speed.

| Node | Best For | Speed |
|------|----------|-------|
| **KarrasScheduler** | Quality (most popular) | Medium |
| **DDIMScheduler** | Speed, deterministic | Fast |
| **DPMScheduler** | Balance | Medium |
| **AlignYourStepsScheduler** | SDXL/SVD optimized | Medium |
| ExponentialScheduler | Smooth decay | Medium |
| BasicScheduler | Simple linear | Fast |
| NormalScheduler | Normal distribution | Medium |
| SimpleScheduler | Uniform spacing | Fast |
| SGMUniformScheduler | SGM uniform | Medium |

**Quick Pick:** Use **KarrasScheduler** for quality, **DDIMScheduler** for speed.

---

### 2. Text/Prompt (5 nodes) - `conditioning/text`
Text encoding and conditioning manipulation.

| Node | Purpose |
|------|---------|
| **CLIPTextEncodeSDXL** | SDXL dual text encoding (text_g + text_l) |
| CLIPVisionEncode | Image → CLIP embedding |
| CLIPSetLastLayer | Control CLIP layer (-1 to -24) |
| ConditioningCombine | Merge multiple prompts |
| ConditioningAverage | Blend prompts with weights |

**Quick Pick:** Use **CLIPTextEncodeSDXL** for SDXL models.

---

### 3. VAE (6 nodes) - `latent`
Latent ↔ pixel space conversion.

| Node | Purpose | Use When |
|------|---------|----------|
| VAEEncode | Image → latent | Standard encoding |
| VAEDecode | Latent → image | Standard decoding |
| **VAEEncodeTiled** | Image → latent (tiled) | Image > 1024px |
| **VAEDecodeTiled** | Latent → image (tiled) | Image > 1024px |
| VAEEncodeForInpaint | Image + mask → latent | Inpainting |
| VAELoader | Load VAE model | Always needed |

**Quick Pick:** Use **tiled** variants for images > 1024x1024 to save VRAM.

---

### 4. Postprocessing (7 nodes) - `image/postprocessing`
Polish and enhance generated images.

| Node | Purpose | Typical Strength |
|------|---------|------------------|
| **ImageUpscaleWithModel** | AI upscaling (ESRGAN) | N/A |
| **FaceRestoreWithModel** | Fix faces (GFPGAN) | fidelity: 0.7-0.9 |
| ColorCorrect | Adjust colors | brightness: ±0.1 |
| ImageSharpen | Sharpen details | 0.3-0.5 |
| ImageBlur | Blur/soften | 0.3-0.7 |
| ImageDenoise | Remove noise | 0.3-0.6 |
| LoadFaceRestoreModel | Load face model | N/A |

**Quick Pick:** Pipeline: Upscale → Face Restore → Color Correct → Sharpen

---

### 5. Output/Save (4 nodes) - `image/output`, `video/output`
Save and preview results.

| Node | Format | Use For |
|------|--------|---------|
| SaveImage | PNG/JPG | Final images |
| **PreviewImage** | UI preview | Quick preview |
| SaveAnimatedWEBP | WEBP animation | Animated images |
| SaveAnimatedPNG | APNG animation | Animated images |
| SaveVideo | MP4/WEBM/GIF | Video sequences |

**Quick Pick:** Use **PreviewImage** during development, **SaveImage** for finals.

---

### 6. Batch/Workflow Control (5 nodes) - `batch`, `logic`
Loops, conditionals, batching.

| Node | Purpose | Example |
|------|---------|---------|
| **LoopStart** | Start loop | iterations: 10 |
| **LoopEnd** | End loop | N/A |
| **IfNode** | If/else branch | condition ? true : false |
| SwitchNode | Select from options | select: 0-4 |
| BatchNode | Combine images | Batch processing |

**Quick Pick:** Use **LoopStart/End** for iterations, **IfNode** for conditionals.

---

### 7. Math/Logic (8 nodes) - `math/*`
Calculations and conversions.

| Node | Purpose | Operations |
|------|---------|------------|
| **IntMath** | Integer math | +, -, ×, ÷, %, ^ |
| **FloatMath** | Float math | +, -, ×, ÷, %, ^ |
| **Compare** | Comparisons | ==, !=, <, >, <=, >= |
| IntToFloat | Convert int → float | N/A |
| FloatToInt | Convert float → int | floor, ceil, round |
| **RandomInt** | Random integer | min, max, seed |
| **RandomFloat** | Random float | min, max, seed |
| Clamp | Clamp value | min, max |

**Quick Pick:** Use **RandomInt** for seeds, **Compare** for conditionals.

---

### 8. ControlNet Preprocessors (8 nodes) - `controlnet/preprocessors`
Extract structural information for guided generation.

| Node | Extracts | Best For |
|------|----------|----------|
| **CannyEdgePreprocessor** | Sharp edges | Line art, architecture |
| **MidasDepthPreprocessor** | Depth map | 3D structure |
| **OpenposePreprocessor** | Human pose | Character poses |
| LineArtPreprocessor | Line art | Sketches, drawings |
| HEDPreprocessor | Soft edges | Natural edges |
| NormalMapPreprocessor | Normal map | Surface details |
| SegmentationPreprocessor | Semantic segments | Object separation |
| ScribblePreprocessor | Scribble style | Rough sketches |

**Quick Pick:** **Canny** for sharp edges, **Midas** for depth, **Openpose** for people.

---

## 📦 Core Categories (Already Implemented)

### Conditioning (7 nodes)
- CLIPTextEncode
- ConditioningSetArea
- ConditioningSetAreaPercentage
- ConditioningConcat
- CLIPSetLastLayer
- ConditioningCombine
- ConditioningAverage

### Sampling (2 nodes)
- KSampler
- KSamplerAdvanced

### Latent (13 nodes)
- EmptyLatentImage
- LatentUpscale
- LatentUpscaleBy
- LatentComposite
- LatentBlend
- LatentRotate
- LatentFlip
- LatentCrop
- VAEEncode
- VAEDecode
- VAEEncodeTiled
- VAEDecodeTiled
- VAEEncodeForInpaint

### Loaders (11 nodes)
- CheckpointLoaderSimple
- VAELoader
- LoraLoader
- CLIPLoader
- DualCLIPLoader
- UNETLoader
- CLIPVisionLoader
- StyleModelLoader
- LoraLoaderModelOnly
- ControlNetLoader
- UpscaleModelLoader

### Image (20+ nodes)
- LoadImage
- SaveImage
- ImageScale
- ImageCrop
- ImageInvert
- ImagePadForOutpaint
- RepeatImageBatch
- ImageFromBatch
- ImageAddNoise
- ImageStitch
- ResizeAndPadImage
- GetImageSize
- ImageRotate
- ImageFlip
- ImageScaleToMaxDimension
- And more...

### Mask (13 nodes)
- MaskComposite
- InvertMask
- CropMask
- MaskToImage
- ImageToMask
- FeatherMask
- GrowMask
- SolidMask
- And more...

### Morphology (3 nodes)
- ImageMorphology
- ImageRGBToYUV
- ImageYUVToRGB

### Advanced Samplers (1+ nodes)
- SamplerCustom
- (More via Python bridge)

### ControlNet (1+ nodes)
- ControlNetApply
- (More via Python bridge)

### Utility (5 nodes)
- Reroute
- Note
- Primitive
- Switch
- PreviewImage

---

## 🔄 Python Bridge Categories (100+ nodes)

### Image Processing (15+ nodes)
- Advanced filters
- Transformations
- Effects

### Video (10+ nodes)
- Video loading
- Frame extraction
- Video encoding

### Audio (5+ nodes)
- Audio loading
- Audio processing
- Audio generation

### Model Operations (10+ nodes)
- Model merging
- Model patching
- Model analysis

### Specialized (20+ nodes)
- AnimateDiff
- IP-Adapter
- InstantID
- PhotoMaker
- And more...

---

## 🎨 Common Workflow Patterns

### Basic Text-to-Image
```
CheckpointLoader → CLIPTextEncodeSDXL → KarrasScheduler
→ KSampler → VAEDecode → SaveImage
```

### High-Quality Output
```
... → VAEDecodeTiled → ImageUpscaleWithModel
→ ColorCorrect → ImageSharpen → SaveImage
```

### ControlNet Guided
```
LoadImage → CannyEdgePreprocessor → ControlNetApply
→ KSampler → VAEDecode → SaveImage
```

### Batch Processing
```
LoopStart → RandomInt → CLIPTextEncode → KSampler
→ VAEDecode → SaveImage → LoopEnd
```

### Large Image Generation
```
EmptyLatentImage (2048x2048) → KSampler
→ VAEDecodeTiled (tile_size: 512) → SaveImage
```

---

## 📊 Node Count Summary

| Category | Count | Status |
|----------|-------|--------|
| Schedulers | 9 | ✅ Complete |
| Text/Prompt | 5 | ✅ Complete |
| VAE | 6 | ✅ Complete |
| Postprocessing | 7 | ✅ Complete |
| Output/Save | 4 | ✅ Complete |
| Batch/Control | 5 | ✅ Complete |
| Math/Logic | 8 | ✅ Complete |
| Preprocessors | 8 | ✅ Complete |
| Core (existing) | 60+ | ✅ Complete |
| Python Bridge | 100+ | ✅ Available |
| **TOTAL** | **200+** | **✅ Complete** |

---

## 🚀 Quick Start Checklist

### For Basic Generation
- [ ] Load checkpoint (CheckpointLoader)
- [ ] Encode text (CLIPTextEncodeSDXL)
- [ ] Create scheduler (KarrasScheduler)
- [ ] Sample (KSampler)
- [ ] Decode (VAEDecode)
- [ ] Save (SaveImage)

### For High Quality
- [ ] Use tiled VAE for large images
- [ ] Upscale with AI model
- [ ] Restore faces if needed
- [ ] Color correct
- [ ] Sharpen

### For ControlNet
- [ ] Load image
- [ ] Run preprocessor (Canny/Depth/Pose)
- [ ] Apply ControlNet
- [ ] Sample with guidance
- [ ] Decode and save

### For Batch Processing
- [ ] Set up loop (LoopStart/End)
- [ ] Generate random seeds
- [ ] Process each iteration
- [ ] Save results

---

## 💡 Pro Tips

1. **Schedulers**: Start with Karras, switch to DDIM if too slow
2. **Text**: Use SDXL nodes for SDXL models (dual encoders)
3. **VAE**: Always use tiled for images > 1024px
4. **Postprocessing**: Order matters - upscale first, sharpen last
5. **Output**: Preview during dev, save for finals
6. **Batch**: Use random seeds for variety
7. **Math**: Clamp values before passing to strict nodes
8. **Preprocessors**: Match preprocessor to ControlNet type

---

## 📚 Documentation

- **NEW_NODES_ADDED.md** - Complete implementation details
- **NEW_NODES_USAGE_GUIDE.md** - Usage examples and code
- **ALL_NODES_LIST.md** - Master node list
- **NODES_IMPLEMENTATION_COMPLETE.md** - Implementation summary

---

**Total: 200+ nodes | Status: ✅ Complete | Ready for production**

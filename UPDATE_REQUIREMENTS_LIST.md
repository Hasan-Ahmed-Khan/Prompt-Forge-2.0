# API/Component Update Requirements List

## 🤖 AI Text APIs

### 1. OpenAI
- Latest model names (GPT-4o variants, o1 updates)
- Pricing per 1M tokens (input/output)
- Context window sizes
- New features (JSON mode, function calling, etc.)

### 2. Google Gemini
- Latest Gemini 2.5/2.0 model names
- Pricing per 1M tokens
- Context window sizes (up to 2M?)
- New features (thinking mode, grounding, etc.)

### 3. Anthropic Claude
- Latest Claude 3.5/3.7 model names
- Pricing per 1M tokens
- Context window sizes
- New features (computer use, tool use, etc.)

### 4. Cohere
- Latest Command R model names
- Pricing per 1M tokens
- Context window sizes
- New features (RAG, embeddings, etc.)

### 5. Mistral AI (NOT IMPLEMENTED)
- Model names (Large 2, Medium, Small, Codestral)
- Pricing per 1M tokens
- API endpoints
- Features

### 6. Meta Llama (NOT IMPLEMENTED)
- Latest versions (3.3, 3.2, 3.1)
- Provider APIs (Together, Replicate, etc.)
- Pricing
- Features

### 7. xAI Grok (NOT IMPLEMENTED)
- API availability
- Model names
- Pricing
- Features

### 8. Perplexity (NOT IMPLEMENTED)
- API endpoints
- Model options
- Pricing
- Search features

---

## 🎨 Image Generation APIs

### 9. Stability AI
- Latest SD 3.5/4.0 model names
- Pricing per image
- Resolution options
- New features (video, 3D, etc.)

### 10. OpenAI DALL-E
- Latest DALL-E 3 updates
- Pricing per image by size
- New features
- Quality options

### 11. Midjourney (NOT IMPLEMENTED)
- API availability/endpoint
- Model versions (v6, v7?)
- Pricing
- Parameters

### 12. FLUX (Black Forest Labs) (NOT IMPLEMENTED)
- Model names (Pro, Dev, Schnell)
- API endpoints
- Pricing
- Features

### 13. Ideogram (NOT IMPLEMENTED)
- Ideogram 2.0 API
- Pricing
- Text rendering features
- Parameters

### 14. Leonardo.AI (NOT IMPLEMENTED)
- API endpoints
- Model options
- Pricing
- Features

### 15. Recraft (NOT IMPLEMENTED)
- API availability
- Pricing
- Features

---

## 🎬 Video Generation APIs

### 16. Runway (NOT IMPLEMENTED)
- Gen-3 Alpha API
- Pricing per second
- Resolution options
- Features (Motion Brush, etc.)

### 17. Pika Labs (NOT IMPLEMENTED)
- Pika 1.5 API
- Pricing
- Features
- Parameters

### 18. Luma AI Dream Machine (NOT IMPLEMENTED)
- API endpoints
- Pricing
- Text-to-video features
- Image-to-video features

### 19. Kling AI (NOT IMPLEMENTED)
- Kling 1.5 API
- Pricing
- Features
- Parameters

### 20. Veo 2 (Google) (NOT IMPLEMENTED)
- API availability
- Pricing
- Features
- Quality settings

### 21. Sora (OpenAI) (NOT IMPLEMENTED - Not public yet)
- API release date
- Pricing (when available)
- Features
- Parameters

### 22. Minimax (NOT IMPLEMENTED)
- API endpoints
- Pricing
- Features

### 23. Pixverse (NOT IMPLEMENTED)
- API availability
- Pricing
- Features

### 24. Vidu (NOT IMPLEMENTED)
- API endpoints
- Pricing
- Features

### 25. Moonvalley (NOT IMPLEMENTED)
- API availability
- Pricing
- Features

---

## 🎵 Audio Generation APIs

### 26. OpenAI Audio
- Whisper-1 updates
- TTS-1, TTS-1-HD updates
- Pricing per minute/character
- New voices
- New features

### 27. ElevenLabs (NOT IMPLEMENTED)
- API endpoints
- Voice models
- Pricing per character
- Voice cloning features
- Multilingual support

### 28. Suno (NOT IMPLEMENTED)
- API availability
- Music generation features
- Pricing
- Parameters

### 29. Udio (NOT IMPLEMENTED)
- API availability
- Music generation features
- Pricing
- Style controls

---

## 🏢 Enterprise/Specialized APIs

### 30. ByteDance (NOT IMPLEMENTED)
- API endpoints
- Available models
- Pricing
- Features

### 31. WAN (NOT IMPLEMENTED)
- API availability
- Features
- Pricing

### 32. BFL (Black Forest Labs) (NOT IMPLEMENTED)
- FLUX API details
- Pricing
- Features

### 33. Rodin (3D) (NOT IMPLEMENTED)
- 3D generation API
- Pricing
- Features

### 34. Tripo (3D) (NOT IMPLEMENTED)
- 3D generation API
- Pricing
- Features

### 35. Hunyuan (Tencent) (NOT IMPLEMENTED)
- API endpoints
- Model versions
- Pricing
- Features

---

## 🎯 ComfyUI Models & Nodes

### 36. Stable Diffusion Models
- Latest SDXL models
- SD 3.5 models
- SD 4.0 models (if released)
- ControlNet models
- LoRA models
- VAE models
- Download URLs

### 37. FLUX Models (NOT IMPLEMENTED)
- FLUX.1 Pro, Dev, Schnell
- Model files
- Node implementations
- Parameters

### 38. Specialized Model Nodes (Task 7.13 - NOT IMPLEMENTED)
- FLUX nodes (nodes_flux.py)
- SD3 nodes (nodes_sd3.py)
- Stable Cascade nodes
- Hunyuan nodes
- Mochi nodes
- Lotus nodes

---

## 📦 Dependencies

### 39. Python Dependencies
- PyTorch version
- Transformers version
- Diffusers version
- CUDA toolkit version
- ROCm version (AMD)
- ComfyUI dependencies

### 40. Node.js Dependencies
- Electron version
- React version
- Axios version
- Sharp version
- Other npm packages

---

## 🔧 System Components

### 41. Model Manager
- New model format support (GGUF, ONNX)
- SafeTensors updates
- Metadata standards
- Preview extraction methods

### 42. Python Bridge
- Latest ComfyUI API changes
- New node types
- Execution optimizations
- Error handling improvements

### 43. Workflow System
- New node types
- Workflow format updates
- Execution engine improvements
- Queue management updates

---

## 📋 QUICK REFERENCE - What I Need From You

For **EACH** API/component above, please provide:

### Text/Chat APIs
```
Model Name: [e.g., gpt-4o-2024-11-20]
Input Price: [per 1M tokens]
Output Price: [per 1M tokens]
Context Window: [tokens]
New Features: [list]
Deprecated: [list]
```

### Image APIs
```
Model Name: [e.g., dall-e-3]
Price: [per image or by size]
Resolutions: [available sizes]
New Features: [list]
```

### Video APIs
```
Model Name: [e.g., gen-3-alpha]
Price: [per second]
Max Duration: [seconds]
Resolutions: [available]
Features: [list]
```

### Audio APIs
```
Model Name: [e.g., tts-1-hd]
Price: [per minute/character]
Voices: [available]
Features: [list]
```

### Models
```
Model Name: [e.g., sd_xl_base_1.0]
Download URL: [link]
File Size: [GB]
Requirements: [VRAM, etc.]
```

### Dependencies
```
Package Name: [e.g., pytorch]
Version: [e.g., 2.1.0]
Breaking Changes: [list]
```

---

## 🎯 Priority Order

### Phase 1 (CRITICAL - Do First)
1. OpenAI API
2. Gemini API
3. Claude API
4. Stability AI API
5. Cohere API

### Phase 2 (HIGH - Do Next)
6. FLUX Models & API
7. Specialized Model Nodes (Task 7.13)
8. Python Dependencies
9. Model Manager Updates

### Phase 3 (MEDIUM - Do Soon)
10. Video APIs (Runway, Pika, Luma)
11. Audio APIs (ElevenLabs, Suno)
12. Image APIs (Midjourney, Ideogram)
13. Other Text APIs (Mistral, Llama, Grok)

### Phase 4 (LOW - Do Eventually)
14. Enterprise APIs
15. 3D APIs
16. Node.js Dependencies
17. System Components

---

## ✅ How to Provide Updates

**Option 1: All at once**
Provide a document with all the information above

**Option 2: By category**
Start with Phase 1 APIs, then Phase 2, etc.

**Option 3: One at a time**
Provide updates for each API individually

**I'm ready to receive the information in any format you prefer!** 🚀

---

**Total Components: 43**
- Implemented & Need Update: 10
- Not Implemented: 33

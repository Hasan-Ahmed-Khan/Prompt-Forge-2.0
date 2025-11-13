# PromptForge Features Quick Reference

## Multi-Modal Content Generation

### 🔤 Text Generation
**Location**: Text Section in main navigation

**Capabilities**:
- Chat-style conversational interface
- Streaming responses with real-time token generation
- Conversation history and context management
- Export conversations (markdown, plain text, JSON)

**Supported Models**:
- **Local**: Ollama models (Llama 3, Mistral, etc.), HuggingFace models
- **API**: Gemini Pro, GPT-4, Claude 3, Cohere

**Parameters**:
- Temperature (0.0 - 2.0)
- Max Tokens (1 - 100,000+)
- Top-P (0.0 - 1.0)
- Top-K (1 - 100)
- Stop Sequences
- System Prompt

**Use Cases**:
- Content writing and editing
- Code generation and debugging
- Question answering and research
- Creative writing and brainstorming
- Translation and summarization

---

### 🎨 Image Generation
**Location**: Image Section in main navigation

**Capabilities**:
- Simple Mode: One-prompt generation
- Advanced Mode: ComfyUI-compatible workflow editor
- Batch generation with variations
- Upscaling and enhancement
- Style presets and templates

**Supported Models**:
- **Local**: Stable Diffusion 1.5, SDXL, Flux, custom checkpoints
- **Local Enhancements**: LoRA, ControlNet, VAE, Upscalers
- **API**: DALL-E 3, Midjourney, Stable Diffusion API

**Parameters**:
- Prompt and Negative Prompt
- CFG Scale (1 - 30)
- Sampling Steps (1 - 150)
- Sampler (Euler, DPM++, DDIM, etc.)
- Resolution (512x512 to 2048x2048+)
- Seed (for reproducibility)
- Batch Size (1 - 10+)

**Use Cases**:
- Concept art and illustrations
- Product mockups and designs
- Character design and portraits
- Landscape and environment art
- Style transfer and variations

---

### 🎬 Video Generation
**Location**: Video Section in main navigation

**Capabilities**:
- Text-to-video generation
- Image-to-video animation
- Frame-by-frame control
- Built-in video player
- Export in multiple formats

**Supported Models**:
- **Local**: AnimateDiff, Stable Video Diffusion
- **API**: Runway Gen-2, Pika, Stability AI Video

**Parameters**:
- Prompt and Negative Prompt
- Frame Rate (12 - 60 fps)
- Duration (1 - 30+ seconds)
- Aspect Ratio (16:9, 9:16, 1:1, etc.)
- Motion Strength (0.0 - 1.0)
- Seed (for reproducibility)

**Use Cases**:
- Animation and motion graphics
- Product demonstrations
- Social media content
- Concept visualization
- Storyboarding

---

### 🎵 Audio Generation
**Location**: Audio Section in main navigation

**Capabilities**:
- Text-to-speech synthesis
- Music generation
- Sound effects creation
- Built-in audio player with waveform
- Export in multiple formats (MP3, WAV, FLAC)

**Supported Models**:
- **Local**: Bark (TTS), MusicGen, AudioLDM
- **API**: ElevenLabs, Google TTS, OpenAI TTS

**Parameters**:
- **TTS**: Voice selection, emotion, language, speed
- **Music**: Genre, mood, duration, instruments, tempo
- **Effects**: Type, intensity, duration

**Use Cases**:
- Voiceovers and narration
- Podcast and video audio
- Background music
- Sound effects for games/videos
- Audiobook creation

---

## 🤖 Intelligent Help Chatbot

**Access**: Help button in all sections, keyboard shortcut (Ctrl/Cmd + ?)

**Capabilities**:
- Comprehensive knowledge of all app features
- Context-aware assistance based on current section
- Proactive help based on user behavior
- Direct action links to relevant features
- Step-by-step guidance and tutorials

**Supported Models**:
- **Local**: Ollama models, HuggingFace models
- **API**: Gemini Pro, GPT-4, Claude 3

**Features**:
- Natural language queries
- Feature discovery and recommendations
- Troubleshooting and error resolution
- Workflow suggestions
- Best practices and tips

**Example Queries**:
- "How do I use LoRA with Stable Diffusion?"
- "What's the best model for anime-style images?"
- "How can I reduce VRAM usage?"
- "Show me how to create a text-to-video workflow"
- "What are the differences between Gemini and GPT-4?"

---

## 📊 Model Management Dashboard

**Access**: Models section in main navigation

**Features**:

### Installed Models View
- All locally installed models with metadata
- Model type categorization (text, image, video, audio)
- Size, format, and performance information
- Quick actions (load, unload, delete, benchmark)
- Search and filtering

### Hardware Specifications
- **GPU**: Name, VRAM (total/used), utilization, temperature
- **CPU**: Name, cores, threads, utilization
- **RAM**: Total, used, available
- **Disk**: Total, used, available
- Real-time monitoring graphs

### Model Browser
- **Ollama Repository**: Browse and download Ollama models
- **HuggingFace Hub**: Search and download HF models
- Model preview with description and requirements
- Download progress tracking
- Queue management

### Model Actions
- Download from Ollama or HuggingFace
- Delete with confirmation
- Update to latest version
- Benchmark performance
- Export and share
- Edit metadata (tags, description, notes)

---

## 🔗 Cross-Modal Workflows

**Access**: Workflow Editor in any section

**Capabilities**:
- Connect nodes from different content types
- Automatic format conversions
- Multi-stage generation pipelines
- Resource optimization across model types

**Available Cross-Modal Nodes**:
- **Text → Image**: Generate images from text prompts
- **Image → Video**: Animate static images
- **Text → Speech**: Convert text to audio
- **Image → Text**: Generate captions and descriptions
- **Video → Frames**: Extract frames from videos
- **Audio → Text**: Transcribe audio to text

**Example Workflows**:
1. **Story to Video**: Text → Image → Video → Audio (narration)
2. **Image Description**: Image → Text (caption) → Speech
3. **Music Video**: Text → Music + Text → Image → Video
4. **Podcast Creation**: Text → Speech → Audio Effects

---

## 🔐 API Integration

**Supported Providers**:

### Text Generation
- Google Gemini (Gemini Pro, Gemini Ultra)
- OpenAI (GPT-4, GPT-3.5)
- Anthropic (Claude 3 Opus, Sonnet, Haiku)
- Cohere (Command, Command Light)

### Image Generation
- OpenAI (DALL-E 3)
- Stability AI (Stable Diffusion API)
- Midjourney (via API)

### Video Generation
- Runway (Gen-2)
- Pika Labs
- Stability AI (Stable Video)

### Audio Generation
- ElevenLabs (TTS)
- Google Cloud (TTS)
- OpenAI (TTS, Whisper)

**Features**:
- Secure API key storage in OS keychain
- Real-time cost estimation
- Usage tracking and analytics
- Spending limits and alerts
- Automatic fallback to local models

---

## 💻 Local Model Support

### Ollama Integration
- Automatic detection of installed models
- Direct download via Ollama CLI/API
- Streaming responses
- Model management (pull, delete, update)
- Support for all Ollama model formats

**Popular Ollama Models**:
- Llama 3 (8B, 70B)
- Mistral (7B)
- Mixtral (8x7B)
- CodeLlama
- Vicuna
- Orca

### HuggingFace Integration
- Browse HuggingFace Hub
- Download models with progress tracking
- Automatic format detection (.safetensors, .bin, .gguf)
- Model card parsing for metadata
- Cache management

**Popular HuggingFace Models**:
- Stable Diffusion variants
- SDXL models
- Flux models
- LLaVA (vision)
- Whisper (audio)

---

## ⚙️ Resource Management

### Automatic Management
- VRAM monitoring and optimization
- Automatic model loading/unloading
- Memory leak detection and cleanup
- CPU fallback for insufficient GPU memory

### User Controls
- Manual model loading/unloading
- Resource allocation limits
- Priority settings for tasks
- Performance vs. quality trade-offs

### Cloud GPU Integration
- RunPod integration
- Vast.ai integration
- Cost estimation before execution
- Automatic fallback to cloud when local resources insufficient

---

## 🎯 Quick Start Guide

### For Text Generation
1. Navigate to Text section
2. Select a model (local or API)
3. Type your prompt
4. Adjust parameters if needed
5. Press Enter or click Generate

### For Image Generation
1. Navigate to Image section
2. Choose Simple or Advanced mode
3. Select a model
4. Enter your prompt
5. Adjust parameters (optional)
6. Click Generate

### For Video Generation
1. Navigate to Video section
2. Choose Text-to-Video or Image-to-Video
3. Select a model
4. Provide input (text or image)
5. Set video parameters
6. Click Generate

### For Audio Generation
1. Navigate to Audio section
2. Choose TTS, Music, or Effects
3. Select a model
4. Provide input
5. Adjust audio parameters
6. Click Generate

### For Help
1. Click Help button or press Ctrl/Cmd + ?
2. Ask your question in natural language
3. Follow the suggestions and links provided

---

## 📝 Tips and Best Practices

### Model Selection
- **Local models**: Best for privacy, offline use, and unlimited generation
- **API models**: Best for latest features, no hardware requirements, and convenience
- **Hybrid approach**: Use local for experimentation, API for final production

### Performance Optimization
- Close unused models to free VRAM
- Use lower resolution for faster generation
- Enable CPU fallback for large models
- Use cloud GPU for heavy workloads

### Cost Management
- Set spending limits for API usage
- Monitor usage in real-time
- Use local models when possible
- Compare costs between providers

### Workflow Efficiency
- Save frequently used workflows as templates
- Use presets for common styles
- Batch generate variations
- Organize outputs with tags and folders

---

## 🆘 Troubleshooting

### Common Issues

**"Out of VRAM" Error**
- Solution: Close unused models, reduce batch size, or use CPU fallback

**"Model not found" Error**
- Solution: Download the model from Model Dashboard

**"API key invalid" Error**
- Solution: Check API key in Settings, ensure it's correctly entered

**Slow generation**
- Solution: Check hardware utilization, close background apps, or use cloud GPU

**Poor quality results**
- Solution: Adjust parameters (CFG scale, steps), try different models, or refine prompt

### Getting Help
1. Use the Help Chatbot for instant assistance
2. Check the documentation in Help section
3. Review example workflows and tutorials
4. Join the community Discord/forums

---

**Last Updated**: 2025-10-03

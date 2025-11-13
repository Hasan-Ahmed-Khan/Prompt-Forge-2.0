# ComfyUI Integration Plan

## Overview
This document outlines the integration of ComfyUI nodes and features into the PromptForge workflow editor.

## Current Status

### ✅ Completed
1. **Removed Advanced Mode from Image Generation Tab**
   - Image generation now uses unified Simple interface
   - All generation features accessible through enhanced UI
   - Advanced workflow editing moved to dedicated Workflow section

2. **Enhanced Simple Interface**
   - Model selection with API and local models
   - Advanced options in modal dialog
   - Image preview pane
   - Comprehensive error handling
   - Batch generation support
   - Real-time progress tracking

3. **API Integration**
   - Image generation endpoint (`/api/generate/image`)
   - Video generation endpoint (`/api/generate/video`)
   - Text generation with streaming support
   - Multiple provider support (OpenAI, Gemini, Claude, Cohere, Ollama)

## ComfyUI Node Categories Discovered

### Core Nodes (from nodes.py)
- **Conditioning**: CLIPTextEncode, ConditioningCombine, ConditioningAverage
- **Sampling**: KSampler, KSamplerAdvanced
- **Latent**: LatentUpscale, LatentComposite
- **Image**: ImageScale, ImageInvert, ImageBatch
- **Model Loading**: CheckpointLoader, LoraLoader, VAELoader
- **CLIP**: CLIPTextEncode, CLIPVisionEncode

### Extra Nodes (from comfy_extras/)
1. **Advanced Samplers** (nodes_advanced_samplers.py)
2. **Audio** (nodes_audio.py, nodes_audio_encoder.py)
3. **Camera Trajectory** (nodes_camera_trajectory.py)
4. **Compositing** (nodes_compositing.py)
5. **ControlNet** (nodes_controlnet.py)
6. **Custom Samplers** (nodes_custom_sampler.py)
7. **FLUX** (nodes_flux.py)
8. **Hunyuan** (nodes_hunyuan.py, nodes_hunyuan3d.py)
9. **Image Processing** (nodes_images.py, nodes_post_processing.py)
10. **Latent Operations** (nodes_latent.py)
11. **Mask Operations** (nodes_mask.py, nodes_morphology.py)
12. **Model Operations** (nodes_model_advanced.py, nodes_model_merging.py)
13. **SD3** (nodes_sd3.py)
14. **Stable Cascade** (nodes_stable_cascade.py)
15. **Upscaling** (nodes_upscale_model.py, nodes_sdupscale.py)
16. **Video** (nodes_video.py, nodes_video_model.py)
17. **Mochi** (nodes_mochi.py)
18. **Lotus** (nodes_lotus.py)

### API Nodes (from comfy_api_nodes/)
- **BFL** (Black Forest Labs - FLUX)
- **ByteDance**
- **Gemini**
- **Ideogram**
- **Kling**
- **Luma**
- **Minimax**
- **Moonvalley**
- **OpenAI**
- **Pika**
- **Pixverse**
- **Recraft**
- **Rodin**
- **Runway**
- **Stability AI**
- **Tripo**
- **Veo2**
- **Vidu**
- **WAN**

## Integration Approach

### Phase 1: Core Node System ✅ (COMPLETE)
- [x] Basic node registry structure
- [x] Node metadata system
- [x] Category organization
- [x] ComfyUI core nodes imported (25+ nodes)
- [x] Auto-registration system
- [x] Node validation system

### Phase 2: Workflow Editor Enhancement (In Progress)
Current workflow editor location: `src/renderer/components/WorkflowEditor.jsx`

**Required Enhancements:**
1. **Node Library Panel**
   - Searchable node list
   - Category filtering
   - Drag-and-drop support
   - Node documentation tooltips

2. **Canvas Improvements**
   - Better node rendering
   - Connection validation
   - Auto-layout features
   - Zoom and pan controls

3. **Node Implementation**
   - Input/output type validation
   - Dynamic input generation
   - Widget support (sliders, dropdowns, etc.)
   - Preview support

### Phase 3: Backend Integration (Planned)
1. **Python Bridge**
   - ComfyUI execution engine integration
   - Model loading and management
   - Workflow execution
   - Progress reporting

2. **API Endpoints**
   - Workflow execution
   - Node validation
   - Model compatibility checking
   - Resource management

## Technical Considerations

### Node Structure
ComfyUI nodes follow this pattern:
```python
class NodeName(ComfyNodeABC):
    @classmethod
    def INPUT_TYPES(s) -> InputTypeDict:
        return {
            "required": {
                "param_name": (TYPE, {"options": "here"})
            },
            "optional": {
                "optional_param": (TYPE, {})
            }
        }
    
    RETURN_TYPES = (TYPE1, TYPE2)
    FUNCTION = "method_name"
    CATEGORY = "category/subcategory"
    
    def method_name(self, param_name, optional_param=None):
        # Implementation
        return (result1, result2)
```

### Data Types
- IMAGE
- LATENT
- CONDITIONING
- MODEL
- CLIP
- VAE
- CONTROL_NET
- MASK
- STRING
- INT
- FLOAT
- BOOLEAN

## Recommended Next Steps

### Immediate (High Priority)
1. ✅ Remove advanced mode from image generation
2. ✅ Consolidate all features in simple interface
3. ✅ Import ComfyUI core nodes (25+ nodes)
4. ✅ Auto-registration system
5. [ ] Enhance WorkflowEditor with node library UI
6. [ ] Implement basic node execution

### Short Term (Medium Priority)
1. [ ] Import core ComfyUI nodes
2. [ ] Add node search and filtering
3. [ ] Implement connection validation
4. [ ] Add workflow save/load

### Long Term (Low Priority)
1. [ ] Full ComfyUI compatibility
2. [ ] Custom node support
3. [ ] Workflow templates
4. [ ] Community node marketplace

## Current Workflow Editor Status

The existing workflow editor (`src/renderer/components/WorkflowEditor.jsx`) provides:
- Basic node canvas
- Node connections
- Workflow execution
- Queue management

**Missing Features:**
- ComfyUI node library
- Advanced node types
- Widget support
- Preview system
- Model-specific nodes

## Conclusion

Full ComfyUI integration is a substantial undertaking requiring:
- Python backend integration
- Extensive node library implementation
- UI/UX redesign for node editor
- Testing and validation system

**Current Recommendation:**
- Use enhanced Simple interface for most image generation tasks
- Use Workflow section for custom workflows
- Gradually add ComfyUI nodes as needed
- Focus on most-used nodes first (sampling, conditioning, model loading)

## Files Modified/Created

### Modified
1. `src/renderer/components/sections/ImageGenerationSection.jsx` - Removed mode switching
2. `src/renderer/components/NavigationBar.jsx` - Removed mode switcher UI
3. `src/renderer/components/SimpleInterface.jsx` - Enhanced with all features
4. `src/main/main.js` - Added image/video generation endpoints + ComfyUI node registration
5. `src/main/workflow/NodeRegistry.js` - Added ComfyUI node auto-registration

### Created
6. `src/main/workflow/ComfyUINodes.js` - **NEW** - 25+ ComfyUI core nodes
7. `COMFYUI_INTEGRATION_PLAN.md` - Integration documentation

## Resources

- ComfyUI Repository: `ComfyUI-master/`
- Node Definitions: `ComfyUI-master/nodes.py`
- Extra Nodes: `ComfyUI-master/comfy_extras/`
- API Nodes: `ComfyUI-master/comfy_api_nodes/`
- Execution: `ComfyUI-master/comfy_execution/`

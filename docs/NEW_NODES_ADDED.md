# New Nodes Added

## Summary
Added support for 6 missing node types that were causing "Unknown node type" errors when importing ComfyUI workflows.

## Nodes Added

### 1. ControlNet Nodes (3 nodes)

#### ControlNetApply
- **Category:** conditioning/controlnet
- **Purpose:** Applies ControlNet to conditioning
- **Inputs:** conditioning, control_net, image
- **Outputs:** conditioning
- **Properties:** strength (0.0-10.0)

#### DiffControlNetLoader
- **Category:** loaders
- **Purpose:** Loads differential ControlNet models
- **Inputs:** model
- **Outputs:** control_net
- **Properties:** control_net_name (select)

### 2. Preprocessor Nodes (2 nodes)

#### LeReS-DepthMapPreprocessor
- **Category:** image/preprocessors
- **Purpose:** Generates high-quality depth maps using LeReS algorithm
- **Inputs:** image
- **Outputs:** image
- **Properties:** 
  - rm_nearest (0.0-100.0)
  - rm_background (0.0-100.0)
  - boost (boolean)
  - resolution (64-2048)

#### CannyEdgePreprocessor
- **Category:** image/preprocessors
- **Purpose:** Detects edges using Canny algorithm
- **Inputs:** image
- **Outputs:** image
- **Properties:**
  - low_threshold (0.0-1.0)
  - high_threshold (0.0-1.0)
  - resolution (64-2048)

### 3. Image Editing Nodes (1 node)

#### PainterNode
- **Category:** image/editing
- **Purpose:** Interactive painting and masking tool
- **Inputs:** image, mask (optional)
- **Outputs:** image, mask
- **Properties:** None (interactive)

## Files Created

### Backend (Node Implementations)
1. `src/main/nodes/loaders/DiffControlNetLoaderNode.js`
2. `src/main/nodes/preprocessors/LeReSDepthMapPreprocessorNode.js`
3. `src/main/nodes/image/PainterNode.js`

### Frontend (Node Definitions)
1. `src/renderer/utils/nodes/controlnetNodes.js` - ControlNet node definitions
2. `src/renderer/utils/nodes/preprocessorNodes.js` - Preprocessor node definitions

## Files Modified

### Backend Exports
1. `src/main/nodes/loaders/index.js` - Added DiffControlNetLoaderNode export
2. `src/main/nodes/preprocessors/index.js` - Added LeReSDepthMapPreprocessorNode export
3. `src/main/nodes/image/index.js` - Added PainterNode export

### Frontend Registry
1. `src/renderer/utils/nodeDefinitions.js` - Added controlnet and preprocessor imports
2. `src/renderer/utils/nodes/imageNodes.js` - Added PainterNode definition

## Node Categories Added
- **controlnet:** ControlNet loading and application
- **preprocessors:** Image analysis and preprocessing

## Testing
All nodes are now registered and should be recognized when importing ComfyUI workflows. The "Unknown node type" errors for these 6 node types should be resolved.

## Integration
- Backend nodes use the Python bridge architecture for execution
- Frontend definitions provide UI metadata and property configurations
- All nodes follow the ComfyUI node API specification

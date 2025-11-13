# Requirements Document

## Introduction

This specification covers the complete implementation of ComfyUI workflow execution engine and all ComfyUI features for PromptForge. Phase 1 of the ComfyUI integration has been completed, which includes the node registry system, basic UI components, and 25+ core nodes. This spec focuses on achieving full ComfyUI compatibility by implementing:

1. **Complete Execution Engine** - DAG-based workflow execution with caching, progress tracking, and Python bridge integration
2. **Full Node Library** - All 80+ ComfyUI core nodes and 60+ extra nodes from comfy_extras
3. **API Nodes Integration** - 20+ API service nodes (OpenAI, Runway, Pika, Luma, etc.)
4. **Advanced Editor Features** - Complete visual workflow editor with all ComfyUI UI features
5. **Model Management** - Comprehensive model discovery, loading, and management system
6. **Custom Node Support** - Plugin system for community-created nodes
7. **Workflow Templates** - Pre-built workflows and template management
8. **Frontend Features** - All ComfyUI web UI capabilities including queue management, history, and settings

The goal is to provide users with a fully ComfyUI-compatible workflow system that can execute any ComfyUI workflow, while maintaining seamless integration with the existing PromptForge architecture.

## Requirements

### Requirement 1: Node Execution Engine

**User Story:** As a user, I want to execute visual workflows so that I can generate images using complex node-based pipelines.

#### Acceptance Criteria

1. WHEN a user clicks "Execute" on a workflow THEN the system SHALL validate all node connections and required inputs
2. WHEN a workflow is validated THEN the system SHALL build a directed acyclic graph (DAG) from the node connections
3. WHEN the DAG is built THEN the system SHALL perform topological sorting to determine execution order
4. WHEN nodes are executed THEN the system SHALL pass output data from completed nodes to connected input nodes
5. WHEN a node completes execution THEN the system SHALL cache the result for potential re-use
6. WHEN a node fails during execution THEN the system SHALL halt the workflow and display a detailed error message with the failing node highlighted
7. WHEN only part of a workflow changes THEN the system SHALL re-execute only the affected subgraph using cached results for unchanged nodes

### Requirement 2: Python Bridge Integration

**User Story:** As a user, I want the workflow system to use actual AI models so that I can generate real images through the visual editor.

#### Acceptance Criteria

1. WHEN a workflow contains model loading nodes THEN the system SHALL communicate with the Python backend to load the specified models
2. WHEN a sampling node executes THEN the system SHALL invoke the Python diffusion pipeline with the correct parameters
3. WHEN the Python backend processes a node THEN the system SHALL receive real-time progress updates via IPC
4. WHEN large data (images, latents) needs to transfer THEN the system SHALL use efficient serialization methods to minimize overhead
5. WHEN a Python process fails THEN the system SHALL provide fallback mechanisms and clear error reporting
6. WHEN multiple workflows execute concurrently THEN the system SHALL manage Python worker processes efficiently

### Requirement 3: Real-Time Progress Tracking

**User Story:** As a user, I want to see real-time progress of workflow execution so that I know which nodes are running and how long generation will take.

#### Acceptance Criteria

1. WHEN a workflow starts executing THEN the system SHALL display a progress indicator showing overall completion percentage
2. WHEN a node begins execution THEN the system SHALL highlight that node in the visual editor
3. WHEN a node completes THEN the system SHALL update the node's visual state to show completion
4. WHEN a sampling node runs THEN the system SHALL display step-by-step progress (e.g., "Step 15/30")
5. WHEN intermediate results are available THEN the system SHALL display preview images in real-time
6. WHEN execution completes THEN the system SHALL display the final results and execution time statistics

### Requirement 4: Enhanced Visual Editor

**User Story:** As a user, I want an intuitive visual editor with advanced features so that I can build complex workflows efficiently.

#### Acceptance Criteria

1. WHEN a user opens the node palette THEN the system SHALL display all available nodes organized by category with search functionality
2. WHEN a user searches for a node THEN the system SHALL filter nodes by name, category, and description in real-time
3. WHEN a user drags a node from the palette THEN the system SHALL allow placement anywhere on the canvas
4. WHEN a user connects two nodes THEN the system SHALL validate type compatibility and show visual feedback (green for valid, red for invalid)
5. WHEN a user selects a node THEN the system SHALL display a properties panel with all configurable parameters
6. WHEN a user modifies node properties THEN the system SHALL update the node configuration immediately
7. WHEN a user uses zoom controls THEN the system SHALL smoothly zoom in/out while maintaining canvas center
8. WHEN a user pans the canvas THEN the system SHALL allow smooth dragging to navigate large workflows

### Requirement 5: Node Library Expansion

**User Story:** As a user, I want access to a comprehensive library of nodes so that I can create advanced workflows for various use cases.

#### Acceptance Criteria

1. WHEN the application loads THEN the system SHALL register all core ComfyUI nodes (conditioning, sampling, latent, image, loaders)
2. WHEN the application loads THEN the system SHALL register advanced nodes (ControlNet, LoRA, upscaling, image processing)
3. WHEN the application loads THEN the system SHALL register utility nodes (Reroute, Note, PrimitiveNode, Switch)
4. WHEN a user creates a workflow THEN the system SHALL provide nodes for all common image generation tasks
5. WHEN new nodes are added THEN the system SHALL automatically register them without requiring code changes in multiple places

### Requirement 6: Workflow Management

**User Story:** As a user, I want to save, load, and share workflows so that I can reuse successful configurations and collaborate with others.

#### Acceptance Criteria

1. WHEN a user clicks "Save" THEN the system SHALL serialize the workflow to ComfyUI-compatible JSON format
2. WHEN a user provides a workflow name THEN the system SHALL save the workflow to the user's workflow directory
3. WHEN a user clicks "Load" THEN the system SHALL display a list of saved workflows with thumbnails and metadata
4. WHEN a user selects a saved workflow THEN the system SHALL load and display it in the editor
5. WHEN a user clicks "Export" THEN the system SHALL save the workflow as a JSON file to a user-specified location
6. WHEN a user clicks "Import" THEN the system SHALL load a ComfyUI-compatible JSON workflow from a file
7. WHEN a workflow is saved THEN the system SHALL include metadata (name, description, author, creation date, model requirements)

### Requirement 7: Workflow Templates

**User Story:** As a user, I want pre-built workflow templates so that I can quickly start with common use cases without building from scratch.

#### Acceptance Criteria

1. WHEN a user opens the workflow section THEN the system SHALL display a template gallery with common workflows
2. WHEN templates are displayed THEN the system SHALL show thumbnails, descriptions, and required models for each template
3. WHEN a user selects a template THEN the system SHALL load it into the editor as a starting point
4. WHEN the application includes templates THEN the system SHALL provide templates for: basic txt2img, img2img, inpainting, ControlNet, LoRA, high-resolution generation, and upscaling
5. WHEN a user saves a workflow THEN the system SHALL offer an option to save it as a template for future use

### Requirement 8: Advanced Editor Features

**User Story:** As a user, I want advanced editing capabilities so that I can work efficiently with complex workflows.

#### Acceptance Criteria

1. WHEN a user presses Ctrl+Z THEN the system SHALL undo the last action
2. WHEN a user presses Ctrl+Y THEN the system SHALL redo the previously undone action
3. WHEN a user selects multiple nodes THEN the system SHALL allow group operations (move, delete, copy)
4. WHEN a user copies nodes THEN the system SHALL preserve connections between copied nodes
5. WHEN a user right-clicks a node THEN the system SHALL display a context menu with options (duplicate, delete, bypass, mute)
6. WHEN a user bypasses a node THEN the system SHALL pass inputs directly to outputs without executing the node
7. WHEN a user mutes a node THEN the system SHALL skip the node during execution
8. WHEN a user creates a large workflow THEN the system SHALL provide a minimap for navigation

### Requirement 9: Error Handling and Debugging

**User Story:** As a user, I want comprehensive error handling and debugging tools so that I can identify and fix issues in my workflows.

#### Acceptance Criteria

1. WHEN a workflow validation fails THEN the system SHALL highlight problematic nodes and display specific error messages
2. WHEN a node execution fails THEN the system SHALL display the error message, stack trace, and node context
3. WHEN a connection is invalid THEN the system SHALL prevent the connection and explain why it's incompatible
4. WHEN required inputs are missing THEN the system SHALL prevent execution and highlight missing connections
5. WHEN a user enables debug mode THEN the system SHALL log detailed execution information for each node
6. WHEN execution completes THEN the system SHALL provide performance metrics (execution time per node, total time, memory usage)

### Requirement 10: Result Management

**User Story:** As a user, I want to view and manage generated results so that I can access my creations and iterate on successful generations.

#### Acceptance Criteria

1. WHEN a workflow completes THEN the system SHALL display all output images in a results panel
2. WHEN results are displayed THEN the system SHALL show thumbnails with options to view full-size, save, or delete
3. WHEN a user clicks on a result THEN the system SHALL open a full-screen preview with zoom capabilities
4. WHEN a user saves a result THEN the system SHALL save the image with associated metadata (workflow, parameters, timestamp)
5. WHEN a workflow generates multiple images THEN the system SHALL display them in a grid with batch information
6. WHEN a user wants to iterate THEN the system SHALL provide a "Load to Editor" option to recreate the workflow from a result

### Requirement 11: Performance Optimization

**User Story:** As a user, I want the workflow editor to perform smoothly even with large, complex workflows so that I can work without lag or delays.

#### Acceptance Criteria

1. WHEN a workflow has 50+ nodes THEN the system SHALL render the canvas without noticeable lag
2. WHEN a user pans or zooms THEN the system SHALL maintain 60fps performance
3. WHEN nodes execute THEN the system SHALL cache results to avoid redundant computation
4. WHEN the editor renders THEN the system SHALL use virtualization for off-screen nodes to improve performance
5. WHEN large images transfer between nodes THEN the system SHALL use efficient data structures to minimize memory usage

### Requirement 12: Keyboard Shortcuts

**User Story:** As a power user, I want keyboard shortcuts so that I can work more efficiently without constantly using the mouse.

#### Acceptance Criteria

1. WHEN a user presses Ctrl+S THEN the system SHALL save the current workflow
2. WHEN a user presses Ctrl+O THEN the system SHALL open the load workflow dialog
3. WHEN a user presses Ctrl+N THEN the system SHALL create a new blank workflow
4. WHEN a user presses Delete THEN the system SHALL delete selected nodes
5. WHEN a user presses Ctrl+C THEN the system SHALL copy selected nodes
6. WHEN a user presses Ctrl+V THEN the system SHALL paste copied nodes
7. WHEN a user presses Ctrl+A THEN the system SHALL select all nodes
8. WHEN a user presses Ctrl+D THEN the system SHALL duplicate selected nodes
9. WHEN a user presses Space THEN the system SHALL toggle the node palette
10. WHEN a user presses F THEN the system SHALL fit all nodes in view

### Requirement 13: Complete Node Library (80+ Core + 60+ Extra Nodes)

**User Story:** As a user, I want access to all ComfyUI nodes so that I can create any workflow that works in ComfyUI.

#### Acceptance Criteria

1. WHEN the application loads THEN the system SHALL register all core nodes from nodes.py (CLIPTextEncode, KSampler, VAEDecode, CheckpointLoader, etc.)
2. WHEN the application loads THEN the system SHALL register all comfy_extras nodes including:
   - Advanced samplers (nodes_advanced_samplers.py)
   - Audio nodes (nodes_audio.py, nodes_audio_encoder.py)
   - Camera trajectory (nodes_camera_trajectory.py)
   - Compositing (nodes_compositing.py)
   - ControlNet (nodes_controlnet.py)
   - Custom samplers (nodes_custom_sampler.py)
   - FLUX (nodes_flux.py)
   - Hunyuan (nodes_hunyuan.py, nodes_hunyuan3d.py)
   - Image processing (nodes_images.py, nodes_post_processing.py)
   - Latent operations (nodes_latent.py)
   - Mask operations (nodes_mask.py, nodes_morphology.py)
   - Model operations (nodes_model_advanced.py, nodes_model_merging.py)
   - SD3 (nodes_sd3.py)
   - Stable Cascade (nodes_stable_cascade.py)
   - Upscaling (nodes_upscale_model.py, nodes_sdupscale.py)
   - Video (nodes_video.py, nodes_video_model.py)
   - And 40+ more specialized node types
3. WHEN a user searches for a node THEN the system SHALL find nodes by name, category, or functionality
4. WHEN a workflow uses any ComfyUI node THEN the system SHALL execute it correctly with proper input/output handling

### Requirement 14: API Nodes Integration

**User Story:** As a user, I want to use API-based generation services in my workflows so that I can leverage cloud services without local GPU requirements.

#### Acceptance Criteria

1. WHEN the application loads THEN the system SHALL register all API nodes from comfy_api_nodes including:
   - BFL (Black Forest Labs - FLUX) - nodes_bfl.py
   - ByteDance - nodes_bytedance.py
   - Gemini - nodes_gemini.py
   - Ideogram - nodes_ideogram.py
   - Kling - nodes_kling.py
   - Luma - nodes_luma.py
   - Minimax - nodes_minimax.py
   - Moonvalley - nodes_moonvalley.py
   - OpenAI - nodes_openai.py
   - Pika - nodes_pika.py
   - Pixverse - nodes_pixverse.py
   - Recraft - nodes_recraft.py
   - Rodin - nodes_rodin.py
   - Runway - nodes_runway.py
   - Stability AI - nodes_stability.py
   - Tripo - nodes_tripo.py
   - Veo2 - nodes_veo2.py
   - Vidu - nodes_vidu.py
   - WAN - nodes_wan.py
2. WHEN a user adds an API node THEN the system SHALL provide API key configuration UI
3. WHEN an API node executes THEN the system SHALL make proper API calls with error handling and retry logic
4. WHEN API calls are made THEN the system SHALL display cost estimates and usage tracking

### Requirement 15: Custom Node Support

**User Story:** As a user, I want to install and use custom nodes from the community so that I can extend functionality beyond built-in nodes.

#### Acceptance Criteria

1. WHEN the application starts THEN the system SHALL scan the custom_nodes directory for custom node packages
2. WHEN a custom node package is found THEN the system SHALL load and register all nodes from that package
3. WHEN a user installs a custom node THEN the system SHALL download dependencies and register the node without restart
4. WHEN a custom node has errors THEN the system SHALL log the error and continue loading other nodes
5. WHEN a user manages custom nodes THEN the system SHALL provide a UI for installing, updating, and removing custom nodes
6. WHEN custom nodes are loaded THEN the system SHALL sandbox their execution for security

### Requirement 16: Model Management System

**User Story:** As a user, I want comprehensive model management so that I can easily discover, download, and organize AI models.

#### Acceptance Criteria

1. WHEN the application starts THEN the system SHALL scan all model directories (checkpoints, loras, controlnet, vae, etc.)
2. WHEN models are scanned THEN the system SHALL extract metadata (name, type, size, hash, preview image)
3. WHEN a user views models THEN the system SHALL display models organized by type with thumbnails and details
4. WHEN a user downloads a model THEN the system SHALL show progress and automatically place it in the correct directory
5. WHEN a model has a preview image THEN the system SHALL display it in the model selector
6. WHEN models are updated THEN the system SHALL refresh the model list without requiring restart
7. WHEN a user searches for models THEN the system SHALL filter by name, type, tags, or metadata

### Requirement 17: Queue Management

**User Story:** As a user, I want to manage multiple workflow executions so that I can queue up generations and monitor progress.

#### Acceptance Criteria

1. WHEN a user executes a workflow THEN the system SHALL add it to the execution queue
2. WHEN workflows are queued THEN the system SHALL display queue position, status, and estimated time
3. WHEN a user views the queue THEN the system SHALL show all pending, running, and completed workflows
4. WHEN a user manages the queue THEN the system SHALL allow reordering, pausing, canceling, and deleting queue items
5. WHEN multiple workflows execute THEN the system SHALL process them according to priority and resource availability
6. WHEN a workflow completes THEN the system SHALL move it to history and free resources

### Requirement 18: Execution History

**User Story:** As a user, I want to view execution history so that I can review past generations and reuse successful workflows.

#### Acceptance Criteria

1. WHEN a workflow completes THEN the system SHALL save it to execution history with all metadata
2. WHEN a user views history THEN the system SHALL display thumbnails, timestamps, parameters, and results
3. WHEN a user selects a history item THEN the system SHALL show full details including workflow, inputs, and outputs
4. WHEN a user wants to reuse a workflow THEN the system SHALL provide "Load to Editor" functionality
5. WHEN history grows large THEN the system SHALL provide filtering, sorting, and search capabilities
6. WHEN a user manages history THEN the system SHALL allow deleting individual items or clearing old entries

### Requirement 19: Caching System

**User Story:** As a user, I want intelligent caching so that unchanged parts of workflows don't need to re-execute.

#### Acceptance Criteria

1. WHEN a node executes THEN the system SHALL cache its output based on inputs and parameters
2. WHEN a workflow re-executes THEN the system SHALL reuse cached results for unchanged nodes
3. WHEN only part of a workflow changes THEN the system SHALL re-execute only the affected subgraph
4. WHEN cache grows large THEN the system SHALL implement LRU eviction to manage memory
5. WHEN a user clears cache THEN the system SHALL provide manual cache clearing options
6. WHEN caching is active THEN the system SHALL display cache hit/miss statistics

### Requirement 20: Progress and Preview System

**User Story:** As a user, I want real-time progress updates and previews so that I can monitor long-running generations.

#### Acceptance Criteria

1. WHEN a workflow executes THEN the system SHALL display overall progress percentage
2. WHEN a sampling node runs THEN the system SHALL show step-by-step progress (e.g., "Step 15/30")
3. WHEN intermediate results are available THEN the system SHALL display preview images in real-time
4. WHEN latent previews are enabled THEN the system SHALL decode and show latent space previews
5. WHEN multiple nodes execute THEN the system SHALL highlight the currently executing node
6. WHEN execution completes THEN the system SHALL display final results and execution time

### Requirement 21: Settings and Configuration

**User Story:** As a user, I want comprehensive settings so that I can configure the application to my preferences.

#### Acceptance Criteria

1. WHEN a user opens settings THEN the system SHALL display all configuration options organized by category
2. WHEN settings include options for: execution behavior, caching, preview quality, model paths, API keys, UI preferences
3. WHEN a user changes settings THEN the system SHALL apply them immediately or prompt for restart if needed
4. WHEN settings are changed THEN the system SHALL save them persistently
5. WHEN a user resets settings THEN the system SHALL restore defaults with confirmation

### Requirement 22: Workflow Import/Export Compatibility

**User Story:** As a user, I want full ComfyUI workflow compatibility so that I can use workflows from the ComfyUI community.

#### Acceptance Criteria

1. WHEN a user imports a ComfyUI workflow JSON THEN the system SHALL load it correctly with all nodes and connections
2. WHEN a user exports a workflow THEN the system SHALL save it in ComfyUI-compatible JSON format
3. WHEN a workflow contains embedded images THEN the system SHALL extract and handle them properly
4. WHEN a workflow has metadata THEN the system SHALL preserve it during import/export
5. WHEN a workflow uses nodes not installed THEN the system SHALL display clear error messages with missing node names

### Requirement 23: Batch Processing

**User Story:** As a user, I want batch processing capabilities so that I can generate multiple variations efficiently.

#### Acceptance Criteria

1. WHEN a user enables batch mode THEN the system SHALL allow specifying batch size and parameters
2. WHEN batch processing runs THEN the system SHALL execute the workflow multiple times with different seeds or parameters
3. WHEN batches execute THEN the system SHALL display progress for the entire batch
4. WHEN batch completes THEN the system SHALL organize results by batch number
5. WHEN a user configures batches THEN the system SHALL support parameter ranges and random variations

### Requirement 24: Node Groups and Subgraphs

**User Story:** As a user, I want to create node groups so that I can organize complex workflows and reuse common patterns.

#### Acceptance Criteria

1. WHEN a user selects multiple nodes THEN the system SHALL allow grouping them into a single node
2. WHEN a group node is created THEN the system SHALL expose relevant inputs and outputs
3. WHEN a user double-clicks a group THEN the system SHALL expand it to show internal nodes
4. WHEN a group is saved THEN the system SHALL allow reusing it as a custom node
5. WHEN groups are nested THEN the system SHALL support multiple levels of hierarchy

### Requirement 25: Reroute and Organization Nodes

**User Story:** As a user, I want organization tools so that I can keep complex workflows clean and readable.

#### Acceptance Criteria

1. WHEN a user adds a Reroute node THEN the system SHALL allow routing connections without logic changes
2. WHEN a user adds a Note node THEN the system SHALL allow adding text annotations to the workflow
3. WHEN a user adds a Primitive node THEN the system SHALL allow creating reusable constant values
4. WHEN organization nodes are used THEN the system SHALL not affect workflow execution
5. WHEN a user arranges nodes THEN the system SHALL provide auto-layout and alignment tools

### Requirement 26: WebSocket Communication

**User Story:** As a system, I want WebSocket communication so that real-time updates can be sent to the frontend efficiently.

#### Acceptance Criteria

1. WHEN a workflow executes THEN the system SHALL send progress updates via WebSocket
2. WHEN nodes complete THEN the system SHALL send node execution events via WebSocket
3. WHEN previews are generated THEN the system SHALL send preview images via WebSocket
4. WHEN errors occur THEN the system SHALL send error notifications via WebSocket
5. WHEN queue changes THEN the system SHALL send queue update events via WebSocket

### Requirement 27: Model Path Configuration

**User Story:** As a user, I want to configure model paths so that I can organize models in custom locations.

#### Acceptance Criteria

1. WHEN a user configures model paths THEN the system SHALL support multiple search directories per model type
2. WHEN model paths are configured THEN the system SHALL scan all specified directories
3. WHEN a user adds a path THEN the system SHALL validate it and rescan models
4. WHEN paths are configured THEN the system SHALL save them in extra_model_paths.yaml
5. WHEN the application starts THEN the system SHALL load model paths from configuration

### Requirement 28: Interrupt and Cancel

**User Story:** As a user, I want to interrupt running workflows so that I can stop unwanted generations.

#### Acceptance Criteria

1. WHEN a user clicks interrupt THEN the system SHALL stop the current workflow execution gracefully
2. WHEN execution is interrupted THEN the system SHALL clean up resources and free memory
3. WHEN a workflow is interrupted THEN the system SHALL mark it as canceled in the queue
4. WHEN interrupt is pressed THEN the system SHALL respond within 1 second
5. WHEN a workflow is interrupted THEN the system SHALL preserve any completed outputs

### Requirement 29: Accessibility

**User Story:** As a user with accessibility needs, I want the workflow editor to be accessible so that I can use it effectively.

#### Acceptance Criteria

1. WHEN a user navigates with keyboard THEN the system SHALL support full keyboard navigation through all UI elements
2. WHEN a screen reader is active THEN the system SHALL provide descriptive labels for all nodes and connections
3. WHEN a user has color blindness THEN the system SHALL use patterns in addition to colors for connection types
4. WHEN a user needs high contrast THEN the system SHALL support high contrast themes
5. WHEN a user zooms the interface THEN the system SHALL maintain readability and usability at different zoom levels

### Requirement 30: Frontend Package Integration

**User Story:** As a system, I want to use the official ComfyUI frontend package so that the UI matches ComfyUI exactly.

#### Acceptance Criteria

1. WHEN the application starts THEN the system SHALL load the comfyui-frontend-package
2. WHEN the frontend loads THEN the system SHALL provide all ComfyUI web UI features
3. WHEN frontend updates are available THEN the system SHALL check and notify users
4. WHEN the frontend is loaded THEN the system SHALL serve it via the web server
5. WHEN custom frontends are configured THEN the system SHALL support loading alternative frontend versions

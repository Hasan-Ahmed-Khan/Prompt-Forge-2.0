# Design Document

## Overview

PromptForge will be transformed into a comprehensive ComfyUI competitor featuring a dual-layer architecture that serves both casual users and power users. The system combines the simplicity of Midjourney with the power of ComfyUI through an intelligent prompt-to-workflow translation system. The architecture consists of multiple layers: Core Inference Engine, Pipeline Orchestration, Prompt-to-Workflow Translator, Dual UX Layer, Model Management System, and Task Queue with Resource Management.

## Architecture

### High-Level System Architecture (Electron + Node + Python)

```mermaid
graph TB
    subgraph "Electron Main Process"
        A[Main Window Manager]
        B[IPC Handler]
        C[File System Access]
    end
    
    subgraph "Electron Renderer (React UI)"
        D[Simple Chat Interface]
        E[Visual Workflow Editor - ReactFlow]
        F[Model Management UI]
        G[Settings & Configuration]
    end
    
    subgraph "Node.js Backend (Inside Electron)"
        H[Express Server]
        I[WebSocket Handler]
        J[Python Bridge - child_process]
        K[Prompt-to-Workflow Translator]
        L[Model Registry Manager]
        M[Task Queue]
    end
    
    subgraph "Python ML Runtime"
        N[Custom Workflow Engine]
        O[HuggingFace Diffusers]
        P[PyTorch Direct]
        Q[ONNX Runtime]
        R[Python-shell Interface]
    end
    
    subgraph "LLM Runtime (Node Bindings)"
        Q[llama.cpp GGUF Models]
        R[Prompt Classification]
        S[@dqbd/tiktoken or llama-node]
    end
    
    subgraph "Local Storage"
        T[/models folder]
        U[Model Registry JSON]
        V[Workflow Templates]
        W[User Sessions]
    end
    
    A --> B
    B --> D
    B --> E
    B --> F
    B --> G
    D --> H
    E --> H
    F --> H
    G --> H
    H --> I
    H --> J
    H --> K
    H --> L
    H --> M
    J --> N
    J --> O
    J --> P
    K --> Q
    K --> R
    K --> S
    L --> T
    L --> U
    M --> V
    H --> W
    N -.WebSocket.-> I
```

### Core Components

#### 1. Dual UX Layer (React + Tailwind + ReactFlow)

**Simple Mode (Chat Interface)**
- Clean, Midjourney-style prompt input using existing chat.js foundation
- Automatic style detection and model selection via LLM classification
- Real-time generation progress with WebSocket updates
- Gallery view for batch results with image grid
- One-click upscaling and variations

**Advanced Mode (Visual Workflow Editor)**
- ReactFlow-based node editor with full ComfyUI-style functionality
- **Node Connection System**: Multi-output nodes with colored connection lines (CLIP=yellow, Model=purple, VAE=red, Latent=cyan)
- **Context Menu System**: Right-click menus for nodes with options like:
  - Add GetNode, SetNode, LoRA
  - Add Prompts, CLIP Skip
  - View Checkpoint Info
  - Properties, Inputs, Outputs
  - Queue Selected Output Nodes
  - Convert to Group Node
- **Node Properties Panel**: Comprehensive property editing with categories:
  - Context Menu (上下文菜单)
  - Properties Options (属性选项) 
  - Appearance Options (外观选项)
  - Functionality Options (功能选项)
- **Node Slot Management**: 
  - Disconnect Links, Remove Slot, Rename Slot functionality
  - Multi-slot outputs with proper type validation
- **Workflow Queue System**: Queue management with Save, Load, Refresh, Clear, Load Default
- **Node Categories**: Organized node library with proper categorization
- **Real-time Validation**: Connection type checking and parameter validation
- **Debug Visualization**: Step-by-step execution with node highlighting

#### 2. Prompt-to-Workflow Translator

**Smart Preset System**
```yaml
# Example preset configuration
presets:
  anime:
    triggers: ["anime", "manga", "kawaii", "chibi"]
    model: "sdxl-anime-v3.safetensors"
    loras: ["kawaii-v2", "anime-style-xl"]
    sampler: "dpm++2m"
    cfg: 7
    steps: 30
    resolution: "1024x1024"
    
  photorealistic:
    triggers: ["photo", "realistic", "portrait", "commercial"]
    model: "realistic-vision-v5.safetensors"
    loras: ["detail-enhancer"]
    sampler: "euler-a"
    cfg: 8
    steps: 25
    hires_fix: true
    resolution: "1024x1024"
```

**LLM-Based Classification**
- Local LLM (Llama 3.2 3B) for prompt analysis
- Few-shot classification for style detection
- Intent recognition (img2img, inpainting, etc.)
- Parameter suggestion based on content type

#### 3. Core Inference Engine (ComfyUI-Style Architecture) - Standalone

**Backend Architecture (Replicating ComfyUI's Design)**
```typescript
// ComfyUI Component → Our Implementation
interface BackendArchitecture {
  apiLayer: 'Express.js /prompt endpoint + WebSocket events';
  promptQueue: 'BullMQ or simple JS array queue with prioritization';
  nodeRegistry: 'Each node = JS/Python function with INPUT_TYPES/RETURN_TYPES metadata';
  dependencyPlanner: 'Topological sort based on inputs/links (DAG execution)';
  executor: 'DFS/BFS execution with caching and partial re-execution';
  gpuCompute: 'Python Diffusers + PyTorch OR onnxruntime-node';
}
```

**Workflow Execution Engine (ComfyUI-Compatible)**
- **API Layer**: Express.js endpoint `/prompt` that accepts ComfyUI-format JSON workflows
- **Prompt Queue Manager**: Handles queued jobs with prioritization and concurrent execution
- **Graph Executor**: Traverses nodes in dependency order (DAG execution) with caching
- **Node System**: Class-based node definitions with INPUT_TYPES, RETURN_TYPES, and FUNCTION methods
- **Partial Re-execution**: Only changed subgraphs re-run; unchanged branches are cached and reused
- **WebSocket Events**: Real-time progress updates and node execution status

**Node Definition System (ComfyUI-Style)**
```python
# Example node implementation
class CLIPTextEncode:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "text": ("STRING", {"multiline": True}),
                "clip": ("CLIP",)
            }
        }
    
    RETURN_TYPES = ("CONDITIONING",)
    FUNCTION = "encode"
    CATEGORY = "conditioning"
    
    def encode(self, text, clip):
        return (clip.encode(text),)
```

**Execution Flow (Mirroring ComfyUI)**
1. **Workflow Submission**: POST `/prompt` with ComfyUI-format JSON
2. **Validation**: Check node types, connections, and required inputs
3. **Queue Addition**: Add to execution queue with prompt_id and priority
4. **Dependency Resolution**: Topological sort of nodes based on connections
5. **Execution**: Run nodes in order, cache outputs, emit progress events
6. **Result Storage**: Save outputs to `./output/<date>/<prompt_id>/`
7. **History Management**: Maintain execution history and results database

**Model Integration Backends**
- **HuggingFace Diffusers**: Primary backend for Stable Diffusion models (SD 1.5, SDXL, Flux, etc.)
- **PyTorch Direct**: Raw model loading for maximum flexibility and custom pipelines
- **ONNX Runtime**: Optimized cross-platform inference (CUDA, DirectML, CoreML)
- **Custom Schedulers**: Built-in sigma schedule computation for samplers

**LLM Integration: llama.cpp Node Bindings**
- @dqbd/tiktoken for tokenization
- llama-node or direct llama.cpp bindings
- Local GGUF model support for prompt classification
- No external API dependencies for core LLM features

**Model Format Support**
- `.ckpt` and `.safetensors` for Stable Diffusion (Diffusers + PyTorch)
- `.gguf` for quantized LLMs (llama.cpp)
- `.pt` for PyTorch models (Direct PyTorch)
- `.onnx` for optimized inference (ONNX Runtime)
- Automatic format detection and appropriate backend routing

**Memory Management & Performance**
- **Smart Offload**: Large models run on modest VRAM with automatic CPU fallback
- **Model Caching**: Intelligent model loading/unloading based on usage patterns
- **Partial Execution**: Only re-execute changed workflow branches
- **Resource Monitoring**: Real-time VRAM and system memory tracking

#### 4. Pipeline Orchestration Layer (ComfyUI-Compatible)

**ComfyUI Workflow Format**
```javascript
// ComfyUI-compatible workflow JSON structure
const workflow = {
  "1": {
    "class_type": "CheckpointLoaderSimple",
    "inputs": {
      "ckpt_name": "sdxl_base.safetensors"
    }
  },
  "2": {
    "class_type": "CLIPTextEncode",
    "inputs": {
      "text": "anime girl with sword",
      "clip": ["1", 0]  // Reference to node 1, output slot 0
    }
  },
  "3": {
    "class_type": "CLIPTextEncode", 
    "inputs": {
      "text": "blurry, low quality",
      "clip": ["1", 0]
    }
  },
  "4": {
    "class_type": "EmptyLatentImage",
    "inputs": {
      "width": 1024,
      "height": 1024,
      "batch_size": 1
    }
  },
  "5": {
    "class_type": "KSampler",
    "inputs": {
      "seed": 42,
      "steps": 30,
      "cfg": 7.0,
      "sampler_name": "dpm++_2m",
      "scheduler": "karras",
      "model": ["1", 0],
      "positive": ["2", 0],
      "negative": ["3", 0],
      "latent_image": ["4", 0]
    }
  },
  "6": {
    "class_type": "VAEDecode",
    "inputs": {
      "samples": ["5", 0],
      "vae": ["1", 2]
    }
  },
  "7": {
    "class_type": "SaveImage",
    "inputs": {
      "filename_prefix": "ComfyUI",
      "images": ["6", 0]
    }
  }
}
```

**Execution Engine Features**
- **Topological Sorting**: Automatic dependency resolution and execution order
- **Partial Re-execution**: Only changed nodes and their dependents re-run
- **Result Caching**: Node outputs cached for reuse across executions
- **Progress Tracking**: Real-time WebSocket events for each node execution
- **Error Handling**: Detailed error reporting with node-specific context
- **Resource Management**: Automatic model loading/unloading based on workflow needs

**Workflow Management System**
- **Template Library**: Pre-built workflows for common use cases (txt2img, img2img, inpainting, etc.)
- **Workflow Validation**: Schema validation and connection type checking
- **Version Control**: Workflow history and diff visualization
- **Community Sharing**: Import/export workflows with embedded metadata
- **Auto-optimization**: Workflow analysis and performance suggestions
- **Subgraph Support**: Reusable workflow components and nested workflows

## Components and Interfaces

### Frontend Components

#### SimpleInterface Component
```typescript
interface SimpleInterfaceProps {
  onPromptSubmit: (prompt: string, options: GenerationOptions) => void;
  generationStatus: GenerationStatus;
  results: GenerationResult[];
}

interface GenerationOptions {
  style?: 'auto' | 'anime' | 'realistic' | 'artistic';
  aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3';
  quality?: 'draft' | 'standard' | 'high';
  batchSize?: number;
}
```

#### WorkflowEditor Component (ComfyUI-Style)
```typescript
interface WorkflowEditorProps {
  workflow: WorkflowGraph;
  availableNodes: NodeDefinition[];
  onWorkflowChange: (workflow: WorkflowGraph) => void;
  onExecute: (workflow: WorkflowGraph) => void;
  onNodeContextMenu: (nodeId: string, position: Position) => void;
}

interface NodeDefinition {
  id: string;
  name: string;
  category: 'loaders' | 'conditioning' | 'sampling' | 'latent' | 'image' | 'model_patches' | 'advanced';
  inputs: NodeSlot[];
  outputs: NodeSlot[];
  properties: NodeProperty[];
  color: string; // Node header color
  description: string;
}

interface NodeSlot {
  id: string;
  name: string;
  type: 'MODEL' | 'CLIP' | 'VAE' | 'CONDITIONING' | 'LATENT' | 'IMAGE' | 'MASK' | 'CONTROL_NET' | 'STRING' | 'INT' | 'FLOAT';
  color: string; // Connection line color
  required: boolean;
  multiple: boolean; // Can accept multiple connections
}

interface NodeProperty {
  id: string;
  name: string;
  type: 'string' | 'int' | 'float' | 'boolean' | 'select' | 'multiline' | 'seed' | 'slider';
  value: any;
  options?: string[]; // For select type
  min?: number;
  max?: number;
  step?: number;
  description?: string;
}

interface ContextMenuAction {
  id: string;
  label: string;
  icon?: string;
  submenu?: ContextMenuAction[];
  action: (nodeId: string) => void;
}
```

#### NodePropertiesPanel Component
```typescript
interface NodePropertiesPanelProps {
  selectedNode: WorkflowNode | null;
  onPropertyChange: (nodeId: string, propertyId: string, value: any) => void;
  onSlotAction: (nodeId: string, slotId: string, action: 'disconnect' | 'remove' | 'rename') => void;
}

interface PropertyCategory {
  id: string;
  name: string;
  properties: NodeProperty[];
  collapsible: boolean;
  defaultExpanded: boolean;
}
```

#### WorkflowQueue Component
```typescript
interface WorkflowQueueProps {
  queue: QueueItem[];
  currentExecution: ExecutionStatus | null;
  onSave: () => void;
  onLoad: () => void;
  onRefresh: () => void;
  onClear: () => void;
  onLoadDefault: () => void;
  onQueuePrompt: () => void;
}

interface QueueItem {
  id: string;
  workflow: WorkflowGraph;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  estimatedTime?: number;
  results?: GenerationResult[];
}
```

### Backend Interfaces

#### PromptTranslator Service
```typescript
interface PromptTranslator {
  analyzePrompt(prompt: string): Promise<PromptAnalysis>;
  generateWorkflow(analysis: PromptAnalysis): Promise<WorkflowGraph>;
  suggestParameters(analysis: PromptAnalysis): Promise<GenerationParameters>;
}

interface PromptAnalysis {
  style: string;
  contentType: 'portrait' | 'landscape' | 'object' | 'scene';
  suggestedModels: string[];
  detectedElements: string[];
  confidence: number;
}
```

#### WorkflowOrchestrator Service
```typescript
interface WorkflowOrchestrator {
  executeWorkflow(workflow: WorkflowGraph, options: ExecutionOptions): Promise<ExecutionResult>;
  validateWorkflow(workflow: WorkflowGraph): ValidationResult;
  optimizeWorkflow(workflow: WorkflowGraph): WorkflowGraph;
}

interface ExecutionOptions {
  priority: 'low' | 'normal' | 'high';
  resourceLimits: ResourceLimits;
  progressCallback?: (progress: ExecutionProgress) => void;
}
```

#### ModelManager Service
```typescript
interface ModelManager {
  scanModels(): Promise<ModelInfo[]>;
  loadModel(modelPath: string, backend: BackendType): Promise<LoadedModel>;
  unloadModel(modelId: string): Promise<void>;
  downloadModel(source: ModelSource): Promise<DownloadResult>;
}

interface ModelInfo {
  id: string;
  name: string;
  type: 'checkpoint' | 'lora' | 'controlnet' | 'vae';
  format: '.ckpt' | '.safetensors' | '.gguf' | '.pt';
  size: number;
  tags: string[];
  compatibility: string[];
}
```

## Data Models

### Workflow Graph Structure (ComfyUI-Compatible)
```typescript
interface WorkflowGraph {
  id: string;
  name: string;
  version: string;
  nodes: Record<string, WorkflowNode>;
  connections: Connection[];
  metadata: WorkflowMetadata;
  extra: {
    ds: {
      scale: number;
      offset: [number, number];
    };
  };
}

interface WorkflowNode {
  id: string;
  type: string;
  pos: [number, number]; // ComfyUI-style position
  size: [number, number]; // Node dimensions
  flags: {
    collapsed?: boolean;
    pinned?: boolean;
  };
  order: number; // Execution order
  mode: 0 | 2 | 4; // 0=normal, 2=bypass, 4=never
  inputs: Record<string, NodeInput>;
  outputs: Record<string, NodeOutput>;
  properties: Record<string, any>;
  widgets_values?: any[]; // Widget values for ComfyUI compatibility
  color?: string; // Node color
  bgcolor?: string; // Background color
  title?: string; // Custom title
}

interface NodeInput {
  name: string;
  type: string;
  link: number | null; // Link ID or null if not connected
  widget?: {
    name: string;
    config: any;
  };
  slot_index?: number;
}

interface NodeOutput {
  name: string;
  type: string;
  links: number[]; // Array of link IDs
  slot_index?: number;
  shape?: number; // 1=circle, 2=square, etc.
}

interface Connection {
  id: number;
  origin_id: string; // Source node ID
  origin_slot: number; // Source slot index
  target_id: string; // Target node ID
  target_slot: number; // Target slot index
  type: string; // Connection type
}

interface WorkflowMetadata {
  title: string;
  description: string;
  author: string;
  version: string;
  created: Date;
  modified: Date;
  tags: string[];
  thumbnail?: string;
}
```

### Model Registry Schema
```typescript
interface ModelRegistryEntry {
  id: string;
  name: string;
  path: string;
  type: ModelType;
  format: ModelFormat;
  metadata: {
    baseModel: string;
    resolution: string;
    tags: string[];
    description: string;
    author: string;
    license: string;
  };
  performance: {
    vramUsage: number;
    inferenceTime: number;
    qualityScore: number;
  };
  compatibility: {
    backends: BackendType[];
    requiredExtensions: string[];
  };
}
```

### Generation Task Schema
```typescript
interface GenerationTask {
  id: string;
  userId: string;
  sessionId: string;
  type: 'simple' | 'workflow';
  status: 'queued' | 'running' | 'completed' | 'failed';
  priority: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  
  // Simple mode
  prompt?: string;
  negativePrompt?: string;
  style?: string;
  
  // Workflow mode
  workflow?: WorkflowGraph;
  
  // Common
  parameters: GenerationParameters;
  resources: ResourceAllocation;
  results?: GenerationResult[];
  error?: string;
}
```

## Error Handling

### Error Categories and Responses

#### Resource Errors
```typescript
class ResourceError extends Error {
  constructor(
    message: string,
    public resourceType: 'gpu' | 'cpu' | 'memory' | 'disk',
    public required: number,
    public available: number
  ) {
    super(message);
  }
}

// Handling strategy
const handleResourceError = (error: ResourceError) => {
  switch (error.resourceType) {
    case 'gpu':
      return suggestCloudGPU() || fallbackToCPU();
    case 'memory':
      return reduceModelPrecision() || suggestSmallerModel();
    default:
      return showUserFriendlyError(error);
  }
};
```

#### Model Loading Errors
```typescript
class ModelError extends Error {
  constructor(
    message: string,
    public modelPath: string,
    public errorType: 'not_found' | 'corrupted' | 'incompatible' | 'loading_failed'
  ) {
    super(message);
  }
}

// Auto-recovery strategies
const handleModelError = async (error: ModelError) => {
  switch (error.errorType) {
    case 'not_found':
      return await suggestModelDownload(error.modelPath);
    case 'corrupted':
      return await redownloadModel(error.modelPath);
    case 'incompatible':
      return await findCompatibleAlternative(error.modelPath);
    default:
      return showTechnicalError(error);
  }
};
```

#### Workflow Execution Errors
```typescript
class WorkflowError extends Error {
  constructor(
    message: string,
    public nodeId: string,
    public nodeType: string,
    public stage: 'validation' | 'execution' | 'output'
  ) {
    super(message);
  }
}

// Debug and recovery
const handleWorkflowError = (error: WorkflowError) => {
  return {
    userMessage: generateUserFriendlyMessage(error),
    debugInfo: generateDebugInfo(error),
    suggestedFixes: generateSuggestedFixes(error),
    fallbackWorkflow: generateFallbackWorkflow(error)
  };
};
```

## Testing Strategy

### Unit Testing
- **Component Testing**: React components with Jest and React Testing Library
- **Service Testing**: Backend services with comprehensive mocking
- **Model Testing**: Inference engine testing with sample models
- **Workflow Testing**: Graph execution validation

### Integration Testing
- **API Testing**: Full request/response cycle testing
- **Model Integration**: Real model loading and inference testing
- **Resource Management**: Memory and GPU usage testing
- **Cross-Backend Testing**: Ensuring consistency across execution engines

### Performance Testing
- **Load Testing**: Multiple concurrent generation requests
- **Memory Testing**: Long-running sessions with memory leak detection
- **GPU Testing**: VRAM usage optimization validation
- **Latency Testing**: Response time measurement across different model types

### User Experience Testing
- **Simple Mode Testing**: Non-technical user workflow validation
- **Advanced Mode Testing**: Power user feature completeness
- **Error Recovery Testing**: Graceful degradation scenarios
- **Cross-Platform Testing**: Windows, macOS, and Linux compatibility

## Implementation Phases

### Phase 1: Core Infrastructure (Weeks 1-3)
- Set up dual UX architecture
- Implement basic workflow orchestrator
- Create model registry system
- Establish resource management

### Phase 2: Simple Mode (Weeks 4-6)
- Build prompt-to-workflow translator
- Implement preset system
- Create LLM-based prompt analysis
- Develop simple chat interface

### Phase 3: Advanced Mode (Weeks 7-9)
- Build visual workflow editor
- Implement node-based system
- Create workflow templates
- Add debugging capabilities

### Phase 4: Model Integration (Weeks 10-12)
- Build custom workflow engine
- Add Diffusers and PyTorch support
- Implement ONNX Runtime integration
- Implement cloud GPU integration
- Create auto-download system

### Phase 5: Polish & Optimization (Weeks 13-15)
- Performance optimization
- Error handling refinement
- User experience improvements
- Documentation and tutorials

## Multi-Modal Architecture

### Content Type Sections

The application is organized into four primary content generation sections, each with dedicated interfaces and model support:

```mermaid
graph TB
    subgraph "Main Application"
        A[Navigation Bar]
        B[Help Chatbot]
    end
    
    subgraph "Text Generation Section"
        C[Chat Interface]
        D[Local LLMs - Ollama/HF]
        E[API LLMs - Gemini/OpenAI/Claude]
    end
    
    subgraph "Image Generation Section"
        F[Simple Mode]
        G[Workflow Editor]
        H[Local Models - SD/SDXL/Flux]
        I[API Models - DALL-E/Midjourney]
    end
    
    subgraph "Video Generation Section"
        J[Text-to-Video]
        K[Image-to-Video]
        L[Local Models - AnimateDiff/SVD]
        M[API Models - Runway/Pika]
    end
    
    subgraph "Audio Generation Section"
        N[Text-to-Speech]
        O[Music Generation]
        P[Local Models - Bark/MusicGen]
        Q[API Models - ElevenLabs/OpenAI TTS]
    end
    
    A --> C
    A --> F
    A --> J
    A --> N
    B -.provides help.-> C
    B -.provides help.-> F
    B -.provides help.-> J
    B -.provides help.-> N
```

### Intelligent Help Chatbot Architecture

```typescript
interface HelpChatbot {
  // Core functionality
  initialize(): Promise<void>;
  processQuery(query: string, context: AppContext): Promise<ChatResponse>;
  getContextualHelp(section: AppSection): Promise<HelpContent>;
  
  // Model management
  selectModel(modelType: 'local' | 'api', modelId: string): void;
  getAvailableModels(): Promise<ModelList>;
  
  // System prompt
  systemPrompt: string; // Contains all app features and capabilities
}

interface AppContext {
  currentSection: 'text' | 'image' | 'video' | 'audio' | 'workflow';
  userActivity: UserActivity[];
  recentErrors: Error[];
  installedModels: ModelInfo[];
  hardwareSpecs: HardwareInfo;
}

interface ChatResponse {
  message: string;
  suggestions: ActionSuggestion[];
  relatedFeatures: FeatureLink[];
  codeExamples?: string[];
}

class HelpChatbotService {
  private localLLM: OllamaClient | HuggingFaceClient;
  private apiLLM: GeminiClient | OpenAIClient | ClaudeClient;
  private systemPrompt: string;
  
  constructor() {
    this.systemPrompt = this.buildSystemPrompt();
  }
  
  private buildSystemPrompt(): string {
    return `You are an intelligent assistant for PromptForge, a comprehensive AI content generation application.

**Application Features:**

1. **Text Generation Section**
   - Local LLMs via Ollama and HuggingFace
   - API-based models: Gemini, OpenAI GPT-4, Claude, Cohere
   - Streaming responses with parameter control
   - Conversation history and export

2. **Image Generation Section**
   - Simple Mode: One-prompt image generation
   - Advanced Mode: ComfyUI-compatible workflow editor
   - Local models: Stable Diffusion 1.5, SDXL, Flux, custom checkpoints
   - LoRA, ControlNet, VAE support
   - API models: DALL-E, Midjourney, Stable Diffusion API
   - Batch generation and variations

3. **Video Generation Section**
   - Text-to-video and image-to-video workflows
   - Local models: AnimateDiff, Stable Video Diffusion
   - API models: Runway, Pika, Stability AI
   - Frame rate, duration, and motion controls

4. **Audio Generation Section**
   - Text-to-speech with voice selection
   - Music generation with genre/mood controls
   - Local models: Bark, MusicGen, AudioLDM
   - API models: ElevenLabs, Google TTS, OpenAI TTS

5. **Model Management**
   - Model dashboard with hardware specs
   - Direct downloads from Ollama and HuggingFace
   - Automatic model categorization
   - Performance benchmarking

6. **Resource Management**
   - Real-time VRAM and RAM monitoring
   - Automatic model loading/unloading
   - Cloud GPU integration (RunPod, Vast.ai)
   - CPU fallback options

**Your Role:**
- Provide clear, concise help based on user questions
- Suggest relevant features based on user intent
- Guide users through complex workflows
- Troubleshoot errors with actionable solutions
- Recommend optimal models for specific tasks

**Response Format:**
- Be conversational and friendly
- Provide step-by-step instructions when needed
- Include direct links to relevant sections
- Suggest alternative approaches when applicable
- Keep responses focused and actionable`;
  }
  
  async processQuery(query: string, context: AppContext): Promise<ChatResponse> {
    const enhancedPrompt = this.buildContextualPrompt(query, context);
    
    // Use local or API model based on configuration
    const response = await this.currentModel.generate(enhancedPrompt);
    
    return this.parseResponse(response, context);
  }
  
  private buildContextualPrompt(query: string, context: AppContext): string {
    return `${this.systemPrompt}

**Current Context:**
- Section: ${context.currentSection}
- Recent Activity: ${context.userActivity.slice(-5).map(a => a.action).join(', ')}
- Installed Models: ${context.installedModels.length} models
- Hardware: ${context.hardwareSpecs.gpu}, ${context.hardwareSpecs.vram}GB VRAM

**User Question:** ${query}

Provide a helpful response with actionable suggestions.`;
  }
}
```

### Model Management Dashboard

```typescript
interface ModelDashboard {
  // Display components
  installedModels: ModelCard[];
  hardwareSpecs: HardwareDisplay;
  availableModels: ModelBrowser;
  
  // Actions
  downloadModel(source: 'ollama' | 'huggingface', modelId: string): Promise<void>;
  deleteModel(modelId: string): Promise<void>;
  updateModel(modelId: string): Promise<void>;
  benchmarkModel(modelId: string): Promise<BenchmarkResults>;
}

interface ModelCard {
  id: string;
  name: string;
  type: 'text' | 'image' | 'video' | 'audio';
  source: 'ollama' | 'huggingface' | 'local' | 'api';
  size: number;
  format: string;
  performance: {
    vramUsage: number;
    inferenceSpeed: number;
    qualityScore: number;
  };
  metadata: {
    description: string;
    author: string;
    license: string;
    tags: string[];
  };
  actions: ModelAction[];
}

interface HardwareDisplay {
  gpu: {
    name: string;
    vram: number;
    vramUsed: number;
    utilization: number;
    temperature: number;
  };
  cpu: {
    name: string;
    cores: number;
    threads: number;
    utilization: number;
  };
  memory: {
    total: number;
    used: number;
    available: number;
  };
  disk: {
    total: number;
    used: number;
    available: number;
  };
}

interface ModelBrowser {
  // Ollama models
  ollamaModels: OllamaModel[];
  
  // HuggingFace models
  huggingfaceModels: HuggingFaceModel[];
  
  // Filtering and search
  filters: {
    type: ('text' | 'image' | 'video' | 'audio')[];
    size: { min: number; max: number };
    license: string[];
    tags: string[];
  };
  
  searchQuery: string;
  sortBy: 'popularity' | 'size' | 'recent' | 'name';
}

class ModelManagementService {
  async scanLocalModels(): Promise<ModelInfo[]> {
    const models: ModelInfo[] = [];
    
    // Scan Ollama models
    const ollamaModels = await this.scanOllamaModels();
    models.push(...ollamaModels);
    
    // Scan HuggingFace cache
    const hfModels = await this.scanHuggingFaceCache();
    models.push(...hfModels);
    
    // Scan local model directories
    const localModels = await this.scanLocalDirectories();
    models.push(...localModels);
    
    return models;
  }
  
  async downloadFromOllama(modelName: string): Promise<void> {
    // Use Ollama CLI or API to download model
    const ollama = new OllamaClient();
    
    await ollama.pull(modelName, {
      onProgress: (progress) => {
        this.emitProgress('ollama-download', progress);
      }
    });
    
    // Update model registry
    await this.updateModelRegistry();
  }
  
  async downloadFromHuggingFace(modelId: string): Promise<void> {
    // Use HuggingFace Hub API to download model
    const hf = new HuggingFaceHub();
    
    await hf.downloadModel(modelId, {
      onProgress: (progress) => {
        this.emitProgress('huggingface-download', progress);
      },
      cacheDir: this.getHuggingFaceCacheDir()
    });
    
    // Update model registry
    await this.updateModelRegistry();
  }
}
```

### Text Generation Section Architecture

```typescript
interface TextGenerationSection {
  // UI Components
  chatInterface: ChatInterface;
  modelSelector: ModelSelector;
  parameterControls: ParameterPanel;
  
  // Model backends
  localBackend: LocalLLMBackend;
  apiBackend: APILLMBackend;
  
  // Features
  streamingSupport: boolean;
  conversationHistory: Message[];
  exportOptions: ExportFormat[];
}

interface LocalLLMBackend {
  // Ollama integration
  ollama: OllamaClient;
  
  // HuggingFace integration
  huggingface: HuggingFaceClient;
  
  // Model loading
  loadModel(modelId: string): Promise<void>;
  unloadModel(modelId: string): Promise<void>;
  
  // Generation
  generate(prompt: string, params: GenerationParams): AsyncGenerator<string>;
}

interface APILLMBackend {
  // API clients
  gemini: GeminiClient;
  openai: OpenAIClient;
  claude: ClaudeClient;
  cohere: CohereClient;
  
  // Generation
  generate(prompt: string, params: GenerationParams): AsyncGenerator<string>;
  
  // Cost tracking
  estimateCost(prompt: string, params: GenerationParams): number;
  trackUsage(tokens: number, model: string): void;
}

class TextGenerationService {
  async generateText(
    prompt: string,
    modelType: 'local' | 'api',
    modelId: string,
    params: GenerationParams
  ): AsyncGenerator<string> {
    if (modelType === 'local') {
      return this.localBackend.generate(prompt, params);
    } else {
      return this.apiBackend.generate(prompt, params);
    }
  }
  
  async getAvailableModels(): Promise<TextModel[]> {
    const models: TextModel[] = [];
    
    // Get Ollama models
    const ollamaModels = await this.ollama.listModels();
    models.push(...ollamaModels.map(m => ({
      id: m.name,
      name: m.name,
      type: 'local',
      source: 'ollama',
      size: m.size,
      parameters: m.parameters
    })));
    
    // Get HuggingFace models
    const hfModels = await this.huggingface.listCachedModels();
    models.push(...hfModels.map(m => ({
      id: m.id,
      name: m.name,
      type: 'local',
      source: 'huggingface',
      size: m.size,
      parameters: m.config.num_parameters
    })));
    
    // Add API models
    models.push(
      { id: 'gemini-pro', name: 'Gemini Pro', type: 'api', source: 'google' },
      { id: 'gpt-4', name: 'GPT-4', type: 'api', source: 'openai' },
      { id: 'claude-3-opus', name: 'Claude 3 Opus', type: 'api', source: 'anthropic' }
    );
    
    return models;
  }
}
```

### Image, Video, and Audio Section Architectures

Each section follows a similar pattern with dedicated backends for local and API-based models:

```typescript
// Image Generation Section
interface ImageGenerationSection {
  simpleMode: SimpleImageInterface;
  advancedMode: WorkflowEditor;
  localBackend: StableDiffusionBackend;
  apiBackend: ImageAPIBackend;
}

// Video Generation Section
interface VideoGenerationSection {
  textToVideo: TextToVideoInterface;
  imageToVideo: ImageToVideoInterface;
  localBackend: VideoModelBackend;
  apiBackend: VideoAPIBackend;
}

// Audio Generation Section
interface AudioGenerationSection {
  textToSpeech: TTSInterface;
  musicGeneration: MusicInterface;
  localBackend: AudioModelBackend;
  apiBackend: AudioAPIBackend;
}
```

### Cross-Modal Workflow Support

```typescript
interface CrossModalWorkflow {
  nodes: CrossModalNode[];
  connections: Connection[];
  
  // Supported cross-modal operations
  textToImage: (text: string) => Promise<Image>;
  imageToVideo: (image: Image) => Promise<Video>;
  textToSpeech: (text: string) => Promise<Audio>;
  imageToText: (image: Image) => Promise<string>;
  videoToFrames: (video: Video) => Promise<Image[]>;
  audioToText: (audio: Audio) => Promise<string>;
}

interface CrossModalNode extends WorkflowNode {
  inputType: 'text' | 'image' | 'video' | 'audio';
  outputType: 'text' | 'image' | 'video' | 'audio';
  conversionLogic: (input: any) => Promise<any>;
}
```
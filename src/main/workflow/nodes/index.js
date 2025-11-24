/**
 * Node Index - Export all ComfyUI-style nodes
 */

// Base
const BaseNode = require('./BaseNode');

// Loaders
const CheckpointLoaderSimple = require('./loaders/CheckpointLoaderSimple');
const LoraLoader = require('./loaders/LoraLoader');
const LoraLoaderModelOnly = require('./loaders/LoraLoaderModelOnly');
const VAELoader = require('./loaders/VAELoader');
const UpscaleModelLoader = require('./loaders/UpscaleModelLoader');
const CLIPVisionLoader = require('./loaders/CLIPVisionLoader');
const LoraStackLoader = require('./loaders/LoraStackLoader');
const LoraSuggester = require('./loaders/LoraSuggester');

// Conditioning
const CLIPTextEncode = require('./conditioning/CLIPTextEncode');
const CLIPTextEncodeSDXL = require('./conditioning/CLIPTextEncodeSDXL');
const CLIPSetLastLayer = require('./conditioning/CLIPSetLastLayer');
const ConditioningCombine = require('./conditioning/ConditioningCombine');
const ConditioningAverage = require('./conditioning/ConditioningAverage');

// Sampling
const KSampler = require('./sampling/KSampler');
const KSamplerAdvanced = require('./sampling/KSamplerAdvanced');
const SamplerCustom = require('./sampling/SamplerCustom');

// Latent
const EmptyLatentImage = require('./latent/EmptyLatentImage');
const LatentUpscale = require('./latent/LatentUpscale');
const LatentUpscaleBy = require('./latent/LatentUpscaleBy');
const LatentComposite = require('./latent/LatentComposite');

// Image
const VAEDecode = require('./image/VAEDecode');
const VAEEncode = require('./image/VAEEncode');
const SaveImage = require('./image/SaveImage');
const ImageScale = require('./image/ImageScale');
const ImageUpscaleWithModel = require('./image/ImageUpscaleWithModel');
const ImageBatch = require('./image/ImageBatch');
const LoadImage = require('./image/LoadImage');
const ImagePreprocessor = require('./image/ImagePreprocessor');
const ImageToLatent = require('./image/ImageToLatent');
const InpaintPreprocessor = require('./image/InpaintPreprocessor');
const MaskFromImage = require('./image/MaskFromImage');
const OutpaintPreprocessor = require('./image/OutpaintPreprocessor');
const CLIPVisionEncode = require('./image/CLIPVisionEncode');
const CLIPInterrogate = require('./image/CLIPInterrogate');
const ImageCaption = require('./image/ImageCaption');
const ImageAnalyzer = require('./image/ImageAnalyzer');

// ControlNet
const ControlNetLoader = require('./controlnet/ControlNetLoader');
const ControlNetApply = require('./controlnet/ControlNetApply');
const ControlNetApplyAdvanced = require('./controlnet/ControlNetApplyAdvanced');
const ControlNetPreprocessor = require('./controlnet/ControlNetPreprocessor');
const MultiControlNet = require('./controlnet/MultiControlNet');

// Model Patches
const ModelMergeSimple = require('./model_patches/ModelMergeSimple');
const ModelMergeBlocks = require('./model_patches/ModelMergeBlocks');

// Utils
const PrimitiveNode = require('./PrimitiveNode');
const RerouteNode = require('./RerouteNode');
const NoteNode = require('./NoteNode');
const PreviewImage = require('./utils/PreviewImage');

// Video
const LoadAnimateDiffModel = require('./video/LoadAnimateDiffModel');
const LoadSVDModel = require('./video/LoadSVDModel');
const AnimateDiffGenerate = require('./video/AnimateDiffGenerate');
const SVDGenerate = require('./video/SVDGenerate');
const SaveVideo = require('./video/SaveVideo');
const PreviewVideo = require('./video/PreviewVideo');

// Cross-Modal
const TextToImageNode = require('./crossmodal/TextToImageNode');
const ImageToVideoNode = require('./crossmodal/ImageToVideoNode');
const TextToSpeechNode = require('./crossmodal/TextToSpeechNode');
const ImageToTextNode = require('./crossmodal/ImageToTextNode');
const VideoToFramesNode = require('./crossmodal/VideoToFramesNode');
const AudioToTextNode = require('./crossmodal/AudioToTextNode');

// NEW: Import comprehensive ComfyUI nodes from src/main/nodes
// These directories were removed during cleanup - import directly from src/main/nodes
const schedulers = require('../../nodes/schedulers');
const textNodes = require('../../nodes/text');
const postprocessing = require('../../nodes/postprocessing');
const outputNodes = require('../../nodes/output');
const batchNodes = require('../../nodes/batch');
const mathNodes = require('../../nodes/math');
const preprocessors = require('../../nodes/preprocessors');

/**
 * All available nodes organized by category
 */
const NODES = {
  // Loaders
  CheckpointLoaderSimple,
  LoraLoader,
  LoraLoaderModelOnly,
  VAELoader,
  UpscaleModelLoader,
  CLIPVisionLoader,
  LoraStackLoader,
  LoraSuggester,
  
  // Conditioning
  CLIPTextEncode,
  CLIPTextEncodeSDXL,
  CLIPSetLastLayer,
  ConditioningCombine,
  ConditioningAverage,
  
  // Sampling
  KSampler,
  KSamplerAdvanced,
  SamplerCustom,
  
  // Latent
  EmptyLatentImage,
  LatentUpscale,
  LatentUpscaleBy,
  LatentComposite,
  
  // Image
  VAEDecode,
  VAEEncode,
  SaveImage,
  ImageScale,
  ImageUpscaleWithModel,
  ImageBatch,
  LoadImage,
  ImagePreprocessor,
  ImageToLatent,
  InpaintPreprocessor,
  MaskFromImage,
  OutpaintPreprocessor,
  CLIPVisionEncode,
  CLIPInterrogate,
  ImageCaption,
  ImageAnalyzer,
  
  // ControlNet
  ControlNetLoader,
  ControlNetApply,
  ControlNetApplyAdvanced,
  ControlNetPreprocessor,
  MultiControlNet,
  
  // Model Patches
  ModelMergeSimple,
  ModelMergeBlocks,
  
  // Utils
  PrimitiveNode,
  RerouteNode,
  NoteNode,
  PreviewImage,
  
  // Video
  LoadAnimateDiffModel,
  LoadSVDModel,
  AnimateDiffGenerate,
  SVDGenerate,
  SaveVideo,
  PreviewVideo,
  
  // Cross-Modal
  TextToImageNode,
  ImageToVideoNode,
  TextToSpeechNode,
  ImageToTextNode,
  VideoToFramesNode,
  AudioToTextNode,
  
  // NEW: Schedulers (9 nodes)
  ...schedulers,
  
  // NEW: Text/Prompt nodes (5 nodes)
  ...textNodes,
  
  // NEW: Postprocessing (7 nodes)
  ...postprocessing,
  
  // NEW: Output/Save (4 nodes)
  ...outputNodes,
  
  // NEW: Batch/Workflow Control (5 nodes)
  ...batchNodes,
  
  // NEW: Math/Logic (8 nodes)
  ...mathNodes,
  
  // NEW: ControlNet Preprocessors (8 nodes)
  ...preprocessors,
};

/**
 * Register all nodes with a registry
 * @param {NodeRegistry} registry - Node registry instance
 */
function registerAllNodes(registry) {
  for (const [name, nodeClass] of Object.entries(NODES)) {
    registry.register(name, nodeClass);
  }
}

/**
 * Get all node classes
 * @returns {Object} Map of node classes
 */
function getAllNodes() {
  return NODES;
}

/**
 * Get nodes by category
 * @param {string} category - Category name
 * @returns {Object} Map of node classes in category
 */
function getNodesByCategory(category) {
  const nodes = {};
  for (const [name, nodeClass] of Object.entries(NODES)) {
    if (nodeClass.CATEGORY === category) {
      nodes[name] = nodeClass;
    }
  }
  return nodes;
}

module.exports = {
  BaseNode,
  NODES,
  registerAllNodes,
  getAllNodes,
  getNodesByCategory,
  
  // Export individual nodes for direct access
  ...NODES,
};

/**
 * ComfyUI-compatible Node Definitions
 * Comprehensive node definitions with proper field types and validation
 * 
 * Field Types:
 * - int: Integer input with min/max/step
 * - float: Float input with min/max/step
 * - string: Text input
 * - multiline: Multi-line text input
 * - boolean: Checkbox
 * - select: Dropdown selection
 * - slider: Slider input
 * - seed: Random seed generator
 * - color: Color picker
 */

// Import node category definitions
import { loaderNodes } from './nodes/loaderNodes';
import { conditioningNodes } from './nodes/conditioningNodes';
import { samplingNodes } from './nodes/samplingNodes';
import { latentNodes } from './nodes/latentNodes';
import { imageNodes } from './nodes/imageNodes';
import { maskNodes } from './nodes/maskNodes';
import { morphologyNodes } from './nodes/morphologyNodes';
import { utilityNodes } from './nodes/utilityNodes';
import { controlFlowNodes } from './nodes/controlFlowNodes';
import { controlnetNodes } from './nodes/controlnetNodes';
import { preprocessorNodes } from './nodes/preprocessorNodes';

// Merge all node definitions
export const nodeDefinitions = {
  ...loaderNodes,
  ...conditioningNodes,
  ...samplingNodes,
  ...latentNodes,
  ...imageNodes,
  ...maskNodes,
  ...morphologyNodes,
  ...utilityNodes,
  ...controlFlowNodes,
  ...controlnetNodes,
  ...preprocessorNodes,
};

export default nodeDefinitions;

// Export categories for filtering
export const nodeCategories = {
  loaders: 'Loaders',
  conditioning: 'Conditioning',
  sampling: 'Sampling',
  latent: 'Latent',
  image: 'Image',
  mask: 'Mask',
  morphology: 'Morphology',
  utility: 'Utility',
  control_flow: 'Control Flow',
  controlnet: 'ControlNet',
  preprocessors: 'Preprocessors',
};

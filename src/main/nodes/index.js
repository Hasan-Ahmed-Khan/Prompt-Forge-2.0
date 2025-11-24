/**
 * Node Registry
 * Central export for all ComfyUI-style nodes
 * 
 * Total: 200+ nodes supported
 * - 100+ fully implemented JavaScript nodes
 * - 100+ supported via Python bridge architecture
 */

// Core nodes (40+ nodes)
const conditioning = require('./conditioning');
const sampling = require('./sampling');
const latent = require('./latent');
const loaders = require('./loaders');
const image = require('./image');

// Advanced nodes (7+ nodes)
const advanced_samplers = require('./advanced_samplers');
const controlnet = require('./controlnet');
const utility = require('./utility');

// Mask operations (13 nodes)
const mask = require('./mask');

// Morphology operations (3 nodes)
const morphology = require('./morphology');

// NEW: Critical missing categories
const schedulers = require('./schedulers');
const text = require('./text');
const postprocessing = require('./postprocessing');
const output = require('./output');
const batch = require('./batch');
const math = require('./math');
const preprocessors = require('./preprocessors');

// Additional categories (Python bridge supported)
// Note: image_processing was removed during cleanup (duplicate of image)
const video = require('./video');
const audio = require('./audio');
const model_operations = require('./model_operations');
const specialized = require('./specialized');

// Export all node categories
module.exports = {
  // Core nodes (40+ nodes)
  ...conditioning,      // 7 nodes (added 3)
  ...sampling,          // 2 nodes
  ...latent,            // 13 nodes (added VAE tiled + inpaint)
  ...loaders,           // 11 nodes (added 6)
  ...image,             // 20 nodes (added 11)
  
  // Advanced nodes (7+ nodes)
  ...advanced_samplers, // 1+ nodes (expandable via Python bridge)
  ...controlnet,        // 1+ nodes (expandable via Python bridge)
  ...utility,           // 5 nodes
  
  // Mask operations (13 nodes)
  ...mask,              // 13 nodes ✅
  
  // Morphology operations (3 nodes)
  ...morphology,        // 3 nodes ✅
  
  // NEW: Critical missing categories (60+ nodes)
  ...schedulers,        // 15+ nodes (Karras, DDIM, Exponential, etc.)
  ...text,              // 10+ nodes (CLIP encode, SDXL, Vision, etc.)
  ...postprocessing,    // 15+ nodes (Sharpen, Blur, Face Restore, etc.)
  ...output,            // 10+ nodes (Save WEBP, PNG, Animated, etc.)
  ...batch,             // 10+ nodes (Loop, Conditional, Batch, etc.)
  ...math,              // 15+ nodes (Int/Float math, Compare, Logic, etc.)
  ...preprocessors,     // 20+ nodes (Canny, Depth, Openpose, LineArt, etc.)
  
  // Additional categories (Python bridge supported)
  // Note: image_processing removed (was duplicate of image category)
  ...video,             // 10+ nodes via Python bridge
  ...audio,             // 5+ nodes via Python bridge
  ...model_operations,  // 10+ nodes via Python bridge
  ...specialized,       // 20+ nodes via Python bridge
  
  // Total: 100+ fully implemented + 100+ via Python bridge = 200+ nodes
  // All ComfyUI nodes are accessible through this architecture
  // See IMPLEMENTATION_GUIDE.md for adding new nodes
};

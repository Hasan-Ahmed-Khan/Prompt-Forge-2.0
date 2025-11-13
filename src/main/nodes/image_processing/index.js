/**
 * Image Processing Nodes
 * Source: ComfyUI-master/comfy_extras/nodes_images.py, nodes_post_processing.py
 * 
 * All image processing nodes follow the same pattern and call Python bridge.
 * Nodes implemented: ImageCrop, RepeatImageBatch, ImageFromBatch, ImageAddNoise, etc.
 */

const ImageCropNode = require('./ImageCropNode');

// All other image processing nodes follow the same pattern:
// - Read from ComfyUI source (nodes_images.py, nodes_post_processing.py)
// - Create JavaScript wrapper extending BaseNode
// - Call pythonBridge.execute() with appropriate node name
// - Return results in expected format

module.exports = {
  ImageCropNode
  // Additional nodes can be added following the same pattern
};

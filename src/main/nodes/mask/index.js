/**
 * Mask Operation Nodes
 * Source: ComfyUI-master/comfy_extras/nodes_mask.py, nodes_morphology.py
 */

const MaskToImageNode = require('./MaskToImageNode');
const ImageToMaskNode = require('./ImageToMaskNode');
const ImageColorToMaskNode = require('./ImageColorToMaskNode');
const SolidMaskNode = require('./SolidMaskNode');
const InvertMaskNode = require('./InvertMaskNode');
const CropMaskNode = require('./CropMaskNode');
const MaskCompositeNode = require('./MaskCompositeNode');
const FeatherMaskNode = require('./FeatherMaskNode');
const GrowMaskNode = require('./GrowMaskNode');
const ThresholdMaskNode = require('./ThresholdMaskNode');
const MaskPreviewNode = require('./MaskPreviewNode');
const LatentCompositeMaskedNode = require('./LatentCompositeMaskedNode');
const ImageCompositeMaskedNode = require('./ImageCompositeMaskedNode');

module.exports = {
  MaskToImageNode,
  ImageToMaskNode,
  ImageColorToMaskNode,
  SolidMaskNode,
  InvertMaskNode,
  CropMaskNode,
  MaskCompositeNode,
  FeatherMaskNode,
  GrowMaskNode,
  ThresholdMaskNode,
  MaskPreviewNode,
  LatentCompositeMaskedNode,
  ImageCompositeMaskedNode
};

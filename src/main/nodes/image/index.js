/**
 * Image Nodes
 * Exports all image-related nodes
 */

const LoadImageNode = require('./LoadImageNode');
const SaveImageNode = require('./SaveImageNode');
const ImageScaleNode = require('./ImageScaleNode');
const ImageScaleByNode = require('./ImageScaleByNode');
const ImageUpscaleWithModelNode = require('./ImageUpscaleWithModelNode');
const ImageBatchNode = require('./ImageBatchNode');
const ImageInvertNode = require('./ImageInvertNode');
const ImagePadForOutpaintNode = require('./ImagePadForOutpaintNode');
const EmptyImageNode = require('./EmptyImageNode');
const PainterNode = require('./PainterNode');
const { ImageCropNode } = require('./ImageCropNode');
const { RepeatImageBatchNode } = require('./RepeatImageBatchNode');
const { ImageFromBatchNode } = require('./ImageFromBatchNode');
const { ImageAddNoiseNode } = require('./ImageAddNoiseNode');
const { ImageStitchNode } = require('./ImageStitchNode');
const { ResizeAndPadImageNode } = require('./ResizeAndPadImageNode');
const { GetImageSizeNode } = require('./GetImageSizeNode');
const { ImageRotateNode } = require('./ImageRotateNode');
const { ImageFlipNode } = require('./ImageFlipNode');
const { ImageScaleToMaxDimensionNode } = require('./ImageScaleToMaxDimensionNode');

module.exports = {
  LoadImageNode,
  SaveImageNode,
  ImageScaleNode,
  ImageScaleByNode,
  ImageUpscaleWithModelNode,
  ImageBatchNode,
  ImageInvertNode,
  ImagePadForOutpaintNode,
  EmptyImageNode,
  PainterNode,
  ImageCropNode,
  RepeatImageBatchNode,
  ImageFromBatchNode,
  ImageAddNoiseNode,
  ImageStitchNode,
  ResizeAndPadImageNode,
  GetImageSizeNode,
  ImageRotateNode,
  ImageFlipNode,
  ImageScaleToMaxDimensionNode
};

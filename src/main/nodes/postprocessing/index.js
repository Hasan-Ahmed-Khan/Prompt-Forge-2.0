/**
 * Postprocessing Nodes
 * Image enhancement and restoration
 */

const ImageSharpenNode = require('./ImageSharpenNode');
const ImageBlurNode = require('./ImageBlurNode');
const FaceRestoreWithModelNode = require('./FaceRestoreWithModelNode');
const LoadFaceRestoreModelNode = require('./LoadFaceRestoreModelNode');
const ImageUpscaleWithModelNode = require('./ImageUpscaleWithModelNode');
const ColorCorrectNode = require('./ColorCorrectNode');
const ImageDenoiseNode = require('./ImageDenoiseNode');

module.exports = {
  ImageSharpenNode,
  ImageBlurNode,
  FaceRestoreWithModelNode,
  LoadFaceRestoreModelNode,
  ImageUpscaleWithModelNode,
  ColorCorrectNode,
  ImageDenoiseNode
};

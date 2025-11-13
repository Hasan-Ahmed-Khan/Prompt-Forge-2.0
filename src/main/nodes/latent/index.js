/**
 * Latent Nodes
 * Exports all latent-related nodes
 */

const EmptyLatentImageNode = require('./EmptyLatentImageNode');
const LatentUpscaleNode = require('./LatentUpscaleNode');
const LatentCompositeNode = require('./LatentCompositeNode');
const VAEDecodeNode = require('./VAEDecodeNode');
const VAEEncodeNode = require('./VAEEncodeNode');
const { LatentUpscaleByNode } = require('./LatentUpscaleByNode');
const { LatentBlendNode } = require('./LatentBlendNode');
const { LatentRotateNode } = require('./LatentRotateNode');
const { LatentFlipNode } = require('./LatentFlipNode');
const { LatentCropNode } = require('./LatentCropNode');
const VAEEncodeTiledNode = require('./VAEEncodeTiledNode');
const VAEDecodeTiledNode = require('./VAEDecodeTiledNode');
const VAEEncodeForInpaintNode = require('./VAEEncodeForInpaintNode');

module.exports = {
  EmptyLatentImageNode,
  LatentUpscaleNode,
  LatentCompositeNode,
  VAEDecodeNode,
  VAEEncodeNode,
  LatentUpscaleByNode,
  LatentBlendNode,
  LatentRotateNode,
  LatentFlipNode,
  LatentCropNode,
  VAEEncodeTiledNode,
  VAEDecodeTiledNode,
  VAEEncodeForInpaintNode
};

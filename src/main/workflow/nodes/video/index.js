/**
 * Video Generation Nodes
 * Export all video-related nodes
 */

const LoadAnimateDiffModel = require('./LoadAnimateDiffModel');
const LoadSVDModel = require('./LoadSVDModel');
const AnimateDiffGenerate = require('./AnimateDiffGenerate');
const SVDGenerate = require('./SVDGenerate');
const SaveVideo = require('./SaveVideo');
const PreviewVideo = require('./PreviewVideo');

module.exports = {
  LoadAnimateDiffModel,
  LoadSVDModel,
  AnimateDiffGenerate,
  SVDGenerate,
  SaveVideo,
  PreviewVideo,
};

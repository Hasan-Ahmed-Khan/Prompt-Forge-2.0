/**
 * Preprocessor Nodes
 * ControlNet preprocessors and image analysis
 */

const CannyEdgePreprocessorNode = require('./CannyEdgePreprocessorNode');
const MidasDepthPreprocessorNode = require('./MidasDepthPreprocessorNode');
const OpenposePreprocessorNode = require('./OpenposePreprocessorNode');
const LineArtPreprocessorNode = require('./LineArtPreprocessorNode');
const HEDPreprocessorNode = require('./HEDPreprocessorNode');
const NormalMapPreprocessorNode = require('./NormalMapPreprocessorNode');
const SegmentationPreprocessorNode = require('./SegmentationPreprocessorNode');
const ScribblePreprocessorNode = require('./ScribblePreprocessorNode');
const LeReSDepthMapPreprocessorNode = require('./LeReSDepthMapPreprocessorNode');

module.exports = {
  CannyEdgePreprocessorNode,
  MidasDepthPreprocessorNode,
  OpenposePreprocessorNode,
  LineArtPreprocessorNode,
  HEDPreprocessorNode,
  NormalMapPreprocessorNode,
  SegmentationPreprocessorNode,
  ScribblePreprocessorNode,
  LeReSDepthMapPreprocessorNode
};

/**
 * Cross-Modal Nodes - Nodes for converting between different content types
 */

const TextToImageNode = require('./TextToImageNode');
const ImageToVideoNode = require('./ImageToVideoNode');
const TextToSpeechNode = require('./TextToSpeechNode');
const ImageToTextNode = require('./ImageToTextNode');
const VideoToFramesNode = require('./VideoToFramesNode');
const AudioToTextNode = require('./AudioToTextNode');

module.exports = {
  TextToImageNode,
  ImageToVideoNode,
  TextToSpeechNode,
  ImageToTextNode,
  VideoToFramesNode,
  AudioToTextNode,
};

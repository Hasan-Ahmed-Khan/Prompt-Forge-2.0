/**
 * Audio Nodes
 * Nodes for audio loading, saving, and manipulation
 */

const LoadAudioNode = require('./LoadAudioNode');
const SaveAudioNode = require('./SaveAudioNode');
const SaveAudioMP3Node = require('./SaveAudioMP3Node');
const SaveAudioOpusNode = require('./SaveAudioOpusNode');
const PreviewAudioNode = require('./PreviewAudioNode');
const EmptyLatentAudioNode = require('./EmptyLatentAudioNode');
const VAEEncodeAudioNode = require('./VAEEncodeAudioNode');
const VAEDecodeAudioNode = require('./VAEDecodeAudioNode');
const TrimAudioDurationNode = require('./TrimAudioDurationNode');
const SplitAudioChannelsNode = require('./SplitAudioChannelsNode');
const AudioConcatNode = require('./AudioConcatNode');
const AudioMergeNode = require('./AudioMergeNode');
const AudioAdjustVolumeNode = require('./AudioAdjustVolumeNode');
const EmptyAudioNode = require('./EmptyAudioNode');
const ConditioningStableAudioNode = require('./ConditioningStableAudioNode');

module.exports = {
  LoadAudioNode,
  SaveAudioNode,
  SaveAudioMP3Node,
  SaveAudioOpusNode,
  PreviewAudioNode,
  EmptyLatentAudioNode,
  VAEEncodeAudioNode,
  VAEDecodeAudioNode,
  TrimAudioDurationNode,
  SplitAudioChannelsNode,
  AudioConcatNode,
  AudioMergeNode,
  AudioAdjustVolumeNode,
  EmptyAudioNode,
  ConditioningStableAudioNode
};

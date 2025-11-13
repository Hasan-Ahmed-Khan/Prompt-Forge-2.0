/**
 * Loader Nodes
 * Exports all loader-related nodes
 */

const CheckpointLoaderNode = require('./CheckpointLoaderNode');
const LoraLoaderNode = require('./LoraLoaderNode');
const VAELoaderNode = require('./VAELoaderNode');
const ControlNetLoaderNode = require('./ControlNetLoaderNode');
const DiffControlNetLoaderNode = require('./DiffControlNetLoaderNode');
const UpscaleModelLoaderNode = require('./UpscaleModelLoaderNode');
const { CLIPLoaderNode } = require('./CLIPLoaderNode');
const { DualCLIPLoaderNode } = require('./DualCLIPLoaderNode');
const { UNETLoaderNode } = require('./UNETLoaderNode');
const { CLIPVisionLoaderNode } = require('./CLIPVisionLoaderNode');
const { StyleModelLoaderNode } = require('./StyleModelLoaderNode');
const { LoraLoaderModelOnlyNode } = require('./LoraLoaderModelOnlyNode');

module.exports = {
  CheckpointLoaderNode,
  LoraLoaderNode,
  VAELoaderNode,
  ControlNetLoaderNode,
  DiffControlNetLoaderNode,
  UpscaleModelLoaderNode,
  CLIPLoaderNode,
  DualCLIPLoaderNode,
  UNETLoaderNode,
  CLIPVisionLoaderNode,
  StyleModelLoaderNode,
  LoraLoaderModelOnlyNode
};

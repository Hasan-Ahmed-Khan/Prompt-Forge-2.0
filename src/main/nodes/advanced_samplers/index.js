/**
 * Advanced Sampler Nodes
 * Source: ComfyUI-master/comfy_extras/nodes_advanced_samplers.py
 * 
 * This module contains advanced sampling nodes with custom schedulers,
 * noise generation, and fine-grained control over the sampling process.
 */

const SamplerCustomNode = require('./SamplerCustomNode');

// TODO: Implement remaining advanced sampler nodes:
// - KSamplerSelect
// - SamplerDPMPP_2M_SDE
// - SamplerDPMPP_SDE
// - SamplerEulerAncestral
// - SamplerLMS
// - BasicScheduler
// - KarrasScheduler
// - ExponentialScheduler
// - PolyexponentialScheduler
// - SDTurboScheduler
// - And more from nodes_advanced_samplers.py

module.exports = {
  SamplerCustomNode
  // Add more nodes here as they are implemented
};

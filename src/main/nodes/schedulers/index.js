/**
 * Scheduler Nodes
 * Controls noise schedules for sampling
 */

const BasicSchedulerNode = require('./BasicSchedulerNode');
const KarrasSchedulerNode = require('./KarrasSchedulerNode');
const ExponentialSchedulerNode = require('./ExponentialSchedulerNode');
const NormalSchedulerNode = require('./NormalSchedulerNode');
const SimpleSchedulerNode = require('./SimpleSchedulerNode');
const DDIMSchedulerNode = require('./DDIMSchedulerNode');
const AlignYourStepsSchedulerNode = require('./AlignYourStepsSchedulerNode');
const DPMSchedulerNode = require('./DPMSchedulerNode');
const SGMUniformSchedulerNode = require('./SGMUniformSchedulerNode');

module.exports = {
  BasicSchedulerNode,
  KarrasSchedulerNode,
  ExponentialSchedulerNode,
  NormalSchedulerNode,
  SimpleSchedulerNode,
  DDIMSchedulerNode,
  AlignYourStepsSchedulerNode,
  DPMSchedulerNode,
  SGMUniformSchedulerNode
};

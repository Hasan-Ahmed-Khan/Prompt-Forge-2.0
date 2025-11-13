const BaseNode = require('../base/BaseNode');

class ConditioningStableAudioNode extends BaseNode {
  static type = 'ConditioningStableAudio';
  static category = 'conditioning';
  static description = 'Add timing parameters for Stable Audio conditioning';

  static inputs = {
    positive: { type: 'CONDITIONING', required: true },
    negative: { type: 'CONDITIONING', required: true },
    seconds_start: {
      type: 'FLOAT',
      default: 0.0,
      min: 0.0,
      max: 1000.0,
      step: 0.1
    },
    seconds_total: {
      type: 'FLOAT',
      default: 47.0,
      min: 0.0,
      max: 1000.0,
      step: 0.1
    }
  };

  static outputs = {
    0: { name: 'positive', type: 'CONDITIONING' },
    1: { name: 'negative', type: 'CONDITIONING' }
  };

  async execute(inputs) {
    const { positive, negative, seconds_start, seconds_total } = inputs;
    
    // Add timing parameters to conditioning
    const positiveWithTiming = {
      ...positive,
      seconds_start: seconds_start,
      seconds_total: seconds_total
    };
    
    const negativeWithTiming = {
      ...negative,
      seconds_start: seconds_start,
      seconds_total: seconds_total
    };
    
    return {
      positive: positiveWithTiming,
      negative: negativeWithTiming
    };
  }
}

module.exports = ConditioningStableAudioNode;

/**
 * Batch Node
 * Creates batches from multiple inputs
 */

class BatchNode {
  static type = 'Batch';
  static category = 'batch';
  
  constructor() {
    this.type = BatchNode.type;
  }

  static getInputs() {
    return {
      required: {
        image1: { type: 'IMAGE' },
        image2: { type: 'IMAGE' }
      }
    };
  }

  static getOutputs() {
    return {
      IMAGE: { type: 'IMAGE' }
    };
  }

  async execute(inputs) {
    const { image1, image2 } = inputs;
    
    // Combine images into a batch
    const batch = {
      batch: [image1, image2],
      batch_size: 2
    };
    
    return { IMAGE: batch };
  }
}

module.exports = BatchNode;

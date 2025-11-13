# Node Fixes Required - Action Plan

This document outlines the specific code changes needed to fix the issues identified in the node review.

---

## 🔴 Priority 1: Critical Fixes (Must Do Immediately)

### Fix 1: Remove Duplicate Nodes from `text/` Folder

**Issue:** Three nodes are duplicated between `text/` and `conditioning/` folders with different implementations.

#### Actions:

**1.1 Delete duplicate files:**
```bash
# Delete these files:
src/main/nodes/text/ConditioningCombineNode.js
src/main/nodes/text/ConditioningAverageNode.js
src/main/nodes/text/CLIPSetLastLayerNode.js
```

**1.2 Update `src/main/nodes/text/index.js`:**
```javascript
/**
 * Text / Prompt Nodes
 * Text encoding and prompt handling
 */

const CLIPTextEncodeSDXLNode = require('./CLIPTextEncodeSDXLNode');
const CLIPVisionEncodeNode = require('./CLIPVisionEncodeNode');

module.exports = {
  CLIPTextEncodeSDXLNode,
  CLIPVisionEncodeNode
};
```

**1.3 Verify no other files import from the deleted nodes**
Run a search for any imports from text/ folder that reference the deleted nodes.

---

### Fix 2: Fix CLIPTextEncodeSDXLNode to Use Python Bridge

**File:** `src/main/nodes/text/CLIPTextEncodeSDXLNode.js`

**Current Issue:** Directly manipulates CLIP object without Python bridge

**Fixed Version:**
```javascript
/**
 * CLIP Text Encode SDXL Node
 * Encodes text using SDXL's dual CLIP encoders
 * Based on ComfyUI's CLIPTextEncodeSDXL
 */

const BaseNode = require('../base/BaseNode');

class CLIPTextEncodeSDXLNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        width: ['INT', { default: 1024, min: 0, max: 8192 }],
        height: ['INT', { default: 1024, min: 0, max: 8192 }],
        crop_w: ['INT', { default: 0, min: 0, max: 8192 }],
        crop_h: ['INT', { default: 0, min: 0, max: 8192 }],
        target_width: ['INT', { default: 1024, min: 0, max: 8192 }],
        target_height: ['INT', { default: 1024, min: 0, max: 8192 }],
        text_g: ['STRING', { multiline: true, dynamicPrompts: true, tooltip: 'Global text prompt for SDXL' }],
        clip: ['CLIP', { tooltip: 'The CLIP model for encoding' }],
        text_l: ['STRING', { multiline: true, dynamicPrompts: true, tooltip: 'Local text prompt for SDXL' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['CONDITIONING'];
  }

  static RETURN_NAMES() {
    return ['conditioning'];
  }

  static FUNCTION() {
    return 'encode';
  }

  static CATEGORY() {
    return 'conditioning/text';
  }

  static DESCRIPTION() {
    return 'Encodes text prompts using SDXL\'s dual CLIP encoders with resolution conditioning.';
  }

  async execute(inputs) {
    const { width, height, crop_w, crop_h, target_width, target_height, text_g, clip, text_l } = inputs;

    if (!clip) {
      throw new Error('CLIP model is required');
    }

    // Call Python bridge to encode with SDXL
    const result = await this.pythonBridge.execute('clip_text_encode_sdxl', {
      clip,
      text_g,
      text_l,
      width,
      height,
      crop_w,
      crop_h,
      target_width,
      target_height
    });

    return { conditioning: result.conditioning };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = CLIPTextEncodeSDXLNode;
```

---

### Fix 3: Fix VAEDecodeTiledNode to Use Python Bridge

**File:** `src/main/nodes/latent/VAEDecodeTiledNode.js`

**Current Issue:** Directly calls VAE methods without Python bridge

**Fixed Version:**
```javascript
/**
 * VAE Decode Tiled Node
 * Decodes latent images using tiled processing for large images
 * Based on ComfyUI's VAEDecodeTiled
 */

const BaseNode = require('../base/BaseNode');

class VAEDecodeTiledNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: ['LATENT', { tooltip: 'The latent images to decode' }],
        vae: ['VAE', { tooltip: 'The VAE model for decoding' }],
        tile_size: ['INT', { default: 512, min: 64, max: 4096, step: 32, tooltip: 'Size of each tile for processing' }],
        overlap: ['INT', { default: 64, min: 0, max: 4096, step: 8, tooltip: 'Overlap between tiles' }],
        temporal_overlap: ['INT', { default: 8, min: 4, max: 4096, step: 4, tooltip: 'Temporal overlap for video' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['image'];
  }

  static FUNCTION() {
    return 'decode';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Decodes latent images using tiled processing to reduce VRAM usage for large images.';
  }

  async execute(inputs) {
    const { samples, vae, tile_size, overlap, temporal_overlap } = inputs;

    if (!samples) {
      throw new Error('Samples are required');
    }

    if (!vae) {
      throw new Error('VAE model is required');
    }

    // Call Python bridge to decode with tiling
    const result = await this.pythonBridge.execute('vae_decode_tiled', {
      samples,
      vae,
      tile_size,
      overlap,
      temporal_overlap
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEDecodeTiledNode;
```

---

### Fix 4: Fix VAEEncodeTiledNode for Consistency

**File:** `src/main/nodes/latent/VAEEncodeTiledNode.js`

**Similar to VAEDecodeTiledNode, ensure it uses Python bridge:**

```javascript
/**
 * VAE Encode Tiled Node
 * Encodes images using tiled processing for large images
 * Based on ComfyUI's VAEEncodeTiled
 */

const BaseNode = require('../base/BaseNode');

class VAEEncodeTiledNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        pixels: ['IMAGE', { tooltip: 'The image to encode' }],
        vae: ['VAE', { tooltip: 'The VAE model for encoding' }],
        tile_size: ['INT', { default: 512, min: 64, max: 4096, step: 32, tooltip: 'Size of each tile' }],
        overlap: ['INT', { default: 64, min: 0, max: 4096, step: 8, tooltip: 'Overlap between tiles' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['LATENT'];
  }

  static RETURN_NAMES() {
    return ['latent'];
  }

  static FUNCTION() {
    return 'encode';
  }

  static CATEGORY() {
    return 'latent';
  }

  static DESCRIPTION() {
    return 'Encodes images into latent space using tiled processing to reduce VRAM usage.';
  }

  async execute(inputs) {
    const { pixels, vae, tile_size, overlap } = inputs;

    if (!pixels) {
      throw new Error('Pixels are required');
    }

    if (!vae) {
      throw new Error('VAE model is required');
    }

    // Call Python bridge to encode with tiling
    const result = await this.pythonBridge.execute('vae_encode_tiled', {
      pixels,
      vae,
      tile_size,
      overlap
    });

    return { latent: result.latent };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = VAEEncodeTiledNode;
```

---

## 🟡 Priority 2: High Priority Fixes

### Fix 5: Add Error Handling to Math Nodes

**File:** `src/main/nodes/math/IntMathNode.js`

**Improved Version:**
```javascript
/**
 * Int Math Node
 * Performs integer math operations
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class IntMathNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        a: ['INT', { default: 0, min: -0xffffffffffffffff, max: 0xffffffffffffffff, tooltip: 'First operand' }],
        b: ['INT', { default: 0, min: -0xffffffffffffffff, max: 0xffffffffffffffff, tooltip: 'Second operand' }],
        operation: [['add', 'subtract', 'multiply', 'divide', 'modulo', 'power'], { default: 'add', tooltip: 'Math operation to perform' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['INT'];
  }

  static RETURN_NAMES() {
    return ['result'];
  }

  static FUNCTION() {
    return 'calculate';
  }

  static CATEGORY() {
    return 'math/integer';
  }

  static DESCRIPTION() {
    return 'Performs basic mathematical operations on integer values.';
  }

  async execute(inputs) {
    const { a, b, operation } = inputs;

    // Validate inputs
    if (typeof a !== 'number' || isNaN(a)) {
      throw new Error('Input "a" must be a valid number');
    }
    if (typeof b !== 'number' || isNaN(b)) {
      throw new Error('Input "b" must be a valid number');
    }

    let result;
    
    switch (operation) {
      case 'add':
        result = a + b;
        break;
      case 'subtract':
        result = a - b;
        break;
      case 'multiply':
        result = a * b;
        break;
      case 'divide':
        if (b === 0) {
          throw new Error('Division by zero is not allowed');
        }
        result = Math.floor(a / b);
        break;
      case 'modulo':
        if (b === 0) {
          throw new Error('Modulo by zero is not allowed');
        }
        result = a % b;
        break;
      case 'power':
        result = Math.pow(a, b);
        if (!isFinite(result)) {
          throw new Error('Power operation resulted in invalid value');
        }
        break;
      default:
        throw new Error(`Unknown operation: ${operation}`);
    }
    
    // Ensure result is an integer
    result = Math.floor(result);
    
    // Check for overflow/underflow
    if (!isFinite(result)) {
      throw new Error('Operation resulted in overflow');
    }
    
    return { result };
  }
}

module.exports = IntMathNode;
```

---

### Fix 6: Add Error Handling to IfNode

**File:** `src/main/nodes/batch/IfNode.js`

**Improved Version:**
```javascript
/**
 * If Node
 * Conditional branching
 * Fully functional - no dependencies
 */

const BaseNode = require('../base/BaseNode');

class IfNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        condition: ['BOOLEAN', { tooltip: 'The condition to evaluate' }],
        if_true: ['*', { tooltip: 'Value to return if condition is true' }],
        if_false: ['*', { tooltip: 'Value to return if condition is false' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['*'];
  }

  static RETURN_NAMES() {
    return ['output'];
  }

  static FUNCTION() {
    return 'branch';
  }

  static CATEGORY() {
    return 'logic/conditional';
  }

  static DESCRIPTION() {
    return 'Returns one of two values based on a boolean condition.';
  }

  async execute(inputs) {
    const { condition, if_true, if_false } = inputs;

    // Validate condition
    if (typeof condition !== 'boolean') {
      throw new Error(`Condition must be a boolean, got: ${typeof condition}`);
    }

    const result = condition ? if_true : if_false;
    return { output: result };
  }
}

module.exports = IfNode;
```

---

### Fix 7: Standardize Scheduler Nodes

**File:** `src/main/nodes/schedulers/KarrasSchedulerNode.js`

**Improved Version:**
```javascript
/**
 * Karras Scheduler Node
 * Implements Karras noise scheduling for high-quality sampling
 * Based on ComfyUI's k_diffusion sampling
 */

const BaseNode = require('../base/BaseNode');

class KarrasSchedulerNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        steps: ['INT', { default: 20, min: 1, max: 10000, tooltip: 'Number of sampling steps' }],
        sigma_max: ['FLOAT', { default: 14.614642, min: 0.0, max: 5000.0, step: 0.01, round: false, tooltip: 'Maximum sigma value' }],
        sigma_min: ['FLOAT', { default: 0.0291675, min: 0.0, max: 5000.0, step: 0.01, round: false, tooltip: 'Minimum sigma value' }],
        rho: ['FLOAT', { default: 7.0, min: 0.0, max: 100.0, step: 0.01, round: false, tooltip: 'Rho parameter for power law distribution' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['SIGMAS'];
  }

  static RETURN_NAMES() {
    return ['sigmas'];
  }

  static FUNCTION() {
    return 'get_sigmas';
  }

  static CATEGORY() {
    return 'sampling/custom_sampling/schedulers';
  }

  static DESCRIPTION() {
    return 'Generates a noise schedule using Karras power law distribution for high-quality sampling.';
  }

  async execute(inputs) {
    const { steps, sigma_max, sigma_min, rho } = inputs;

    // Validate inputs
    if (steps < 1) {
      throw new Error('Steps must be at least 1');
    }
    if (sigma_max <= 0 || sigma_min < 0) {
      throw new Error('Sigma values must be non-negative');
    }
    if (sigma_min >= sigma_max) {
      throw new Error('sigma_min must be less than sigma_max');
    }
    if (rho <= 0) {
      throw new Error('Rho must be positive');
    }

    // Karras scheduling: power law distribution
    const sigmas = [];
    const min_inv_rho = Math.pow(sigma_min, 1.0 / rho);
    const max_inv_rho = Math.pow(sigma_max, 1.0 / rho);
    
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sigma = Math.pow(max_inv_rho + t * (min_inv_rho - max_inv_rho), rho);
      sigmas.push(sigma);
    }
    
    sigmas.push(0.0); // Always end with 0
    
    return { sigmas };
  }
}

module.exports = KarrasSchedulerNode;
```

---

### Fix 8: Standardize MorphologyNode API

**File:** `src/main/nodes/morphology/MorphologyNode.js`

**Improved Version:**
```javascript
/**
 * Morphology Node
 * Performs morphological operations on images
 */

const BaseNode = require('../base/BaseNode');

class MorphologyNode extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        image: ['IMAGE', { tooltip: 'The image to process' }],
        operation: [['erode', 'dilate', 'open', 'close', 'gradient', 'bottom_hat', 'top_hat'], { 
          default: 'erode',
          tooltip: 'The morphological operation to perform' 
        }],
        kernel_size: ['INT', { default: 3, min: 3, max: 999, step: 1, tooltip: 'Size of the morphological kernel' }]
      }
    };
  }

  static RETURN_TYPES() {
    return ['IMAGE'];
  }

  static RETURN_NAMES() {
    return ['image'];
  }

  static FUNCTION() {
    return 'execute';
  }

  static CATEGORY() {
    return 'image/postprocessing';
  }

  static DESCRIPTION() {
    return 'Performs morphological operations (erode, dilate, open, close, etc.) on images.';
  }

  async execute(inputs) {
    const { image, operation, kernel_size } = inputs;

    if (!image) {
      throw new Error('Image is required');
    }

    // Call Python bridge
    const result = await this.pythonBridge.execute('morphology', {
      image,
      operation,
      kernel_size
    });

    return { image: result.image };
  }

  setPythonBridge(bridge) {
    this.pythonBridge = bridge;
  }
}

module.exports = MorphologyNode;
```

---

## 🟢 Priority 3: Medium Priority Improvements

### Fix 9: Add RETURN_NAMES to All Nodes

Add `RETURN_NAMES()` method to all nodes that are missing it. Example for CompareNode:

```javascript
static RETURN_NAMES() {
  return ['result'];
}
```

### Fix 10: Add Comprehensive Descriptions

Add or improve `DESCRIPTION()` for all nodes. Examples:

```javascript
// IntMathNode
static DESCRIPTION() {
  return 'Performs basic mathematical operations (add, subtract, multiply, divide, modulo, power) on integer values.';
}

// CompareNode
static DESCRIPTION() {
  return 'Compares two numeric values using various comparison operators (equal, not equal, less than, etc.).';
}
```

---

## 📋 Testing Checklist

After applying fixes, test each category:

- [ ] **Loaders** - Test checkpoint, LoRA, VAE loading
- [ ] **Conditioning** - Test CLIP encode, combine, average
- [ ] **Sampling** - Test KSampler with new schedulers
- [ ] **Latent** - Test VAE encode/decode (regular and tiled)
- [ ] **Image** - Test load, save, scale operations
- [ ] **Math** - Test all operations including edge cases (div by zero, etc.)
- [ ] **Batch Control** - Test If, Switch, Loop nodes
- [ ] **Preprocessors** - Test Canny, Depth, etc.
- [ ] **Text** - Test SDXL encoding after fix

---

## 🚀 Deployment Steps

1. **Create backup** of current nodes folder
2. **Apply Priority 1 fixes** (critical)
3. **Run tests** for affected nodes
4. **Apply Priority 2 fixes** (high)
5. **Run comprehensive test suite**
6. **Apply Priority 3 fixes** (medium)
7. **Update documentation**
8. **Deploy to production**

---

**Total Estimated Time:** 10-18 hours
**Files to Modify:** ~25 files
**Files to Delete:** 3 files
**New Tests Needed:** 15-20 unit tests


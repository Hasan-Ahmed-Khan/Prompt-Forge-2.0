/**
 * ComfyUI Node Definitions
 * Core nodes ported from ComfyUI for PromptForge
 */

// Node Types
const IO = {
  STRING: 'STRING',
  INT: 'INT',
  FLOAT: 'FLOAT',
  BOOLEAN: 'BOOLEAN',
  IMAGE: 'IMAGE',
  LATENT: 'LATENT',
  CONDITIONING: 'CONDITIONING',
  MODEL: 'MODEL',
  CLIP: 'CLIP',
  VAE: 'VAE',
  CONTROL_NET: 'CONTROL_NET',
  MASK: 'MASK',
  SAMPLER: 'SAMPLER',
  SIGMAS: 'SIGMAS',
};

// ============================================================================
// CONDITIONING NODES
// ============================================================================

class CLIPTextEncode {
  static INPUT_TYPES() {
    return {
      required: {
        text: [IO.STRING, { multiline: true, dynamicPrompts: true }],
        clip: [IO.CLIP, {}]
      }
    };
  }

  static RETURN_TYPES = [IO.CONDITIONING];
  static FUNCTION = 'encode';
  static CATEGORY = 'conditioning';
  static DESCRIPTION = 'Encodes text using CLIP model into conditioning for image generation';

  encode(clip, text) {
    // Implementation would call actual CLIP encoding
    return { conditioning: text };
  }
}

class ConditioningCombine {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_1: [IO.CONDITIONING, {}],
        conditioning_2: [IO.CONDITIONING, {}]
      }
    };
  }

  static RETURN_TYPES = [IO.CONDITIONING];
  static FUNCTION = 'combine';
  static CATEGORY = 'conditioning';

  combine(conditioning_1, conditioning_2) {
    return { conditioning: [conditioning_1, conditioning_2] };
  }
}

class ConditioningAverage {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning_to: [IO.CONDITIONING, {}],
        conditioning_from: [IO.CONDITIONING, {}],
        conditioning_to_strength: [IO.FLOAT, { default: 1.0, min: 0.0, max: 1.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES = [IO.CONDITIONING];
  static FUNCTION = 'addWeighted';
  static CATEGORY = 'conditioning';

  addWeighted(conditioning_to, conditioning_from, conditioning_to_strength) {
    return { conditioning: conditioning_to };
  }
}

class ConditioningSetArea {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: [IO.CONDITIONING, {}],
        width: [IO.INT, { default: 64, min: 64, max: 4096, step: 8 }],
        height: [IO.INT, { default: 64, min: 64, max: 4096, step: 8 }],
        x: [IO.INT, { default: 0, min: 0, max: 4096, step: 8 }],
        y: [IO.INT, { default: 0, min: 0, max: 4096, step: 8 }],
        strength: [IO.FLOAT, { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES = [IO.CONDITIONING];
  static FUNCTION = 'append';
  static CATEGORY = 'conditioning';

  append(conditioning, width, height, x, y, strength) {
    return { conditioning };
  }
}

// ============================================================================
// SAMPLING NODES
// ============================================================================

class KSampler {
  static INPUT_TYPES() {
    return {
      required: {
        model: [IO.MODEL, {}],
        seed: [IO.INT, { default: 0, min: 0, max: 0xffffffffffffffff }],
        steps: [IO.INT, { default: 20, min: 1, max: 10000 }],
        cfg: [IO.FLOAT, { default: 8.0, min: 0.0, max: 100.0, step: 0.1 }],
        sampler_name: [['euler', 'euler_ancestral', 'heun', 'dpm_2', 'dpm_2_ancestral', 
                        'lms', 'dpm_fast', 'dpm_adaptive', 'dpmpp_2s_ancestral', 
                        'dpmpp_sde', 'dpmpp_2m', 'ddim', 'uni_pc'], {}],
        scheduler: [['normal', 'karras', 'exponential', 'sgm_uniform', 'simple', 'ddim_uniform'], {}],
        positive: [IO.CONDITIONING, {}],
        negative: [IO.CONDITIONING, {}],
        latent_image: [IO.LATENT, {}],
        denoise: [IO.FLOAT, { default: 1.0, min: 0.0, max: 1.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'sample';
  static CATEGORY = 'sampling';

  sample(model, seed, steps, cfg, sampler_name, scheduler, positive, negative, latent_image, denoise) {
    return { samples: latent_image };
  }
}

class KSamplerAdvanced {
  static INPUT_TYPES() {
    return {
      required: {
        model: [IO.MODEL, {}],
        add_noise: [['enable', 'disable'], {}],
        noise_seed: [IO.INT, { default: 0, min: 0, max: 0xffffffffffffffff }],
        steps: [IO.INT, { default: 20, min: 1, max: 10000 }],
        cfg: [IO.FLOAT, { default: 8.0, min: 0.0, max: 100.0, step: 0.1 }],
        sampler_name: [['euler', 'euler_ancestral', 'heun', 'dpm_2', 'dpm_2_ancestral'], {}],
        scheduler: [['normal', 'karras', 'exponential'], {}],
        positive: [IO.CONDITIONING, {}],
        negative: [IO.CONDITIONING, {}],
        latent_image: [IO.LATENT, {}],
        start_at_step: [IO.INT, { default: 0, min: 0, max: 10000 }],
        end_at_step: [IO.INT, { default: 10000, min: 0, max: 10000 }],
        return_with_leftover_noise: [['disable', 'enable'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'sample';
  static CATEGORY = 'sampling';

  sample(model, add_noise, noise_seed, steps, cfg, sampler_name, scheduler, 
         positive, negative, latent_image, start_at_step, end_at_step, return_with_leftover_noise) {
    return { samples: latent_image };
  }
}

// ============================================================================
// LATENT NODES
// ============================================================================

class EmptyLatentImage {
  static INPUT_TYPES() {
    return {
      required: {
        width: [IO.INT, { default: 512, min: 16, max: 16384, step: 8 }],
        height: [IO.INT, { default: 512, min: 16, max: 16384, step: 8 }],
        batch_size: [IO.INT, { default: 1, min: 1, max: 4096 }]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'generate';
  static CATEGORY = 'latent';

  generate(width, height, batch_size) {
    return { samples: { width, height, batch_size } };
  }
}

class LatentUpscale {
  static INPUT_TYPES() {
    return {
      required: {
        samples: [IO.LATENT, {}],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'bislerp'], {}],
        width: [IO.INT, { default: 512, min: 0, max: 16384, step: 8 }],
        height: [IO.INT, { default: 512, min: 0, max: 16384, step: 8 }],
        crop: [['disabled', 'center'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'upscale';
  static CATEGORY = 'latent';

  upscale(samples, upscale_method, width, height, crop) {
    return { samples };
  }
}

class LatentComposite {
  static INPUT_TYPES() {
    return {
      required: {
        samples_to: [IO.LATENT, {}],
        samples_from: [IO.LATENT, {}],
        x: [IO.INT, { default: 0, min: 0, max: 16384, step: 8 }],
        y: [IO.INT, { default: 0, min: 0, max: 16384, step: 8 }],
        feather: [IO.INT, { default: 0, min: 0, max: 16384, step: 8 }]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'composite';
  static CATEGORY = 'latent';

  composite(samples_to, samples_from, x, y, feather) {
    return { samples: samples_to };
  }
}

// ============================================================================
// MODEL LOADING NODES
// ============================================================================

class CheckpointLoaderSimple {
  static INPUT_TYPES() {
    return {
      required: {
        ckpt_name: [['model1.safetensors', 'model2.ckpt'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.MODEL, IO.CLIP, IO.VAE];
  static FUNCTION = 'load_checkpoint';
  static CATEGORY = 'loaders';

  load_checkpoint(ckpt_name) {
    return { 
      model: { name: ckpt_name },
      clip: { name: ckpt_name },
      vae: { name: ckpt_name }
    };
  }
}

class LoraLoader {
  static INPUT_TYPES() {
    return {
      required: {
        model: [IO.MODEL, {}],
        clip: [IO.CLIP, {}],
        lora_name: [['lora1.safetensors', 'lora2.safetensors'], {}],
        strength_model: [IO.FLOAT, { default: 1.0, min: -20.0, max: 20.0, step: 0.01 }],
        strength_clip: [IO.FLOAT, { default: 1.0, min: -20.0, max: 20.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES = [IO.MODEL, IO.CLIP];
  static FUNCTION = 'load_lora';
  static CATEGORY = 'loaders';

  load_lora(model, clip, lora_name, strength_model, strength_clip) {
    return { model, clip };
  }
}

class VAELoader {
  static INPUT_TYPES() {
    return {
      required: {
        vae_name: [['vae1.safetensors', 'vae2.pt'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.VAE];
  static FUNCTION = 'load_vae';
  static CATEGORY = 'loaders';

  load_vae(vae_name) {
    return { vae: { name: vae_name } };
  }
}

// ============================================================================
// IMAGE NODES
// ============================================================================

class VAEDecode {
  static INPUT_TYPES() {
    return {
      required: {
        samples: [IO.LATENT, {}],
        vae: [IO.VAE, {}]
      }
    };
  }

  static RETURN_TYPES = [IO.IMAGE];
  static FUNCTION = 'decode';
  static CATEGORY = 'latent';

  decode(samples, vae) {
    return { image: samples };
  }
}

class VAEEncode {
  static INPUT_TYPES() {
    return {
      required: {
        pixels: [IO.IMAGE, {}],
        vae: [IO.VAE, {}]
      }
    };
  }

  static RETURN_TYPES = [IO.LATENT];
  static FUNCTION = 'encode';
  static CATEGORY = 'latent';

  encode(pixels, vae) {
    return { samples: pixels };
  }
}

class LoadImage {
  static INPUT_TYPES() {
    return {
      required: {
        image: [['image1.png', 'image2.jpg'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.IMAGE, IO.MASK];
  static FUNCTION = 'load_image';
  static CATEGORY = 'image';

  load_image(image) {
    return { 
      image: { path: image },
      mask: { path: image }
    };
  }
}

class SaveImage {
  static INPUT_TYPES() {
    return {
      required: {
        images: [IO.IMAGE, {}]
      },
      hidden: {
        prompt: 'PROMPT',
        extra_pnginfo: 'EXTRA_PNGINFO'
      }
    };
  }

  static RETURN_TYPES = [];
  static OUTPUT_NODE = true;
  static FUNCTION = 'save_images';
  static CATEGORY = 'image';

  save_images(images, filename_prefix = 'ComfyUI', prompt = null, extra_pnginfo = null) {
    return {};
  }
}

class ImageScale {
  static INPUT_TYPES() {
    return {
      required: {
        image: [IO.IMAGE, {}],
        upscale_method: [['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos'], {}],
        width: [IO.INT, { default: 512, min: 0, max: 16384, step: 1 }],
        height: [IO.INT, { default: 512, min: 0, max: 16384, step: 1 }],
        crop: [['disabled', 'center'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.IMAGE];
  static FUNCTION = 'upscale';
  static CATEGORY = 'image/upscaling';

  upscale(image, upscale_method, width, height, crop) {
    return { image };
  }
}

// ============================================================================
// CONTROLNET NODES
// ============================================================================

class ControlNetLoader {
  static INPUT_TYPES() {
    return {
      required: {
        control_net_name: [['control_v11p_sd15_canny.pth'], {}]
      }
    };
  }

  static RETURN_TYPES = [IO.CONTROL_NET];
  static FUNCTION = 'load_controlnet';
  static CATEGORY = 'loaders';

  load_controlnet(control_net_name) {
    return { control_net: { name: control_net_name } };
  }
}

class ControlNetApply {
  static INPUT_TYPES() {
    return {
      required: {
        conditioning: [IO.CONDITIONING, {}],
        control_net: [IO.CONTROL_NET, {}],
        image: [IO.IMAGE, {}],
        strength: [IO.FLOAT, { default: 1.0, min: 0.0, max: 10.0, step: 0.01 }]
      }
    };
  }

  static RETURN_TYPES = [IO.CONDITIONING];
  static FUNCTION = 'apply_controlnet';
  static CATEGORY = 'conditioning';

  apply_controlnet(conditioning, control_net, image, strength) {
    return { conditioning };
  }
}

// ============================================================================
// UPSCALING NODES
// ============================================================================

class UpscaleModelLoader {
  static INPUT_TYPES() {
    return {
      required: {
        model_name: [['RealESRGAN_x4plus.pth', '4x-UltraSharp.pth'], {}]
      }
    };
  }

  static RETURN_TYPES = ['UPSCALE_MODEL'];
  static FUNCTION = 'load_model';
  static CATEGORY = 'loaders';

  load_model(model_name) {
    return { upscale_model: { name: model_name } };
  }
}

class ImageUpscaleWithModel {
  static INPUT_TYPES() {
    return {
      required: {
        upscale_model: ['UPSCALE_MODEL', {}],
        image: [IO.IMAGE, {}]
      }
    };
  }

  static RETURN_TYPES = [IO.IMAGE];
  static FUNCTION = 'upscale';
  static CATEGORY = 'image/upscaling';

  upscale(upscale_model, image) {
    return { image };
  }
}

// Export all nodes
module.exports = {
  IO,
  // Conditioning
  CLIPTextEncode,
  ConditioningCombine,
  ConditioningAverage,
  ConditioningSetArea,
  // Sampling
  KSampler,
  KSamplerAdvanced,
  // Latent
  EmptyLatentImage,
  LatentUpscale,
  LatentComposite,
  // Loaders
  CheckpointLoaderSimple,
  LoraLoader,
  VAELoader,
  ControlNetLoader,
  UpscaleModelLoader,
  // Image
  VAEDecode,
  VAEEncode,
  LoadImage,
  SaveImage,
  ImageScale,
  ImageUpscaleWithModel,
  // ControlNet
  ControlNetApply,
};

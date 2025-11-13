/**
 * Image Node Definitions
 * Nodes for image processing and manipulation
 */

export const imageNodes = {
  LoadImage: {
    name: 'Load Image',
    category: 'image',
    color: '#1976d2',
    description: 'Load an image from disk',
    inputs: [],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
      { id: 'mask', name: 'MASK', type: 'MASK' },
    ],
    properties: [
      { id: 'image', name: 'Image', type: 'file', value: '' },
    ],
  },

  SaveImage: {
    name: 'Save Image',
    category: 'image',
    color: '#1976d2',
    description: 'Save image to disk',
    inputs: [{ id: 'images', name: 'images', type: 'IMAGE' }],
    outputs: [],
    properties: [
      { id: 'filename_prefix', name: 'Filename Prefix', type: 'string', value: 'ComfyUI' },
    ],
  },

  PreviewImage: {
    name: 'Preview Image',
    category: 'image',
    color: '#1976d2',
    description: 'Preview image in UI',
    inputs: [{ id: 'images', name: 'images', type: 'IMAGE' }],
    outputs: [],
    properties: [],
  },

  ImageScale: {
    name: 'Image Scale',
    category: 'image',
    color: '#1976d2',
    description: 'Scale image to specific dimensions',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'upscale_method', name: 'Upscale Method', type: 'select', value: 'nearest-exact', options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos'] },
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 1, max: 8192 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 1, max: 8192 },
      { id: 'crop', name: 'Crop', type: 'select', value: 'disabled', options: ['disabled', 'center'] },
    ],
  },

  ImageScaleBy: {
    name: 'Image Scale By',
    category: 'image',
    color: '#1976d2',
    description: 'Scale image by factor',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'upscale_method', name: 'Upscale Method', type: 'select', value: 'nearest-exact', options: ['nearest-exact', 'bilinear', 'area', 'bicubic', 'lanczos'] },
      { id: 'scale_by', name: 'Scale By', type: 'float', value: 1.0, min: 0.01, max: 8.0, step: 0.01 },
    ],
  },

  ImageScaleToMaxDimension: {
    name: 'Image Scale To Max Dimension',
    category: 'image',
    color: '#1976d2',
    description: 'Scale image to maximum dimension',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'upscale_method', name: 'Upscale Method', type: 'select', value: 'area', options: ['area', 'lanczos', 'bilinear', 'nearest-exact', 'bicubic'] },
      { id: 'largest_size', name: 'Largest Size', type: 'int', value: 512, min: 0, max: 8192, step: 1 },
    ],
  },

  ImageUpscaleWithModel: {
    name: 'Image Upscale With Model',
    category: 'image',
    color: '#1976d2',
    description: 'Upscale image using AI model',
    inputs: [
      { id: 'upscale_model', name: 'upscale_model', type: 'UPSCALE_MODEL' },
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },

  ImageBatch: {
    name: 'Image Batch',
    category: 'image',
    color: '#1976d2',
    description: 'Batch multiple images',
    inputs: [
      { id: 'image1', name: 'image1', type: 'IMAGE' },
      { id: 'image2', name: 'image2', type: 'IMAGE' },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },

  ImageInvert: {
    name: 'Image Invert',
    category: 'image',
    color: '#1976d2',
    description: 'Invert image colors',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [],
  },

  ImagePadForOutpaint: {
    name: 'Image Pad For Outpaint',
    category: 'image',
    color: '#1976d2',
    description: 'Pad image for outpainting',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
      { id: 'mask', name: 'MASK', type: 'MASK' },
    ],
    properties: [
      { id: 'left', name: 'Left', type: 'int', value: 0, min: 0, max: 8192 },
      { id: 'top', name: 'Top', type: 'int', value: 0, min: 0, max: 8192 },
      { id: 'right', name: 'Right', type: 'int', value: 0, min: 0, max: 8192 },
      { id: 'bottom', name: 'Bottom', type: 'int', value: 0, min: 0, max: 8192 },
      { id: 'feathering', name: 'Feathering', type: 'int', value: 40, min: 0, max: 8192 },
    ],
  },

  EmptyImage: {
    name: 'Empty Image',
    category: 'image',
    color: '#1976d2',
    description: 'Create an empty image',
    inputs: [],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 1, max: 8192 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 1, max: 8192 },
      { id: 'batch_size', name: 'Batch Size', type: 'int', value: 1, min: 1, max: 64 },
      { id: 'color', name: 'Color', type: 'color', value: '#000000' },
    ],
  },

  ImageCrop: {
    name: 'Image Crop',
    category: 'image',
    color: '#1976d2',
    description: 'Crop image',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'width', name: 'Width', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'height', name: 'Height', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'x', name: 'X', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
      { id: 'y', name: 'Y', type: 'int', value: 0, min: 0, max: 8192, step: 1 },
    ],
  },

  RepeatImageBatch: {
    name: 'Repeat Image Batch',
    category: 'image',
    color: '#1976d2',
    description: 'Repeat image in batch',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'amount', name: 'Amount', type: 'int', value: 1, min: 1, max: 4096 },
    ],
  },

  ImageFromBatch: {
    name: 'Image From Batch',
    category: 'image',
    color: '#1976d2',
    description: 'Extract image from batch',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'batch_index', name: 'Batch Index', type: 'int', value: 0, min: 0, max: 4095 },
      { id: 'length', name: 'Length', type: 'int', value: 1, min: 1, max: 4096 },
    ],
  },

  ImageAddNoise: {
    name: 'Image Add Noise',
    category: 'image',
    color: '#1976d2',
    description: 'Add noise to image',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'seed', name: 'Seed', type: 'seed', value: 0 },
      { id: 'strength', name: 'Strength', type: 'float', value: 0.5, min: 0.0, max: 1.0, step: 0.01 },
    ],
  },

  ImageStitch: {
    name: 'Image Stitch',
    category: 'image',
    color: '#1976d2',
    description: 'Stitch two images together',
    inputs: [
      { id: 'image1', name: 'image1', type: 'IMAGE' },
      { id: 'image2', name: 'image2', type: 'IMAGE', optional: true },
    ],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'direction', name: 'Direction', type: 'select', value: 'right', options: ['right', 'down', 'left', 'up'] },
      { id: 'match_image_size', name: 'Match Image Size', type: 'boolean', value: true },
      { id: 'spacing_width', name: 'Spacing Width', type: 'int', value: 0, min: 0, max: 1024, step: 2 },
      { id: 'spacing_color', name: 'Spacing Color', type: 'select', value: 'white', options: ['white', 'black', 'red', 'green', 'blue'] },
    ],
  },

  ResizeAndPadImage: {
    name: 'Resize And Pad Image',
    category: 'image',
    color: '#1976d2',
    description: 'Resize and pad image',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'target_width', name: 'Target Width', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'target_height', name: 'Target Height', type: 'int', value: 512, min: 1, max: 8192, step: 1 },
      { id: 'padding_color', name: 'Padding Color', type: 'select', value: 'white', options: ['white', 'black'] },
      { id: 'interpolation', name: 'Interpolation', type: 'select', value: 'lanczos', options: ['area', 'bicubic', 'nearest-exact', 'bilinear', 'lanczos'] },
    ],
  },

  GetImageSize: {
    name: 'Get Image Size',
    category: 'image',
    color: '#1976d2',
    description: 'Get image dimensions',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [
      { id: 'width', name: 'WIDTH', type: 'INT' },
      { id: 'height', name: 'HEIGHT', type: 'INT' },
      { id: 'batch_size', name: 'BATCH_SIZE', type: 'INT' },
    ],
    properties: [],
  },

  ImageRotate: {
    name: 'Image Rotate',
    category: 'image',
    color: '#1976d2',
    description: 'Rotate image',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'rotation', name: 'Rotation', type: 'select', value: 'none', options: ['none', '90 degrees', '180 degrees', '270 degrees'] },
    ],
  },

  ImageFlip: {
    name: 'Image Flip',
    category: 'image',
    color: '#1976d2',
    description: 'Flip image',
    inputs: [{ id: 'image', name: 'image', type: 'IMAGE' }],
    outputs: [{ id: 'image', name: 'IMAGE', type: 'IMAGE' }],
    properties: [
      { id: 'flip_method', name: 'Flip Method', type: 'select', value: 'x-axis: vertically', options: ['x-axis: vertically', 'y-axis: horizontally'] },
    ],
  },

  PainterNode: {
    name: 'Painter',
    category: 'image',
    color: '#1976d2',
    description: 'Interactive painting and masking tool',
    inputs: [
      { id: 'image', name: 'image', type: 'IMAGE' },
    ],
    outputs: [
      { id: 'image', name: 'IMAGE', type: 'IMAGE' },
      { id: 'mask', name: 'MASK', type: 'MASK' },
    ],
    properties: [],
  },
};

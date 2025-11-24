/**
 * AI Workflow Generator Service
 * Uses LLM to generate ComfyUI workflows from user prompts
 */

const axios = require('axios');

class AIWorkflowGeneratorService {
  constructor(scraperService) {
    this.scraperService = scraperService;
    this.llmConfig = {
      provider: 'local', // 'local', 'gemini', 'openai', 'anthropic'
      localUrl: 'http://localhost:11434/api/generate', // Ollama default
      apiKey: null,
      model: 'llama2', // Default model
    };

    this.systemPrompt = this.buildSystemPrompt();
  }

  /**
   * Build comprehensive system prompt for LLM
   */
  buildSystemPrompt() {
    return `You are an expert ComfyUI workflow generator. Your task is to generate complete, valid ComfyUI workflow JSON based on user requests.

AVAILABLE NODES:
- CheckpointLoaderSimple: Load diffusion models
- CLIPTextEncode: Encode text prompts
- KSampler: Generate images from latents
- VAEDecode: Decode latents to images
- VAEEncode: Encode images to latents
- EmptyLatentImage: Create empty latent
- SaveImage: Save generated images
- LoadImage: Load input images
- ControlNetLoader: Load ControlNet models
- ControlNetApply: Apply ControlNet
- LoraLoader: Load and apply LoRA
- ImageScale: Scale images
- ImageUpscaleWithModel: Upscale with model
- UNETLoader: Load UNET models
- DualCLIPLoader: Load dual CLIP models

WORKFLOW STRUCTURE:
{
  "last_node_id": <highest_node_id>,
  "last_link_id": <highest_link_id>,
  "nodes": [
    {
      "id": <number>,
      "type": "<node_type>",
      "pos": [x, y],
      "size": {"0": width, "1": height},
      "flags": {},
      "order": <execution_order>,
      "mode": 0,
      "inputs": [{"name": "<input_name>", "type": "<TYPE>", "link": <link_id>}],
      "outputs": [{"name": "<output_name>", "type": "<TYPE>", "links": [<link_ids>], "slot_index": 0}],
      "properties": {"Node name for S&R": "<node_type>"},
      "widgets_values": [<values>]
    }
  ],
  "links": [
    [<link_id>, <source_node_id>, <source_slot>, <target_node_id>, <target_slot>, "<TYPE>"]
  ],
  "groups": [],
  "config": {},
  "extra": {"ds": {"scale": 1, "offset": [0, 0]}},
  "version": 0.4
}

COMMON WORKFLOWS:

1. TEXT TO IMAGE (Basic):
- CheckpointLoaderSimple → MODEL, CLIP, VAE
- CLIPTextEncode (positive) → CONDITIONING
- CLIPTextEncode (negative) → CONDITIONING
- EmptyLatentImage → LATENT
- KSampler (model, positive, negative, latent) → LATENT
- VAEDecode (latent, vae) → IMAGE
- SaveImage (image)

2. IMAGE TO IMAGE:
- CheckpointLoaderSimple → MODEL, CLIP, VAE
- LoadImage → IMAGE
- VAEEncode (image, vae) → LATENT
- CLIPTextEncode (positive) → CONDITIONING
- CLIPTextEncode (negative) → CONDITIONING
- KSampler (model, positive, negative, latent) → LATENT
- VAEDecode (latent, vae) → IMAGE
- SaveImage (image)

3. CONTROLNET:
- CheckpointLoaderSimple → MODEL, CLIP, VAE
- ControlNetLoader → CONTROL_NET
- LoadImage (control image) → IMAGE
- ControlNetApply (conditioning, control_net, image) → CONDITIONING
- CLIPTextEncode → CONDITIONING
- EmptyLatentImage → LATENT
- KSampler → LATENT
- VAEDecode → IMAGE
- SaveImage

MODEL RECOMMENDATIONS:
- Photorealistic: sd_xl_base_1.0.safetensors, realisticVision
- Anime/Illustration: anything-v5, counterfeit-v3
- Artistic: dreamshaper, deliberate
- SDXL: sd_xl_base_1.0.safetensors
- SD 1.5: v1-5-pruned-emaonly.safetensors

RESPONSE FORMAT:
{
  "workflow": <complete_workflow_json>,
  "model": {
    "name": "<model_name>",
    "type": "checkpoint",
    "reason": "<why_this_model>"
  },
  "explanation": "<brief_explanation>"
}

RULES:
1. Always generate valid, complete workflow JSON
2. Use sequential node IDs starting from 1
3. Use sequential link IDs starting from 1
4. Ensure all connections are valid (matching types)
5. Include proper widget_values for each node
6. Recommend the most suitable model for the use case
7. Keep workflows simple and efficient
8. Position nodes logically (left to right flow)

Now, generate a workflow based on the user's request.`;
  }

  /**
   * Configure LLM provider
   */
  configure(config) {
    this.llmConfig = { ...this.llmConfig, ...config };
    console.log('AI Workflow Generator configured:', this.llmConfig.provider);
  }

  /**
   * Generate workflow from user prompt
   */
  async generateWorkflow(userPrompt, options = {}) {
    try {
      console.log('Generating workflow for prompt:', userPrompt);

      // Get available workflows and models for context
      const availableWorkflows = this.scraperService.getCachedData().workflows;
      const availableModels = this.scraperService.getCachedData().models;

      // Build context
      const context = this.buildContext(availableWorkflows, availableModels);

      // Generate workflow using LLM
      const response = await this.callLLM(userPrompt, context, options);

      // Parse and validate response
      const result = this.parseResponse(response);

      console.log('Workflow generated successfully');
      return result;
    } catch (error) {
      console.error('Failed to generate workflow:', error);
      throw error;
    }
  }

  /**
   * Build context from available workflows and models
   */
  buildContext(workflows, models) {
    const context = {
      availableWorkflows: workflows.slice(0, 10).map(w => ({
        name: w.name,
        description: w.description,
        tags: w.tags,
      })),
      availableModels: models.slice(0, 20).map(m => ({
        name: m.name,
        type: m.type,
        useCase: m.useCase,
      })),
    };

    return `\n\nAVAILABLE CONTEXT:\n${JSON.stringify(context, null, 2)}`;
  }

  /**
   * Call LLM based on configured provider
   */
  async callLLM(userPrompt, context, options) {
    const fullPrompt = `${this.systemPrompt}${context}\n\nUSER REQUEST: ${userPrompt}\n\nGenerate the workflow JSON:`;

    switch (this.llmConfig.provider) {
      case 'local':
        return await this.callLocalLLM(fullPrompt, options);
      case 'gemini':
        return await this.callGemini(fullPrompt, options);
      case 'openai':
        return await this.callOpenAI(fullPrompt, options);
      case 'anthropic':
        return await this.callAnthropic(fullPrompt, options);
      default:
        throw new Error(`Unknown LLM provider: ${this.llmConfig.provider}`);
    }
  }

  /**
   * Call local LLM (Ollama)
   */
  async callLocalLLM(prompt, options) {
    try {
      const response = await axios.post(this.llmConfig.localUrl, {
        model: this.llmConfig.model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: options.temperature || 0.7,
          top_p: options.top_p || 0.9,
        },
      });

      return response.data.response;
    } catch (error) {
      console.error('Local LLM call failed:', error);
      throw new Error('Failed to connect to local LLM. Is Ollama running?');
    }
  }

  /**
   * Call Google Gemini API
   */
  async callGemini(prompt, options) {
    try {
      const model = this.llmConfig.model || 'gemini-3-flash-preview';
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.llmConfig.apiKey}`,
        {
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: options.temperature || 0.7,
            topP: options.top_p || 0.9,
            maxOutputTokens: 8192,
          },
        }
      );

      return response.data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Gemini API call failed:', error);
      throw new Error('Failed to call Gemini API. Check your API key.');
    }
  }

  /**
   * Call OpenAI API
   */
  async callOpenAI(prompt, options) {
    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: this.llmConfig.model || 'gpt-4o',
          messages: [
            { role: 'system', content: this.systemPrompt },
            { role: 'user', content: prompt }
          ],
          temperature: options.temperature || 0.7,
          max_tokens: 8192,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.llmConfig.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('OpenAI API call failed:', error);
      throw new Error('Failed to call OpenAI API. Check your API key.');
    }
  }

  /**
   * Call Anthropic Claude API
   */
  async callAnthropic(prompt, options) {
    try {
      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: this.llmConfig.model || 'claude-3-5-sonnet-20241022',
          max_tokens: 8192,
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: options.temperature || 0.7,
        },
        {
          headers: {
            'x-api-key': this.llmConfig.apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.content[0].text;
    } catch (error) {
      console.error('Anthropic API call failed:', error);
      throw new Error('Failed to call Anthropic API. Check your API key.');
    }
  }

  /**
   * Parse LLM response
   */
  parseResponse(response) {
    try {
      // Extract JSON from response (handle markdown code blocks)
      let jsonStr = response;

      // Remove markdown code blocks if present
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) ||
        response.match(/```\n([\s\S]*?)\n```/) ||
        response.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        jsonStr = jsonMatch[1] || jsonMatch[0];
      }

      const result = JSON.parse(jsonStr);

      // Validate structure
      if (!result.workflow || !result.model) {
        throw new Error('Invalid response structure');
      }

      return result;
    } catch (error) {
      console.error('Failed to parse LLM response:', error);
      throw new Error('Failed to parse workflow from LLM response');
    }
  }

  /**
   * Get available LLM providers
   */
  getAvailableProviders() {
    return [
      { id: 'local', name: 'Local (Ollama)', requiresApiKey: false },
      { id: 'gemini', name: 'Google Gemini', requiresApiKey: true },
      { id: 'openai', name: 'OpenAI GPT', requiresApiKey: true },
      { id: 'anthropic', name: 'Anthropic Claude', requiresApiKey: true },
    ];
  }
}

module.exports = AIWorkflowGeneratorService;

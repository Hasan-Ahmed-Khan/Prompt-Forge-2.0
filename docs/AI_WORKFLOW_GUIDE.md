# AI Workflow Generation - Quick Guide

## Overview
Generate ComfyUI workflows using natural language in the chat interface.

## How to Use

### 1. Enable Workflow Mode
- Open chat interface
- Click "Enable Workflow Generation Mode"
- Purple/blue gradient indicates active mode

### 2. Select Your Model
Choose from:
- **Local**: Ollama (llama2, mistral, etc.)
- **Google**: Gemini 2.5 Flash
- **OpenAI**: GPT-4o Mini, GPT-5 Instant
- **Anthropic**: Claude 3.5 Haiku

### 3. Enter Your Prompt
Example: "Create a photorealistic portrait with dramatic lighting"

### 4. Get Your Workflow
- AI generates complete workflow JSON
- AI recommends best model
- Click "Use Workflow" to load into editor

## System Prompt
The system prompt guides AI workflow generation. You can:
- View current prompt
- Edit to customize behavior
- Save changes

## Features
- Natural language workflow creation
- Automatic model recommendations
- Web scraping for workflows/models
- Customizable system prompts
- Multi-provider LLM support

## Example Prompts
- "Generate anime character art"
- "Upscale image 4x with face restoration"
- "Apply ControlNet for pose detection"
- "Create landscape painting in Bob Ross style"

## Configuration
Set API keys in Advanced Configuration:
- Gemini: Google AI Studio
- OpenAI: OpenAI Platform
- Anthropic: Anthropic Console

For local LLM, ensure Ollama is running.

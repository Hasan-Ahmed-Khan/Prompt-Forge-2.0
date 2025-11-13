# Local LLM Integration Module

This module provides comprehensive local LLM integration supporting both Ollama and HuggingFace backends with a unified abstraction layer.

## Components

### OllamaClient
Complete Ollama API client with full feature support including model management, streaming generation, chat, and embeddings.

```javascript
const { OllamaClient } = require('./llm');

const client = new OllamaClient({
  baseUrl: 'http://localhost:11434',
  timeout: 60000
});

await client.initialize();
const models = await client.listModels();
```

### HuggingFaceClient
HuggingFace Hub integration with model browsing, downloading, caching, and local inference via Transformers.

```javascript
const { HuggingFaceClient } = require('./llm');

const client = new HuggingFaceClient({
  apiToken: process.env.HUGGINGFACE_TOKEN,
  cacheDir: '/path/to/cache'
});

await client.initialize();
const models = await client.searchModels('llama');
```

### LocalLLMBackend
Unified abstraction layer that automatically selects the appropriate backend (Ollama or HuggingFace) based on model name format.

```javascript
const { LocalLLMBackend } = require('./llm');

const backend = new LocalLLMBackend();
await backend.initialize();

// Automatic backend selection
await backend.generate('llama3.2:3b', 'Hello!'); // Uses Ollama
await backend.generate('meta-llama/Llama-2-7b-hf', 'Hello!'); // Uses HuggingFace
```

### LLMService
High-level service that integrates with the existing application, providing prompt classification, enhancement, and unified LLM access.

```javascript
const { LLMService } = require('./llm');

const service = new LLMService();
await service.initialize();

// Classify prompts
const classification = await service.classifyPrompt('anime girl with sword');

// Enhance prompts
const enhanced = await service.enhancePrompt('simple portrait', 'realistic');

// Direct backend access
const backend = service.getBackend();
```

## Features

### Model Management
- List available models across backends
- Download models with progress tracking
- Load/unload models for memory management
- Automatic model caching

### Text Generation
- Non-streaming generation
- Streaming generation with token callbacks
- Chat with conversation context
- Parameter control (temperature, top-p, top-k, max tokens)

### Resource Management
- VRAM monitoring
- Automatic model unloading
- Memory usage tracking
- Resource statistics

### Conversation Management
- Per-conversation context tracking
- Automatic context trimming
- Message history preservation
- Support for chat and completion formats

## Usage Examples

### Basic Generation
```javascript
const { LLMService } = require('./llm');

const service = new LLMService();
await service.initialize();

const result = await service.getBackend().generate(
  'llama3.2:3b',
  'Write a haiku about coding',
  { temperature: 0.7, max_tokens: 100 }
);

console.log(result.text);
```

### Streaming Generation
```javascript
await service.generateStream(
  'llama3.2:3b',
  'Write a story',
  { temperature: 0.8 },
  (data) => {
    process.stdout.write(data.token);
  }
);
```

### Chat with Context
```javascript
const conversationId = 'user-123';

// First message
await service.chat(
  conversationId,
  'llama3.2:3b',
  [{ role: 'user', content: 'What is AI?' }],
  {},
  (data) => console.log(data.token)
);

// Follow-up (context preserved)
await service.chat(
  conversationId,
  'llama3.2:3b',
  [{ role: 'user', content: 'Can you explain more?' }],
  {},
  (data) => console.log(data.token)
);
```

### Model Download
```javascript
await service.downloadModel(
  'llama3.2:3b',
  { backend: 'ollama' },
  (progress) => {
    console.log(`Progress: ${progress.progress}%`);
  }
);
```

## Configuration

### Environment Variables
```bash
HUGGINGFACE_TOKEN=your_token_here  # Optional, for private models
PYTHON_PATH=python                  # Optional, if Python not in PATH
```

### Service Options
```javascript
const service = new LLMService({
  ollamaUrl: 'http://localhost:11434',
  timeout: 60000,
  fallbackToRules: true,
  huggingFaceToken: process.env.HUGGINGFACE_TOKEN,
  cacheDir: '/path/to/cache',
  pythonPath: 'python',
  maxContextLength: 4096,
  autoUnloadTimeout: 300000,
  vramThreshold: 0.9
});
```

## Requirements

### npm Packages
- axios (already installed)
- uuid (already installed)

### Python (for HuggingFace)
```bash
pip install transformers torch huggingface_hub
```

### External Services
- Ollama (optional): https://ollama.ai
- HuggingFace Hub (optional): https://huggingface.co

## Events

All components extend EventEmitter and emit the following events:

### OllamaClient
- `token` - Emitted for each generated token
- `chat-token` - Emitted for chat tokens
- `pull-progress` - Emitted during downloads

### HuggingFaceClient
- `download-progress` - Emitted during downloads

### LocalLLMBackend
- `token` - Forwarded token events
- `chat-token` - Forwarded chat token events
- `download-progress` - Forwarded download events
- `model-loaded` - Emitted when model loads
- `model-unloaded` - Emitted when model unloads
- `model-downloaded` - Emitted when download completes
- `conversation-cleared` - Emitted when conversation cleared
- `resource-stats` - Emitted during resource monitoring

## Testing

Run tests with:
```bash
npx vitest --config vitest.backend-only.config.js --run
```

Test coverage: 34 tests, all passing

## Architecture

```
LLMService (High-level API)
    ↓
LocalLLMBackend (Unified abstraction)
    ↓
    ├── OllamaClient (Ollama integration)
    └── HuggingFaceClient (HuggingFace integration)
```

## Backend Selection

The unified backend automatically selects the appropriate backend based on model name format:

- `model:tag` format → Ollama (e.g., `llama3.2:3b`)
- `org/model` format → HuggingFace (e.g., `meta-llama/Llama-2-7b-hf`)
- Registry lookup for known models

## Performance

### Memory Management
- Automatic model unloading when memory threshold exceeded
- Configurable VRAM threshold (default 90%)
- Periodic resource monitoring (every 30 seconds)

### Context Management
- Automatic trimming to stay within token limits
- Preserves recent messages
- Configurable max context length (default 4096 tokens)

## License

MIT

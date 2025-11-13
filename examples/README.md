# Ollama Integration Examples

This folder contains practical examples for integrating Ollama (local and cloud) into your application.

## Available Examples

### 1. Chat Integration (`ollama-chat-integration.js`)

Shows how to integrate Ollama into an existing chat system alongside other providers (Gemini, OpenAI, Claude, etc.).

**Features:**
- Multi-provider chat manager
- Unified interface for all providers
- Streaming and non-streaming support
- Provider status tracking
- Model listing per provider
- Runtime mode switching (local/cloud)

**Run it:**
```bash
node examples/ollama-chat-integration.js
```

**Key concepts:**
```javascript
const chatManager = new ChatManager();
await chatManager.initialize();

// Send message
const response = await chatManager.sendMessage(
  'ollama',
  'gemma2:9b',
  [{ role: 'user', content: 'Hello!' }]
);

// Stream message
await chatManager.sendMessage(
  'ollama',
  'gemma2:9b',
  messages,
  {
    stream: true,
    onToken: (chunk) => console.log(chunk.token)
  }
);

// Switch modes
chatManager.switchOllamaMode('cloud');
```

## More Examples Coming Soon

- Prompt enhancement with Ollama
- Workflow generation from natural language
- Multi-model comparison
- Embeddings and semantic search
- Fine-tuning and custom models

## Quick Start

1. **Setup environment:**
   ```bash
   # For cloud support
   echo "OLLAMA_API_KEY=your_key" >> ../.env
   
   # For local support
   ollama serve
   ```

2. **Run an example:**
   ```bash
   node examples/ollama-chat-integration.js
   ```

3. **Modify for your needs:**
   - Copy example file
   - Adapt to your use case
   - Integrate into your app

## Common Patterns

### Pattern 1: Simple Chat
```javascript
const UnifiedOllamaClient = require('../src/main/llm/UnifiedOllamaClient');

const client = new UnifiedOllamaClient();
await client.initialize();

const response = await client.chat(
  'gemma2:9b',
  [{ role: 'user', content: 'Hello!' }]
);
```

### Pattern 2: Streaming Chat
```javascript
await client.chat(
  'gemma2:9b',
  messages,
  { temperature: 0.7 },
  (chunk) => {
    process.stdout.write(chunk.token);
  }
);
```

### Pattern 3: Multi-Provider System
```javascript
class ChatManager {
  async sendMessage(provider, model, messages) {
    switch (provider) {
      case 'ollama':
        return await this.ollamaClient.chat(model, messages);
      case 'gemini':
        return await this.geminiClient.chat(model, messages);
      // ... other providers
    }
  }
}
```

### Pattern 4: Fallback Chain
```javascript
async function chatWithFallback(messages) {
  try {
    // Try local first
    return await localClient.chat('gemma2:9b', messages);
  } catch (error) {
    // Fallback to cloud
    return await cloudClient.chat('gemma2:9b', messages);
  }
}
```

## Tips

1. **Always initialize first:**
   ```javascript
   await client.initialize();
   ```

2. **Handle errors gracefully:**
   ```javascript
   try {
     const response = await client.chat(...);
   } catch (error) {
     console.error('Chat failed:', error.message);
   }
   ```

3. **Use streaming for better UX:**
   ```javascript
   await client.chat(model, messages, options, onToken);
   ```

4. **Check availability before use:**
   ```javascript
   const availability = client.getAvailability();
   if (!availability.local && !availability.cloud) {
     throw new Error('No Ollama available');
   }
   ```

5. **Monitor resources:**
   ```javascript
   const stats = client.getResourceStats();
   console.log('Active client:', stats.activeType);
   ```

## Documentation

- **Quick Start**: `../OLLAMA_QUICK_START.md`
- **Full Guide**: `../OLLAMA_CLOUD_INTEGRATION.md`
- **Comparison**: `../OLLAMA_COMPARISON.md`
- **Summary**: `../OLLAMA_IMPLEMENTATION_SUMMARY.md`

## Support

- Ollama Docs: https://ollama.com/docs
- Ollama Cloud: https://ollama.com
- API Keys: https://ollama.com/settings/keys
- npm Package: https://www.npmjs.com/package/ollama

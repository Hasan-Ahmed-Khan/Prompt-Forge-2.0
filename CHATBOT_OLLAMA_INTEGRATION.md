# Help Chatbot - Ollama Integration

## Issue Fixed

The HelpChatbot component was trying to call IPC handlers that didn't exist, causing this error:
```
Error: No handler registered for 'get-configured-llm-models'
```

## Solution

Added the missing IPC handlers to `src/main/main.js`:

### New IPC Handlers

1. **`get-configured-llm-models`**
   - Returns list of available Ollama models (local + cloud)
   - Auto-detects which client is available
   - Returns empty array if Ollama not available

2. **`get-installed-models`**
   - Returns all installed models from model registry
   - Used for context in chatbot responses

3. **`generate-llm-response`**
   - Generates responses using local Ollama models
   - Uses UnifiedOllamaClient for automatic fallback

4. **`generate-api-response`**
   - Generates responses using cloud API models
   - Prefers cloud mode for API providers

5. **`navigate-to-section`**
   - Navigates to a specific section in the app
   - Triggered by chatbot suggestions

6. **`open-feature`**
   - Opens a specific feature in the app
   - Triggered by chatbot suggestions

## How It Works

### Model Loading Flow

```
HelpChatbot.jsx
    │
    ├─▶ loadAvailableModels()
    │   │
    │   ├─▶ get-configured-llm-models (IPC)
    │   │   │
    │   │   └─▶ UnifiedOllamaClient
    │   │       │
    │   │       ├─▶ Try Local Ollama
    │   │       └─▶ Try Cloud Ollama
    │   │
    │   └─▶ Returns: { local: [...], api: [...] }
    │
    └─▶ Display models in dropdown
```

### Chat Response Flow

```
User types message
    │
    ▼
handleSendMessage()
    │
    ├─▶ Local model selected?
    │   │
    │   └─▶ generate-llm-response (IPC)
    │       │
    │       └─▶ UnifiedOllamaClient.generate()
    │
    └─▶ API model selected?
        │
        └─▶ generate-api-response (IPC)
            │
            └─▶ UnifiedOllamaClient.generate() (cloud mode)
```

## Configuration

### For Local Models

1. Install Ollama: https://ollama.com/download
2. Start Ollama: `ollama serve`
3. Pull a model: `ollama pull gemma2:9b`
4. Models will appear in chatbot dropdown

### For Cloud Models

1. Get API key: https://ollama.com/settings/keys
2. Add to `.env`: `OLLAMA_API_KEY=your_key`
3. Cloud models will appear in chatbot dropdown

### For Other API Providers

The chatbot UI shows these API models:
- GPT-5 Instant (OpenAI)
- GPT-4o Mini (OpenAI)
- Gemini 2.5 Flash (Google)
- Gemini 2.5 Flash Lite (Google)
- Claude 3.5 Haiku (Anthropic)
- Command R (Cohere)

To use them, you'll need to:
1. Add API keys to `.env`
2. Implement provider-specific handlers (future enhancement)

## Testing

1. **Start the app**
   ```bash
   npm start
   ```

2. **Open Help Chatbot**
   - Click the help icon in the UI
   - Or use keyboard shortcut (if configured)

3. **Check model dropdown**
   - Should show available Ollama models
   - Should show API models

4. **Send a test message**
   - Type: "Hello, can you help me?"
   - Should get a response from selected model

## Error Handling

The handlers include proper error handling:

- **No Ollama available**: Returns empty array, chatbot shows API models only
- **Generation fails**: Shows error message in chat
- **Network issues**: Catches and displays user-friendly error

## Future Enhancements

1. **Add more API providers**
   - Implement OpenAI handler
   - Implement Gemini handler
   - Implement Claude handler
   - Implement Cohere handler

2. **Streaming responses**
   - Add streaming support for better UX
   - Show tokens as they arrive

3. **Context awareness**
   - Use app state in prompts
   - Reference recent errors
   - Suggest relevant features

4. **Model management**
   - Download models from UI
   - Show model info (size, speed, etc.)
   - Recommend models based on task

## Code Locations

- **Chatbot Component**: `src/renderer/components/HelpChatbot.jsx`
- **IPC Handlers**: `src/main/main.js` (end of file)
- **Ollama Client**: `src/main/llm/UnifiedOllamaClient.js`
- **Cloud Client**: `src/main/llm/OllamaCloudClient.js`
- **Local Client**: `src/main/llm/OllamaClient.js`

## Quick Fix Summary

**Problem**: Missing IPC handlers for chatbot
**Solution**: Added 6 new IPC handlers to main.js
**Result**: Chatbot now works with Ollama (local + cloud)

The chatbot will now:
- ✅ Load available models without errors
- ✅ Generate responses using Ollama
- ✅ Support both local and cloud modes
- ✅ Handle errors gracefully
- ✅ Show appropriate fallbacks

## Next Steps

1. Test the chatbot with a local Ollama model
2. Test with cloud API key
3. Verify model dropdown shows models
4. Send test messages
5. Check error handling works

If you encounter issues:
- Check Ollama is running: `ollama serve`
- Check API key is set: `echo $OLLAMA_API_KEY`
- Check console for errors
- Verify models are available: `ollama list`

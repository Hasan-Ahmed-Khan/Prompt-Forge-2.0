# API Integration Quick Start Guide

## Installation Complete ✅

All dependencies are installed and the API integration is ready to use!

## Quick Test

Run the test script to verify everything works:

```bash
node test-api-integration.js
```

Expected output:
```
=== API Integration Test ===
✓ Credential manager initialized
✓ API client manager initialized
✓ Cost tracker initialized
✅ All tests passed!
```

## Basic Usage

### 1. Initialize in Your Electron App

```javascript
const { APIClientManager, CostTracker } = require('./src/main/api');
const CredentialManager = require('./src/main/security/credentialManager');

// In your main process
let apiManager;
let costTracker;

async function initializeAPI() {
  // Initialize credential manager
  const credentialManager = new CredentialManager();
  await credentialManager.initialize();
  
  // Initialize API client manager
  apiManager = new APIClientManager(credentialManager);
  await apiManager.initialize();
  
  // Initialize cost tracker
  costTracker = new CostTracker({
    dailyLimit: 10.00,      // $10 per day
    monthlyLimit: 200.00,   // $200 per month
    alertsEnabled: true
  });
  await costTracker.initialize();
  
  // Set up alerts
  costTracker.on('limit-warning', (data) => {
    console.log(`⚠️ Warning: ${data.type} limit at ${(data.percentage * 100).toFixed(1)}%`);
    // Show notification to user
  });
  
  costTracker.on('limit-exceeded', (data) => {
    console.log(`🚨 ALERT: ${data.type} limit exceeded!`);
    // Block further requests or notify user
  });
}
```

### 2. Set API Keys

```javascript
// Store API keys securely
await apiManager.setAPIKey('openai', 'sk-...');
await apiManager.setAPIKey('gemini', 'AIza...');
await apiManager.setAPIKey('claude', 'sk-ant-...');

// Validate API key
const validation = await apiManager.validateAPIKey('openai');
if (validation.valid) {
  console.log('✓ API key is valid');
} else {
  console.log('✗ Invalid API key:', validation.error);
}
```

### 3. Generate Text

```javascript
// Simple text generation - Updated October 2025
const result = await apiManager.generateText(
  'openai',
  'Write a haiku about coding',
  {
    model: 'gpt-4o-mini', // Latest affordable model
    // Other options: 'gpt-5', 'gpt-5-instant', 'gpt-4.1', 'o1', 'o1-mini'
    temperature: 0.7,
    maxTokens: 100
  }
);

console.log(result.text);
console.log(`Cost: $${result.cost.toFixed(4)}`);
```

### 4. Streaming Generation

```javascript
// Generate with streaming (for real-time display) - Updated October 2025
const result = await apiManager.generateTextStream(
  'gemini',
  'Explain quantum computing in simple terms',
  {
    model: 'gemini-2.5-flash', // Latest fast model
    // Other options: 'gemini-2.5-pro', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-exp'
    temperature: 0.7
  },
  (token) => {
    // Called for each token - update UI in real-time
    process.stdout.write(token);
  }
);

console.log(`\nTotal cost: $${result.cost.toFixed(4)}`);
```

### 5. Image Analysis

```javascript
// Analyze image with vision models
const fs = require('fs');

// Read image as base64
const imageBuffer = fs.readFileSync('image.jpg');
const base64Image = imageBuffer.toString('base64');

const result = await apiManager.analyzeImage(
  'claude',
  base64Image,
  'Describe this image in detail',
  {
    model: 'claude-3-5-sonnet-20241022'
  }
);

console.log(result.description);
console.log(`Cost: $${result.cost.toFixed(4)}`);
```

### 6. Generate Images

```javascript
// Generate image with DALL-E
const result = await apiManager.generateImage(
  'openai',
  'A futuristic city at sunset, cyberpunk style',
  {
    model: 'dall-e-3',
    size: '1024x1024',
    quality: 'standard'
  }
);

console.log('Image URL:', result.images[0].url);
console.log(`Cost: $${result.cost.toFixed(4)}`);

// Generate with Stability AI - Updated October 2025
const result2 = await apiManager.generateImage(
  'stabilityai',
  'A majestic dragon in the mountains',
  {
    engine: 'stable-diffusion-3-5-large', // Latest highest quality model
    // Other options: 'stable-diffusion-3-5-large-turbo', 'stable-diffusion-3-medium', 'sd3-turbo'
    width: 1024,
    height: 1024,
    steps: 30,
    cfgScale: 7
  }
);

// Save image
const imageBuffer = Buffer.from(result2.images[0].base64, 'base64');
fs.writeFileSync('dragon.png', imageBuffer);
```

### 7. Chat with Context

```javascript
// Multi-turn conversation
const messages = [
  { role: 'user', content: 'What is machine learning?' },
  { role: 'assistant', content: 'Machine learning is a subset of AI...' },
  { role: 'user', content: 'Can you give a practical example?' }
];

const result = await apiManager.chat('claude', messages, {
  model: 'claude-3-5-sonnet-20241022',
  temperature: 0.7,
  maxTokens: 500
});

console.log(result.message.content);
console.log(`Cost: $${result.cost.toFixed(4)}`);
```

### 8. Track Costs

```javascript
// Get today's usage
const todayUsage = costTracker.getTodayUsage();
console.log(`Today: $${todayUsage.total.toFixed(4)}`);

// Get current month usage
const monthUsage = costTracker.getCurrentMonthUsage();
console.log(`This month: $${monthUsage.total.toFixed(4)}`);

// Get usage by provider
const stats = costTracker.getUsageStats({ provider: 'openai' });
console.log(`OpenAI: $${stats.total.toFixed(4)} (${stats.requests} requests)`);

// Get cost trends (last 30 days)
const trends = costTracker.getCostTrends(30);
trends.forEach(day => {
  console.log(`${day.date}: $${day.total.toFixed(4)}`);
});

// Export usage report
const jsonReport = await costTracker.exportUsageData('json');
fs.writeFileSync('usage-report.json', jsonReport);

const csvReport = await costTracker.exportUsageData('csv');
fs.writeFileSync('usage-report.csv', csvReport);
```

### 9. Estimate Costs Before Requests

```javascript
// Compare costs between providers
const openaiCost = apiManager.estimateCost('openai', 'text', 'gpt-4o-mini', {
  inputTokens: 1000,
  outputTokens: 2000
});

const geminiCost = apiManager.estimateCost('gemini', 'text', 'gemini-1.5-flash', {
  inputTokens: 1000,
  outputTokens: 2000
});

const claudeCost = apiManager.estimateCost('claude', 'text', 'claude-3-5-haiku-20241022', {
  inputTokens: 1000,
  outputTokens: 2000
});

console.log('Cost comparison for 1k input + 2k output tokens:');
console.log(`OpenAI GPT-4o-mini: $${openaiCost.toFixed(4)}`);
console.log(`Gemini 1.5 Flash:   $${geminiCost.toFixed(4)}`);
console.log(`Claude 3.5 Haiku:   $${claudeCost.toFixed(4)}`);

// Choose the cheapest option
const cheapest = [
  { provider: 'openai', cost: openaiCost },
  { provider: 'gemini', cost: geminiCost },
  { provider: 'claude', cost: claudeCost }
].sort((a, b) => a.cost - b.cost)[0];

console.log(`\nCheapest: ${cheapest.provider} at $${cheapest.cost.toFixed(4)}`);
```

## IPC Handlers for Renderer Process

Add these to your IPC handlers to expose API functionality to the renderer:

```javascript
const { ipcMain } = require('electron');

// Set API key
ipcMain.handle('api:setKey', async (event, provider, apiKey) => {
  return await apiManager.setAPIKey(provider, apiKey);
});

// Validate API key
ipcMain.handle('api:validateKey', async (event, provider) => {
  return await apiManager.validateAPIKey(provider);
});

// Generate text
ipcMain.handle('api:generateText', async (event, provider, prompt, options) => {
  return await apiManager.generateText(provider, prompt, options);
});

// Generate with streaming
ipcMain.handle('api:generateStream', async (event, provider, prompt, options) => {
  return await apiManager.generateTextStream(
    provider,
    prompt,
    options,
    (token) => {
      // Send token to renderer
      event.sender.send('api:token', token);
    }
  );
});

// Analyze image
ipcMain.handle('api:analyzeImage', async (event, provider, imageData, prompt, options) => {
  return await apiManager.analyzeImage(provider, imageData, prompt, options);
});

// Generate image
ipcMain.handle('api:generateImage', async (event, provider, prompt, options) => {
  return await apiManager.generateImage(provider, prompt, options);
});

// Get usage stats
ipcMain.handle('api:getUsageStats', async (event, options) => {
  return costTracker.getUsageStats(options);
});

// Get today's usage
ipcMain.handle('api:getTodayUsage', async () => {
  return costTracker.getTodayUsage();
});

// Get current month usage
ipcMain.handle('api:getCurrentMonthUsage', async () => {
  return costTracker.getCurrentMonthUsage();
});

// Set spending limits
ipcMain.handle('api:setLimits', async (event, limits) => {
  return await costTracker.setLimits(limits);
});

// Get cost trends
ipcMain.handle('api:getCostTrends', async (event, days) => {
  return costTracker.getCostTrends(days);
});

// Export usage data
ipcMain.handle('api:exportUsage', async (event, format) => {
  return await costTracker.exportUsageData(format);
});
```

## Provider Selection Guide

### For Text Generation

**Cheapest:** Gemini 1.5 Flash ($0.075/$0.30 per 1M tokens)
- Best for: High-volume, simple tasks
- Speed: Very fast
- Quality: Good

**Balanced:** OpenAI GPT-4o-mini ($0.150/$0.600 per 1M tokens)
- Best for: General purpose tasks
- Speed: Fast
- Quality: Very good

**Best Quality:** Claude 3.5 Sonnet ($3.00/$15.00 per 1M tokens)
- Best for: Complex reasoning, long context
- Speed: Moderate
- Quality: Excellent

### For Image Analysis

**Cheapest:** Gemini 1.5 Flash
**Best Quality:** Claude 3.5 Sonnet or GPT-4o

### For Image Generation

**Cheapest:** Stability AI SD 1.6 ($0.020 per image)
**Best Quality:** DALL-E 3 or Stability AI SDXL ($0.040 per image)

## Error Handling

```javascript
try {
  const result = await apiManager.generateText('openai', 'Hello', {
    model: 'gpt-4o-mini'
  });
  console.log(result.text);
} catch (error) {
  if (error.message.includes('API key')) {
    console.error('Invalid or missing API key');
    // Prompt user to set API key
  } else if (error.message.includes('rate limit')) {
    console.error('Rate limit exceeded - please wait');
    // Show rate limit message to user
  } else if (error.message.includes('insufficient')) {
    console.error('Insufficient credits/quota');
    // Show billing message to user
  } else {
    console.error('Generation failed:', error.message);
    // Show generic error to user
  }
}
```

## Best Practices

1. **Always estimate costs** before expensive operations
2. **Set spending limits** to avoid surprises
3. **Enable alerts** to get notified before hitting limits
4. **Use streaming** for better UX in text generation
5. **Cache responses** when possible to reduce API calls
6. **Choose appropriate models** - don't use expensive models for simple tasks
7. **Monitor usage regularly** with the cost tracker
8. **Implement retry logic** with exponential backoff for rate limits
9. **Validate API keys** before making requests
10. **Handle errors gracefully** with user-friendly messages

## Support

For detailed documentation, see:
- `src/main/api/README.md` - Full API documentation
- `TASK_20_API_INTEGRATION_SUMMARY.md` - Implementation details

## Testing

Run the test script anytime to verify the integration:

```bash
node test-api-integration.js
```

This will check:
- ✅ Credential manager initialization
- ✅ API client manager initialization
- ✅ Provider listing
- ✅ Cost tracker initialization
- ✅ Usage statistics
- ✅ Pricing information
- ✅ Cost estimation

Happy coding! 🚀

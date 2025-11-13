# API Integration Module

This module provides unified access to multiple AI API providers including Google Gemini, OpenAI, Anthropic Claude, Cohere, and Stability AI.

## Features

- **Unified Interface**: Single API for all providers
- **Secure Credential Management**: API keys stored in OS keychain
- **Cost Tracking**: Real-time cost estimation and usage tracking
- **Streaming Support**: Token-by-token streaming for text generation
- **Vision Capabilities**: Image analysis with Gemini, GPT-4V, and Claude
- **Multi-Modal**: Text, image, audio, and video generation
- **Spending Limits**: Daily, monthly, and per-request limits with alerts

## Installation

The module requires the following dependencies (already included in package.json):
- `axios` - HTTP client
- `keytar` - Secure credential storage
- `form-data` - Multipart form data (needs to be added)

To add form-data:
```bash
npm install form-data
```

## Usage

### Initialize API Client Manager

```javascript
const { APIClientManager } = require('./api');
const CredentialManager = require('./security/credentialManager');

// Initialize credential manager
const credentialManager = new CredentialManager();
await credentialManager.initialize();

// Initialize API client manager
const apiManager = new APIClientManager(credentialManager);
await apiManager.initialize();
```

### Set API Keys

```javascript
// Set API key for a provider
await apiManager.setAPIKey('openai', 'sk-...');
await apiManager.setAPIKey('gemini', 'AIza...');
await apiManager.setAPIKey('claude', 'sk-ant-...');

// Validate API key
const validation = await apiManager.validateAPIKey('openai');
console.log(validation.valid); // true or false
```

### Text Generation

```javascript
// Generate text - Updated October 2025
const result = await apiManager.generateText('openai', 'Write a poem about AI', {
  model: 'gpt-4o-mini', // Latest affordable model
  // Other options: 'gpt-5', 'gpt-5-instant', 'gpt-4.1', 'o1'
  temperature: 0.7,
  maxTokens: 500
});

console.log(result.text);
console.log(`Cost: $${result.cost.toFixed(4)}`);
```

### Streaming Text Generation

```javascript
// Generate with streaming - Updated October 2025
const result = await apiManager.generateTextStream(
  'gemini',
  'Explain quantum computing',
  {
    model: 'gemini-2.5-flash', // Latest fast model
    // Other options: 'gemini-2.5-pro', 'gemini-2.5-flash-lite'
    temperature: 0.7
  },
  (token) => {
    // Called for each token
    process.stdout.write(token);
  }
);

console.log(`\nTotal cost: $${result.cost.toFixed(4)}`);
```

### Image Analysis (Vision)

```javascript
// Analyze image with vision models - Updated October 2025
const result = await apiManager.analyzeImage(
  'gemini',
  imageBase64Data,
  'Describe this image in detail',
  {
    model: 'gemini-2.5-flash' // Latest vision model
    // Other options: 'gemini-2.5-pro', 'claude-3-5-sonnet-20241022', 'gpt-4o'
  }
);

console.log(result.description);
```

### Image Generation

```javascript
// Generate image with DALL-E
const result = await apiManager.generateImage(
  'openai',
  'A futuristic city at sunset',
  {
    model: 'dall-e-3',
    size: '1024x1024',
    quality: 'standard'
  }
);

console.log(result.images[0].url);

// Generate with Stability AI - Updated October 2025
const result = await apiManager.generateImage(
  'stabilityai',
  'A dragon in the mountains',
  {
    engine: 'stable-diffusion-3-5-large', // Latest highest quality
    // Other options: 'stable-diffusion-3-5-large-turbo', 'sd3-turbo'
    width: 1024,
    height: 1024,
    steps: 30
  }
);
```

### Chat with Conversation Context

```javascript
const messages = [
  { role: 'user', content: 'What is machine learning?' },
  { role: 'assistant', content: 'Machine learning is...' },
  { role: 'user', content: 'Can you give an example?' }
];

const result = await apiManager.chat('claude', messages, {
  model: 'claude-3-5-sonnet-20241022',
  temperature: 0.7
});

console.log(result.message.content);
```

## Cost Tracking

### Initialize Cost Tracker

```javascript
const { CostTracker } = require('./api');

const costTracker = new CostTracker({
  dailyLimit: 10.00,      // $10 per day
  monthlyLimit: 200.00,   // $200 per month
  perRequestLimit: 1.00,  // $1 per request
  alertsEnabled: true
});

await costTracker.initialize();

// Listen for alerts
costTracker.on('limit-warning', (data) => {
  console.log(`Warning: ${data.type} limit at ${(data.percentage * 100).toFixed(1)}%`);
});

costTracker.on('limit-exceeded', (data) => {
  console.log(`ALERT: ${data.type} limit exceeded!`);
});
```

### Track Requests

```javascript
// Track a request (usually done automatically by APIClientManager)
await costTracker.trackRequest('openai', 'text', 'gpt-4o-mini', 0.0025, {
  inputTokens: 100,
  outputTokens: 500
});
```

### Get Usage Statistics

```javascript
// Get today's usage
const todayUsage = costTracker.getTodayUsage();
console.log(`Today: $${todayUsage.total.toFixed(4)}`);

// Get current month usage
const monthUsage = costTracker.getCurrentMonthUsage();
console.log(`This month: $${monthUsage.total.toFixed(4)}`);

// Get usage by provider
const stats = costTracker.getUsageStats({ provider: 'openai' });
console.log(`OpenAI total: $${stats.total.toFixed(4)}`);
console.log(`Requests: ${stats.requests}`);

// Get cost trends
const trends = costTracker.getCostTrends(30); // Last 30 days
trends.forEach(day => {
  console.log(`${day.date}: $${day.total.toFixed(4)}`);
});
```

### Export Usage Data

```javascript
// Export as JSON
const jsonData = await costTracker.exportUsageData('json');
fs.writeFileSync('usage-report.json', jsonData);

// Export as CSV
const csvData = await costTracker.exportUsageData('csv');
fs.writeFileSync('usage-report.csv', csvData);
```

## Provider-Specific Features

### OpenAI

```javascript
const openaiClient = apiManager.getClient('openai');

// Text-to-speech
const audioResult = await openaiClient.generateSpeech('Hello world', {
  model: 'tts-1',
  voice: 'alloy'
});
fs.writeFileSync('output.mp3', audioResult.audio);

// Audio transcription
const transcription = await openaiClient.transcribeAudio('./audio.mp3', {
  language: 'en'
});
console.log(transcription.text);
```

### Stability AI

```javascript
const stabilityClient = apiManager.getClient('stabilityai');

// Image-to-image
const result = await stabilityClient.imageToImage(
  initImageBuffer,
  'Transform into anime style',
  {
    imageStrength: 0.35,
    steps: 30
  }
);

// Upscale image
const upscaled = await stabilityClient.upscaleImage(imageBuffer, {
  width: 2048,
  height: 2048
});
```

## Events

The APIClientManager and CostTracker emit various events:

```javascript
// APIClientManager events
apiManager.on('generation-complete', (data) => {
  console.log(`${data.provider}: Generated ${data.outputTokens} tokens`);
});

apiManager.on('token', (data) => {
  // Streaming token received
  process.stdout.write(data.text);
});

// CostTracker events
costTracker.on('request-tracked', (data) => {
  console.log(`Tracked: ${data.provider} - $${data.cost.toFixed(4)}`);
});

costTracker.on('limit-warning', (data) => {
  console.log(`Warning: ${data.type} at ${(data.percentage * 100).toFixed(1)}%`);
});

costTracker.on('limit-exceeded', (data) => {
  console.log(`EXCEEDED: ${data.type} limit!`);
});
```

## Cost Estimation

```javascript
// Estimate cost before making request
const estimate = apiManager.estimateCost('openai', 'text', 'gpt-4o', {
  inputTokens: 1000,
  outputTokens: 2000
});

console.log(`Estimated cost: $${estimate.toFixed(4)}`);

// Compare costs between providers
const geminiCost = apiManager.estimateCost('gemini', 'text', 'gemini-1.5-flash', {
  inputTokens: 1000,
  outputTokens: 2000
});

const openaiCost = apiManager.estimateCost('openai', 'text', 'gpt-4o-mini', {
  inputTokens: 1000,
  outputTokens: 2000
});

console.log(`Gemini: $${geminiCost.toFixed(4)}`);
console.log(`OpenAI: $${openaiCost.toFixed(4)}`);
```

## Error Handling

```javascript
try {
  const result = await apiManager.generateText('openai', 'Hello', {
    model: 'gpt-4o-mini'
  });
} catch (error) {
  if (error.message.includes('API key')) {
    console.error('Invalid or missing API key');
  } else if (error.message.includes('rate limit')) {
    console.error('Rate limit exceeded');
  } else {
    console.error('Generation failed:', error.message);
  }
}
```

## Pricing Information

Get current pricing for all providers:

```javascript
const allPricing = apiManager.getAllPricing();
console.log(JSON.stringify(allPricing, null, 2));

// Get pricing for specific provider
const openaiPricing = apiManager.getPricing('openai');
console.log('GPT-4o:', openaiPricing['gpt-4o']);
```

## Security

- API keys are stored securely in the OS keychain using `keytar`
- Keys are never stored in plain text
- Supports key rotation and backup/restore
- Encrypted configuration storage for sensitive data

## Best Practices

1. **Always set spending limits** to avoid unexpected costs
2. **Enable alerts** to get notified before hitting limits
3. **Use cost estimation** before making expensive requests
4. **Monitor usage regularly** with the cost tracker
5. **Choose appropriate models** - use cheaper models for simple tasks
6. **Implement retry logic** with exponential backoff for rate limits
7. **Cache responses** when possible to reduce API calls

## Supported Providers

| Provider | Text | Vision | Image Gen | Audio | Streaming |
|----------|------|--------|-----------|-------|-----------|
| Gemini | ✅ | ✅ | ❌ | ❌ | ✅ |
| OpenAI | ✅ | ✅ | ✅ | ✅ | ✅ |
| Claude | ✅ | ✅ | ❌ | ❌ | ✅ |
| Cohere | ✅ | ❌ | ❌ | ❌ | ✅ |
| Stability AI | ❌ | ❌ | ✅ | ❌ | ❌ |

## License

MIT

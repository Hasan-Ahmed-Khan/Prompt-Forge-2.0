/**
 * API Module Exports
 * Provides unified access to all API clients
 * Updated: January 2025
 */

// Core Text APIs
const APIClientManager = require('./APIClientManager');
const OpenAIClient = require('./OpenAIClient');
const GeminiClient = require('./GeminiClient');
const ClaudeClient = require('./ClaudeClient');
const CohereClient = require('./CohereClient');

// Image APIs
const StabilityAIClient = require('./StabilityAIClient');
const FLUXClient = require('./FLUXClient');

// Video APIs
const RunwayClient = require('./RunwayClient');

// Audio APIs
const ElevenLabsClient = require('./ElevenLabsClient');

// Utilities
const CostTracker = require('./CostTracker');

module.exports = {
  // Core
  APIClientManager,
  
  // Text APIs
  OpenAIClient,
  GeminiClient,
  ClaudeClient,
  CohereClient,
  
  // Image APIs
  StabilityAIClient,
  FLUXClient,
  
  // Video APIs
  RunwayClient,
  
  // Audio APIs
  ElevenLabsClient,
  
  // Utilities
  CostTracker
};

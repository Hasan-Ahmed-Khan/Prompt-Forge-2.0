/**
 * LLM Module Exports
 * Provides unified access to local LLM functionality
 */

const LLMService = require('./LLMService');
const LocalLLMBackend = require('./LocalLLMBackend');
const OllamaClient = require('./OllamaClient');
const HuggingFaceClient = require('./HuggingFaceClient');

module.exports = {
  LLMService,
  LocalLLMBackend,
  OllamaClient,
  HuggingFaceClient
};

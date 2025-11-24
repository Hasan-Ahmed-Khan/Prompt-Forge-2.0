/**
 * Ollama Fallback Handler
 * Handles Ollama chat requests with fallback logic
 */

const axios = require('axios');

class OllamaFallbackHandler {
  constructor() {
    this.UnifiedOllamaClient = null;
  }

  /**
   * Handle Ollama chat with fallback logic
   */
  async handleChat(modelName, messages, options = {}) {
    const result = {
      success: false,
      response: null,
      clientType: 'unknown',
      error: null
    };

    // Convert messages to Ollama format
    const ollamaMessages = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // Try UnifiedOllamaClient first
    try {
      if (!this.UnifiedOllamaClient) {
        this.UnifiedOllamaClient = require('./UnifiedOllamaClient');
      }

      const ollamaClient = new this.UnifiedOllamaClient();
      await ollamaClient.initialize();

      const response = await ollamaClient.chat(
        modelName,
        ollamaMessages,
        {
          temperature: options.temperature || 0.7,
          top_p: options.top_p || options.topP || 0.9,
          top_k: options.top_k || options.topK || 40,
          max_tokens: options.max_tokens || options.maxTokens || 2048
        }
      );

      result.success = true;
      result.response = response;
      result.clientType = ollamaClient.getActiveClientType();
      
      return result;
    } catch (unifiedError) {
      console.log('[OllamaFallback] UnifiedOllamaClient failed, trying direct local connection:', unifiedError.message);

      // Fallback: Try direct local Ollama connection
      try {
        const localResponse = await axios.post('http://localhost:11434/api/chat', {
          model: modelName,
          messages: ollamaMessages,
          stream: false,
          options: {
            temperature: options.temperature || 0.7,
            top_p: options.top_p || options.topP || 0.9,
            top_k: options.top_k || options.topK || 40,
            num_predict: options.max_tokens || options.maxTokens || 2048
          }
        }, {
          timeout: 60000
        });

        result.success = true;
        result.response = {
          message: localResponse.data.message,
          promptEvalCount: localResponse.data.prompt_eval_count || 0,
          evalCount: localResponse.data.eval_count || 0
        };
        result.clientType = 'local-direct';

        return result;
      } catch (localError) {
        // Both methods failed
        result.error = this.formatError(unifiedError, localError);
        return result;
      }
    }
  }

  /**
   * Format error message from multiple failures
   */
  formatError(unifiedError, localError) {
    let errorMessage = 'Ollama is not available. Please make sure Ollama is running (ollama serve) or set OLLAMA_API_KEY for cloud access.';
    
    if (localError.code === 'ECONNREFUSED') {
      errorMessage = 'Local Ollama is not running. Start it with "ollama serve" or configure cloud API key.';
    } else if (localError.response) {
      errorMessage = `Ollama error: ${localError.response.data?.error || localError.response.statusText || 'Unknown error'}`;
    } else if (localError.code === 'ETIMEDOUT' || localError.code === 'ECONNABORTED') {
      errorMessage = 'Ollama request timed out. The model might be loading or the request is too complex.';
    }

    return {
      message: errorMessage,
      unifiedError: unifiedError.message,
      localError: localError.message,
      errorCode: localError.code,
      errorResponse: localError.response?.data
    };
  }
}

module.exports = OllamaFallbackHandler;

/**
 * Help Chatbot Component
 * Intelligent conversational assistant for PromptForge
 * Requirements: 19.1, 19.2, 19.3, 19.4, 19.5
 */

import React, { useState, useEffect, useRef } from 'react';
import useSectionStore from '../stores/sectionStore';
import { getSystemPrompt, buildContextualPrompt, parseResponse } from '../services/chatbotService';
import ChatbotFeedback from './ChatbotFeedback';

const HelpChatbot = ({ isOpen, onClose }) => {
  const { activeSection } = useSectionStore();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('local'); // 'local' or 'api'
  const [availableModels, setAvailableModels] = useState({ local: [], api: [] });
  const [currentModel, setCurrentModel] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadAvailableModels();
      addWelcomeMessage();
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadAvailableModels = async () => {
    try {
      // Load already-configured local models from settings (no installation here)
      const localModels = await window.electron.invoke('get-configured-llm-models');
      
      // Load API models configuration - Updated October 2025
      const apiModels = [
        { id: 'gpt-5-instant', name: 'GPT-5 Instant', provider: 'openai' },
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai' },
        { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'google' },
        { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash Lite', provider: 'google' },
        { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', provider: 'anthropic' },
        { id: 'command-r-08-2024', name: 'Command R (Aug 2024)', provider: 'cohere' },
      ];

      setAvailableModels({ local: localModels || [], api: apiModels });
      
      // Set default model
      if (localModels && localModels.length > 0) {
        setCurrentModel(localModels[0]);
        setSelectedModel('local');
      } else if (apiModels.length > 0) {
        setCurrentModel(apiModels[0]);
        setSelectedModel('api');
      }
    } catch (error) {
      console.error('Failed to load models:', error);
      // Fallback to API models if local models fail
      const apiModels = [
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai' },
        { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'google' },
      ];
      setAvailableModels({ local: [], api: apiModels });
      setCurrentModel(apiModels[0]);
      setSelectedModel('api');
    }
  };

  const addWelcomeMessage = () => {
    const welcomeMessage = {
      id: Date.now(),
      role: 'assistant',
      content: `Hi! I'm your PromptForge assistant. I can help you with:

• Understanding features in the ${getSectionName(activeSection)} section
• Troubleshooting errors and issues
• Finding the right models for your tasks
• Learning keyboard shortcuts and workflows
• Navigating to specific features

What would you like help with?`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  const getSectionName = (section) => {
    const names = {
      text: 'Text Generation',
      image: 'Image Generation',
      video: 'Video Generation',
      audio: 'Audio Generation',
    };
    return names[section] || 'current';
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Get app context
      const context = await getAppContext();
      
      // Build contextual prompt
      const prompt = buildContextualPrompt(inputValue, context);

      // Generate response based on selected model type
      let response;
      if (selectedModel === 'local') {
        response = await generateLocalResponse(prompt);
      } else {
        response = await generateAPIResponse(prompt);
      }

      // Parse response for actions and links
      const parsedResponse = parseResponse(response, context);

      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: parsedResponse.message,
        suggestions: parsedResponse.suggestions,
        relatedFeatures: parsedResponse.relatedFeatures,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Failed to generate response:', error);
      
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or check your model configuration.',
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const getAppContext = async () => {
    try {
      const [installedModels, hardwareInfo, recentErrors] = await Promise.all([
        window.electron.invoke('get-installed-models'),
        window.electron.invoke('get-hardware-info'),
        window.electron.invoke('get-recent-errors'),
      ]);

      return {
        currentSection: activeSection,
        installedModels: installedModels || [],
        hardwareSpecs: hardwareInfo || {},
        recentErrors: recentErrors || [],
        userActivity: [], // TODO: Track user activity
      };
    } catch (error) {
      console.error('Failed to get app context:', error);
      return {
        currentSection: activeSection,
        installedModels: [],
        hardwareSpecs: {},
        recentErrors: [],
        userActivity: [],
      };
    }
  };

  const generateLocalResponse = async (prompt) => {
    if (!currentModel) {
      throw new Error('No local model selected');
    }

    const response = await window.electron.invoke('generate-llm-response', {
      model: currentModel.id,
      prompt,
      stream: false,
    });

    return response.text;
  };

  const generateAPIResponse = async (prompt) => {
    if (!currentModel) {
      throw new Error('No API model selected');
    }

    const response = await window.electron.invoke('generate-api-response', {
      provider: currentModel.provider,
      model: currentModel.id,
      prompt,
    });

    return response.text;
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    if (suggestion.action === 'navigate') {
      window.electron.invoke('navigate-to-section', suggestion.target);
    } else if (suggestion.action === 'open-feature') {
      window.electron.invoke('open-feature', suggestion.feature);
    }
  };

  const handleExportConversation = () => {
    // Show export options
    const format = prompt('Export format (json/markdown/text):', 'markdown');
    if (!format) return;

    let content;
    let mimeType;
    let extension;

    switch (format.toLowerCase()) {
      case 'markdown':
        content = exportAsMarkdown();
        mimeType = 'text/markdown';
        extension = 'md';
        break;
      case 'text':
        content = exportAsText();
        mimeType = 'text/plain';
        extension = 'txt';
        break;
      case 'json':
      default:
        content = exportAsJSON();
        mimeType = 'application/json';
        extension = 'json';
        break;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `help-conversation-${Date.now()}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAsJSON = () => {
    const conversation = messages.map(msg => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
      suggestions: msg.suggestions,
      relatedFeatures: msg.relatedFeatures,
    }));
    return JSON.stringify(conversation, null, 2);
  };

  const exportAsMarkdown = () => {
    let markdown = `# Help Conversation - ${new Date().toLocaleString()}\n\n`;
    markdown += `**Section:** ${getSectionName(activeSection)}\n\n`;
    markdown += `---\n\n`;

    messages.forEach(msg => {
      const role = msg.role === 'user' ? '**You**' : '**Assistant**';
      markdown += `### ${role} (${msg.timestamp.toLocaleTimeString()})\n\n`;
      markdown += `${msg.content}\n\n`;

      if (msg.suggestions && msg.suggestions.length > 0) {
        markdown += `**Suggestions:**\n`;
        msg.suggestions.forEach(s => markdown += `- ${s.label}\n`);
        markdown += `\n`;
      }

      if (msg.relatedFeatures && msg.relatedFeatures.length > 0) {
        markdown += `**Related Features:**\n`;
        msg.relatedFeatures.forEach(f => markdown += `- ${f.name}\n`);
        markdown += `\n`;
      }

      markdown += `---\n\n`;
    });

    return markdown;
  };

  const exportAsText = () => {
    let text = `Help Conversation - ${new Date().toLocaleString()}\n`;
    text += `Section: ${getSectionName(activeSection)}\n`;
    text += `${'='.repeat(60)}\n\n`;

    messages.forEach(msg => {
      const role = msg.role === 'user' ? 'You' : 'Assistant';
      text += `[${msg.timestamp.toLocaleTimeString()}] ${role}:\n`;
      text += `${msg.content}\n\n`;
    });

    return text;
  };

  const handleClearConversation = () => {
    setMessages([]);
    addWelcomeMessage();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-gray-900 border-l border-gray-700 shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Help Assistant</h2>
            <p className="text-xs text-gray-400">{getSectionName(activeSection)}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportConversation}
            className="text-gray-400 hover:text-white transition-colors"
            title="Export conversation"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
          <button
            onClick={handleClearConversation}
            className="text-gray-400 hover:text-white transition-colors"
            title="Clear conversation"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Model Selector - Single grouped dropdown */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <div className="flex items-center space-x-2">
          <label className="text-xs text-gray-400">Model:</label>
          <select
            value={currentModel?.id || ''}
            onChange={(e) => {
              const allModels = [...availableModels.local, ...availableModels.api];
              const model = allModels.find(m => m.id === e.target.value);
              setCurrentModel(model);
              // Auto-detect if it's local or API
              if (availableModels.local.some(m => m.id === e.target.value)) {
                setSelectedModel('local');
              } else {
                setSelectedModel('api');
              }
            }}
            className="flex-1 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-xs focus:outline-none focus:border-blue-500"
          >
            {availableModels.local.length > 0 && (
              <optgroup label="Local Models">
                {availableModels.local.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </optgroup>
            )}
            {availableModels.api.length > 0 && (
              <optgroup label="API Models">
                {availableModels.api.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </optgroup>
            )}
            {availableModels.local.length === 0 && availableModels.api.length === 0 && (
              <option value="">No models configured</option>
            )}
          </select>
          {availableModels.local.length === 0 && (
            <button
              onClick={() => window.dispatchEvent(new Event('open-settings'))}
              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors"
              title="Configure models in Settings"
            >
              ⚙️ Setup
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-lg p-3 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-100'
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              
              {/* Suggestions */}
              {message.suggestions && message.suggestions.length > 0 && (
                <div className="mt-3 space-y-2">
                  {message.suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-xs transition-colors"
                    >
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Related Features */}
              {message.relatedFeatures && message.relatedFeatures.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <p className="text-xs text-gray-400 mb-2">Related features:</p>
                  <div className="space-y-1">
                    {message.relatedFeatures.map((feature, idx) => (
                      <a
                        key={idx}
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          handleSuggestionClick({ action: 'open-feature', feature: feature.id });
                        }}
                        className="block text-xs text-blue-400 hover:text-blue-300"
                      >
                        → {feature.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
              
              <p className="text-xs text-gray-400 mt-2">
                {message.timestamp.toLocaleTimeString()}
              </p>

              {/* Feedback for assistant messages */}
              {message.role === 'assistant' && (
                <ChatbotFeedback
                  messageId={message.id}
                  onSubmitFeedback={(feedback) => console.log('Feedback:', feedback)}
                />
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex space-x-2">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything..."
            rows={2}
            className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500 resize-none"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
};

export default HelpChatbot;

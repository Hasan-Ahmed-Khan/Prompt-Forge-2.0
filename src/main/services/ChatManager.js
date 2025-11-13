/**
 * ChatManager - Manages chat sessions, storage, and summarization
 * Features:
 * - Persistent chat storage
 * - No message limit (unlimited messages)
 * - Chat summarization for continuation
 * - Session management
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class ChatManager {
  constructor() {
    this.chatsDir = path.join(app.getPath('userData'), 'chats');
    this.activeChats = new Map();
    this.MESSAGE_LIMIT = Infinity; // No limit
    this.workflowGeneratorService = null;
    this.scraperService = null;
    
    // Ensure chats directory exists
    if (!fs.existsSync(this.chatsDir)) {
      fs.mkdirSync(this.chatsDir, { recursive: true });
    }
  }

  /**
   * Set AI services for workflow generation
   */
  setAIServices(scraperService, workflowGeneratorService) {
    this.scraperService = scraperService;
    this.workflowGeneratorService = workflowGeneratorService;
  }

  /**
   * Create a new chat session
   */
  createChat(model, options = {}) {
    const chatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const chat = {
      id: chatId,
      model: model,
      messages: [],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        title: options.title || 'New Chat',
        tags: options.tags || [],
        totalCost: 0,
        totalTokens: 0
      },
      summary: null
    };

    this.activeChats.set(chatId, chat);
    this.saveChat(chat);
    
    return chat;
  }

  /**
   * Get a chat by ID
   */
  getChat(chatId) {
    // Check active chats first
    if (this.activeChats.has(chatId)) {
      return this.activeChats.get(chatId);
    }

    // Load from disk if not in memory
    try {
      const chatPath = path.join(this.chatsDir, `${chatId}.json`);
      if (fs.existsSync(chatPath)) {
        const chat = JSON.parse(fs.readFileSync(chatPath, 'utf8'));
        this.activeChats.set(chatId, chat);
        return chat;
      }
    } catch (error) {
      console.error(`[ChatManager] Failed to load chat ${chatId}:`, error);
    }

    return null;
  }

  /**
   * Add a message to a chat
   */
  addMessage(chatId, message, usage = null, cost = null) {
    const chat = this.getChat(chatId);
    if (!chat) {
      throw new Error(`Chat ${chatId} not found`);
    }

    // Check message limit
    if (chat.messages.length >= this.MESSAGE_LIMIT) {
      return {
        success: false,
        limitReached: true,
        messageCount: chat.messages.length,
        message: `Message limit reached (${this.MESSAGE_LIMIT} messages). Please start a new chat or continue from summary.`
      };
    }

    // Add message
    chat.messages.push({
      ...message,
      timestamp: new Date().toISOString()
    });

    // Update metadata
    chat.metadata.updatedAt = new Date().toISOString();
    
    if (usage) {
      chat.metadata.totalTokens += (usage.totalTokens || 0);
    }
    
    if (cost) {
      chat.metadata.totalCost += cost;
    }

    // Auto-generate title from first user message
    if (chat.messages.length === 1 && message.role === 'user') {
      chat.metadata.title = this.generateTitle(message.content);
    }

    // Save to disk
    this.saveChat(chat);

    return {
      success: true,
      limitReached: false,
      messageCount: chat.messages.length,
      remainingMessages: this.MESSAGE_LIMIT - chat.messages.length
    };
  }

  /**
   * Generate a title from message content
   */
  generateTitle(content) {
    const maxLength = 50;
    let title = content.trim();
    
    if (title.length > maxLength) {
      title = title.substring(0, maxLength) + '...';
    }
    
    return title;
  }

  /**
   * Get all messages from a chat
   */
  getMessages(chatId) {
    const chat = this.getChat(chatId);
    return chat ? chat.messages : [];
  }

  /**
   * Check if chat has reached message limit
   */
  hasReachedLimit(chatId) {
    const chat = this.getChat(chatId);
    return chat ? chat.messages.length >= this.MESSAGE_LIMIT : false;
  }

  /**
   * Get message count for a chat
   */
  getMessageCount(chatId) {
    const chat = this.getChat(chatId);
    return chat ? chat.messages.length : 0;
  }

  /**
   * Generate a summary of the chat for continuation
   */
  async generateSummary(chatId, llmClient) {
    const chat = this.getChat(chatId);
    if (!chat) {
      throw new Error(`Chat ${chatId} not found`);
    }

    if (chat.messages.length === 0) {
      return null;
    }

    // Create summary prompt
    const conversationText = chat.messages
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    const summaryPrompt = `Please provide a concise summary of the following conversation. Include the main topics discussed, key points, and any important context that should be remembered. Keep it under 200 words.

Conversation:
${conversationText}

Summary:`;

    try {
      // Generate summary using the same model
      const result = await llmClient.generate(summaryPrompt, {
        model: chat.model,
        temperature: 0.3,
        maxTokens: 300
      });

      const summary = result.text || result.content || '';
      
      // Store summary
      chat.summary = {
        text: summary,
        generatedAt: new Date().toISOString(),
        messageCount: chat.messages.length
      };

      this.saveChat(chat);

      return summary;
    } catch (error) {
      console.error('[ChatManager] Failed to generate summary:', error);
      throw error;
    }
  }

  /**
   * Create a new chat continuing from a previous one
   */
  async continueFromChat(previousChatId, model, llmClient) {
    const previousChat = this.getChat(previousChatId);
    if (!previousChat) {
      throw new Error(`Previous chat ${previousChatId} not found`);
    }

    // Generate summary if not already generated
    let summary = previousChat.summary?.text;
    if (!summary) {
      summary = await this.generateSummary(previousChatId, llmClient);
    }

    // Create new chat
    const newChat = this.createChat(model, {
      title: `Continued: ${previousChat.metadata.title}`
    });

    // Add summary as first system message
    const summaryMessage = {
      role: 'system',
      content: `Previous conversation summary: ${summary}\n\nContinuing the conversation from here...`
    };

    newChat.messages.push({
      ...summaryMessage,
      timestamp: new Date().toISOString()
    });

    // Link to previous chat
    newChat.metadata.continuedFrom = previousChatId;
    
    this.saveChat(newChat);

    return newChat;
  }

  /**
   * Save chat to disk
   */
  saveChat(chat) {
    try {
      const chatPath = path.join(this.chatsDir, `${chat.id}.json`);
      fs.writeFileSync(chatPath, JSON.stringify(chat, null, 2), 'utf8');
    } catch (error) {
      console.error(`[ChatManager] Failed to save chat ${chat.id}:`, error);
    }
  }

  /**
   * List all chats
   */
  listChats(limit = 50) {
    try {
      const files = fs.readdirSync(this.chatsDir)
        .filter(file => file.endsWith('.json'))
        .map(file => {
          try {
            const chatPath = path.join(this.chatsDir, file);
            const chat = JSON.parse(fs.readFileSync(chatPath, 'utf8'));
            return {
              id: chat.id,
              title: chat.metadata.title,
              model: chat.model,
              messageCount: chat.messages.length,
              createdAt: chat.metadata.createdAt,
              updatedAt: chat.metadata.updatedAt,
              totalCost: chat.metadata.totalCost,
              hasSummary: !!chat.summary
            };
          } catch (error) {
            console.error(`[ChatManager] Failed to read chat file ${file}:`, error);
            return null;
          }
        })
        .filter(chat => chat !== null)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, limit);

      return files;
    } catch (error) {
      console.error('[ChatManager] Failed to list chats:', error);
      return [];
    }
  }

  /**
   * Delete a chat
   */
  deleteChat(chatId) {
    try {
      const chatPath = path.join(this.chatsDir, `${chatId}.json`);
      if (fs.existsSync(chatPath)) {
        fs.unlinkSync(chatPath);
      }
      this.activeChats.delete(chatId);
      return true;
    } catch (error) {
      console.error(`[ChatManager] Failed to delete chat ${chatId}:`, error);
      return false;
    }
  }

  /**
   * Clear all chats
   */
  clearAllChats() {
    try {
      const files = fs.readdirSync(this.chatsDir);
      for (const file of files) {
        if (file.endsWith('.json')) {
          fs.unlinkSync(path.join(this.chatsDir, file));
        }
      }
      this.activeChats.clear();
      return true;
    } catch (error) {
      console.error('[ChatManager] Failed to clear chats:', error);
      return false;
    }
  }

  /**
   * Get chat statistics
   */
  getStats() {
    const chats = this.listChats(1000);
    
    return {
      totalChats: chats.length,
      totalMessages: chats.reduce((sum, chat) => sum + chat.messageCount, 0),
      totalCost: chats.reduce((sum, chat) => sum + (chat.totalCost || 0), 0),
      averageMessagesPerChat: chats.length > 0 
        ? (chats.reduce((sum, chat) => sum + chat.messageCount, 0) / chats.length).toFixed(1)
        : 0,
      modelUsage: this.getModelUsageStats(chats)
    };
  }

  /**
   * Get model usage statistics
   */
  getModelUsageStats(chats) {
    const usage = {};
    
    for (const chat of chats) {
      if (!usage[chat.model]) {
        usage[chat.model] = 0;
      }
      usage[chat.model]++;
    }

    return usage;
  }

  /**
   * Export chat to various formats
   */
  exportChat(chatId, format = 'json') {
    const chat = this.getChat(chatId);
    if (!chat) {
      throw new Error(`Chat ${chatId} not found`);
    }

    switch (format) {
      case 'json':
        return JSON.stringify(chat, null, 2);
      
      case 'markdown':
        return this.exportToMarkdown(chat);
      
      case 'text':
        return this.exportToText(chat);
      
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  /**
   * Export chat to markdown format
   */
  exportToMarkdown(chat) {
    let markdown = `# ${chat.metadata.title}\n\n`;
    markdown += `**Model:** ${chat.model}\n`;
    markdown += `**Created:** ${new Date(chat.metadata.createdAt).toLocaleString()}\n`;
    markdown += `**Messages:** ${chat.messages.length}\n\n`;
    markdown += `---\n\n`;

    for (const msg of chat.messages) {
      if (msg.role === 'system') continue;
      
      const label = msg.role === 'user' ? '👤 User' : '🤖 Assistant';
      markdown += `### ${label}\n\n${msg.content}\n\n`;
    }

    if (chat.metadata.totalCost) {
      markdown += `---\n\n**Total Cost:** $${chat.metadata.totalCost.toFixed(6)}\n`;
    }

    return markdown;
  }

  /**
   * Export chat to plain text format
   */
  exportToText(chat) {
    let text = `${chat.metadata.title}\n`;
    text += `Model: ${chat.model}\n`;
    text += `Created: ${new Date(chat.metadata.createdAt).toLocaleString()}\n`;
    text += `Messages: ${chat.messages.length}\n\n`;
    text += `${'='.repeat(60)}\n\n`;

    for (const msg of chat.messages) {
      if (msg.role === 'system') continue;
      
      const label = msg.role === 'user' ? 'User' : 'Assistant';
      text += `${label}:\n${msg.content}\n\n${'-'.repeat(60)}\n\n`;
    }

    if (chat.metadata.totalCost) {
      text += `Total Cost: $${chat.metadata.totalCost.toFixed(6)}\n`;
    }

    return text;
  }

  /**
   * Generate workflow from chat message using AI
   */
  async generateWorkflowFromMessage(chatId, userPrompt, modelConfig) {
    if (!this.workflowGeneratorService) {
      throw new Error('Workflow generator service not initialized');
    }

    const chat = this.getChat(chatId);
    if (!chat) {
      throw new Error(`Chat ${chatId} not found`);
    }

    try {
      // Configure the workflow generator with the selected model
      this.workflowGeneratorService.configure({
        provider: modelConfig.provider || 'local',
        model: modelConfig.model || 'llama2',
        apiKey: modelConfig.apiKey,
        localUrl: modelConfig.localUrl || 'http://localhost:11434/api/generate',
      });

      // Generate workflow
      const result = await this.workflowGeneratorService.generateWorkflow(userPrompt, {
        temperature: modelConfig.temperature || 0.7,
      });

      // Add workflow generation to chat history
      this.addMessage(chatId, {
        role: 'assistant',
        content: `I've generated a workflow for: "${userPrompt}"\n\n**Recommended Model:** ${result.model.name}\n**Reason:** ${result.model.reason}\n\n${result.explanation}`,
        metadata: {
          type: 'workflow_generation',
          workflow: result.workflow,
          model: result.model,
        }
      });

      return result;
    } catch (error) {
      console.error('[ChatManager] Failed to generate workflow:', error);
      throw error;
    }
  }

  /**
   * Get workflow generation system prompt
   */
  getWorkflowSystemPrompt() {
    if (!this.workflowGeneratorService) {
      return null;
    }
    return this.workflowGeneratorService.systemPrompt;
  }

  /**
   * Update workflow system prompt
   */
  updateWorkflowSystemPrompt(newPrompt) {
    if (!this.workflowGeneratorService) {
      throw new Error('Workflow generator service not initialized');
    }
    this.workflowGeneratorService.systemPrompt = newPrompt;
  }
}

module.exports = ChatManager;


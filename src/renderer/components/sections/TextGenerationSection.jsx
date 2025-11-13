import React, { useState, useEffect } from 'react';
import useSectionStore from '../../stores/sectionStore';
import SectionToolbar from '../SectionToolbar';
import useAvailableModels from '../../hooks/useAvailableModels';
import useAPIKeyStatus from '../../hooks/useAPIKeyStatus';
import APIKeyWarning from '../APIKeyWarning';
import ModelProviderInfo from '../ModelProviderInfo';
import OllamaModelList from '../OllamaModelList';
import './TextGenerationSection.css';

/**
 * TextGenerationSection Component
 * Chat-style interface for text generation with local and API models
 * Requirements: 23.1, 23.2, 23.3, 23.4, 23.5
 */
function TextGenerationSection() {
  const { getSectionState, updateSectionState } = useSectionStore();
  const sectionState = getSectionState('text');
  
  // Get available text models
  const { models: availableModels, loading: modelsLoading } = useAvailableModels('text');
  
  // Check API key status
  const apiKeyStatus = useAPIKeyStatus();
  
  // Multi-session state management
  const [chatSessions, setChatSessions] = useState(sectionState.chatSessions || []);
  const [activeSessionId, setActiveSessionId] = useState(sectionState.activeSessionId || null);
  
  // Get active session
  const activeSession = chatSessions.find(s => s.id === activeSessionId) || null;
  
  const [inputMessage, setInputMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState(sectionState.selectedModel || null);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [parameters, setParameters] = useState(sectionState.parameters || {
    temperature: 0.7,
    maxTokens: 2048,
    topP: 0.9,
    topK: 40
  });
  const [showParameters, setShowParameters] = useState(false);
  const [showOllamaModels, setShowOllamaModels] = useState(false);
  const [showChatList, setShowChatList] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const messagesEndRef = React.useRef(null);
  
  // Derived state from active session
  const conversation = activeSession?.messages || [];
  const currentChatId = activeSession?.backendChatId || null;
  const messageCount = conversation.length;
  
  // Load Ollama models on mount
  useEffect(() => {
    loadOllamaModels();
  }, []);

  const loadOllamaModels = async () => {
    try {
      const models = await window.electron.invoke('get-ollama-models');
      setOllamaModels(models || []);
    } catch (error) {
      console.error('Failed to load Ollama models:', error);
    }
  };

  // Load previous chats
  const loadPreviousChats = async () => {
    try {
      const PORT = 3000;
      const response = await fetch(`http://localhost:${PORT}/api/chat/sessions?limit=10`);
      const data = await response.json();
      if (data.success) {
        setPreviousChats(data.chats);
      }
    } catch (error) {
      console.error('Failed to load previous chats:', error);
    }
  };

  // Create new chat session
  const createNewChat = async () => {
    if (!selectedModel) return;

    try {
      const PORT = 3000;
      const response = await fetch(`http://localhost:${PORT}/api/chat/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          title: activeSession?.title || 'New Chat'
        })
      });

      const data = await response.json();
      if (data.success) {
        // Update active session with backend chat ID
        updateActiveSession({ backendChatId: data.chat.id });
        return data.chat.id;
      }
    } catch (error) {
      console.error('Failed to create chat:', error);
    }
    return null;
  };

  // Continue from previous chat
  const continueFromPreviousChat = async (previousChatId) => {
    if (!selectedModel) return;

    setIsSummarizing(true);
    try {
      const PORT = 3000;
      const response = await fetch(`http://localhost:${PORT}/api/chat/sessions/${previousChatId}/continue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel })
      });

      const data = await response.json();
      if (data.success) {
        // Create new session with continued chat
        const newSession = {
          id: `session-${Date.now()}`,
          title: `Continued: ${data.chat.title || 'Chat'}`,
          model: selectedModel,
          messages: data.chat.messages.filter(m => m.role !== 'system'),
          backendChatId: data.chat.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setChatSessions(prev => [...prev, newSession]);
        setActiveSessionId(newSession.id);
        setShowChatList(false);
        alert(`✅ Continued from previous chat! Summary has been added as context.`);
      }
    } catch (error) {
      console.error('Failed to continue chat:', error);
      alert('❌ Failed to continue from previous chat. Please try again.');
    } finally {
      setIsSummarizing(false);
    }
  };

  // Load a previous chat
  const loadPreviousChat = async (chatId) => {
    try {
      const PORT = 3000;
      const response = await fetch(`http://localhost:${PORT}/api/chat/sessions/${chatId}`);
      const data = await response.json();
      if (data.success) {
        // Create new session with loaded chat
        const newSession = {
          id: `session-${Date.now()}`,
          title: data.chat.title || 'Loaded Chat',
          model: selectedModel,
          messages: data.chat.messages.filter(m => m.role !== 'system'),
          backendChatId: data.chat.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setChatSessions(prev => [...prev, newSession]);
        setActiveSessionId(newSession.id);
        setShowChatList(false);
      }
    } catch (error) {
      console.error('Failed to load chat:', error);
    }
  };

  // Load previous chats function (called when history button is clicked)
  const [previousChats, setPreviousChats] = useState([]);

  // Combine available models with Ollama models
  const allModels = [...availableModels, ...ollamaModels];

  // Auto-select first available model
  useEffect(() => {
    if (allModels.length > 0 && !selectedModel) {
      setSelectedModel(allModels[0].id);
    }
  }, [allModels.length, selectedModel]);

  // Create initial session if none exists
  useEffect(() => {
    if (chatSessions.length === 0 && selectedModel) {
      createNewSession();
    }
  }, [selectedModel]);
  
  // Session management functions
  const createNewSession = () => {
    const newSession = {
      id: `session-${Date.now()}`,
      title: `Chat ${chatSessions.length + 1}`,
      model: selectedModel,
      messages: [],
      backendChatId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    setChatSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    console.log('[TextGeneration] Created new session:', newSession.id);
  };
  
  const switchSession = (sessionId) => {
    setActiveSessionId(sessionId);
    console.log('[TextGeneration] Switched to session:', sessionId);
  };
  
  const deleteSession = (sessionId) => {
    setChatSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      const remaining = chatSessions.filter(s => s.id !== sessionId);
      setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
    }
    console.log('[TextGeneration] Deleted session:', sessionId);
  };
  
  const updateActiveSession = (updates) => {
    setChatSessions(prev => prev.map(session => 
      session.id === activeSessionId 
        ? { ...session, ...updates, updatedAt: new Date().toISOString() }
        : session
    ));
  };
  
  const renameSession = (sessionId, newTitle) => {
    setChatSessions(prev => prev.map(session =>
      session.id === sessionId
        ? { ...session, title: newTitle, updatedAt: new Date().toISOString() }
        : session
    ));
  };

  // Auto-scroll to bottom when conversation updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  // Enhanced text formatting with markdown support
  const formatText = (text) => {
    if (!text) return '';
    
    // Process inline formatting first
    const processInlineFormatting = (str) => {
      const parts = [];
      let currentIndex = 0;
      
      // Regex patterns for inline formatting
      const patterns = [
        { regex: /```([\s\S]*?)```/g, type: 'code-block' },
        { regex: /`([^`]+)`/g, type: 'code' },
        { regex: /\*\*([^*]+)\*\*/g, type: 'bold' },
        { regex: /__([^_]+)__/g, type: 'bold' },
        { regex: /\*([^*]+)\*/g, type: 'italic' },
        { regex: /_([^_]+)_/g, type: 'italic' },
        { regex: /~~([^~]+)~~/g, type: 'strikethrough' },
      ];
      
      // Find all matches
      const matches = [];
      patterns.forEach(({ regex, type }) => {
        let match;
        const re = new RegExp(regex);
        while ((match = re.exec(str)) !== null) {
          matches.push({
            start: match.index,
            end: match.index + match[0].length,
            text: match[1],
            fullMatch: match[0],
            type
          });
        }
      });
      
      // Sort matches by position
      matches.sort((a, b) => a.start - b.start);
      
      // Build result with formatted parts
      matches.forEach((match, idx) => {
        // Add text before match
        if (match.start > currentIndex) {
          parts.push(str.substring(currentIndex, match.start));
        }
        
        // Add formatted match
        switch (match.type) {
          case 'code-block':
            parts.push(<pre key={`cb-${idx}`} className="code-block"><code>{match.text}</code></pre>);
            break;
          case 'code':
            parts.push(<code key={`c-${idx}`} className="inline-code">{match.text}</code>);
            break;
          case 'bold':
            parts.push(<strong key={`b-${idx}`}>{match.text}</strong>);
            break;
          case 'italic':
            parts.push(<em key={`i-${idx}`}>{match.text}</em>);
            break;
          case 'strikethrough':
            parts.push(<del key={`s-${idx}`}>{match.text}</del>);
            break;
          default:
            parts.push(match.fullMatch);
        }
        
        currentIndex = match.end;
      });
      
      // Add remaining text
      if (currentIndex < str.length) {
        parts.push(str.substring(currentIndex));
      }
      
      return parts.length > 0 ? parts : str;
    };
    
    // Split by double newlines for paragraphs
    return text
      .split('\n\n')
      .map((paragraph, i) => {
        // Handle code blocks (triple backticks)
        if (paragraph.trim().startsWith('```')) {
          const code = paragraph.replace(/```[\w]*\n?/g, '').trim();
          return (
            <pre key={i} className="code-block">
              <code>{code}</code>
            </pre>
          );
        }
        
        // Handle headers
        if (paragraph.trim().startsWith('#')) {
          const level = paragraph.match(/^#+/)[0].length;
          const text = paragraph.replace(/^#+\s*/, '').trim();
          const Tag = `h${Math.min(level, 6)}`;
          return <Tag key={i} className="message-header">{processInlineFormatting(text)}</Tag>;
        }
        
        // Handle blockquotes
        if (paragraph.trim().startsWith('>')) {
          const lines = paragraph.split('\n').map(line => line.replace(/^>\s*/, '').trim());
          return (
            <blockquote key={i} className="message-quote">
              {lines.map((line, j) => (
                <React.Fragment key={j}>
                  {processInlineFormatting(line)}
                  {j < lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </blockquote>
          );
        }
        
        // Handle bullet points
        if (paragraph.trim().startsWith('*') || paragraph.trim().startsWith('-') || paragraph.trim().startsWith('•')) {
          const items = paragraph.split('\n').filter(line => line.trim());
          return (
            <ul key={i} className="message-list">
              {items.map((item, j) => (
                <li key={j}>{processInlineFormatting(item.replace(/^[*\-•]\s*/, '').trim())}</li>
              ))}
            </ul>
          );
        }
        
        // Handle numbered lists
        if (/^\d+\./.test(paragraph.trim())) {
          const items = paragraph.split('\n').filter(line => line.trim());
          return (
            <ol key={i} className="message-list">
              {items.map((item, j) => (
                <li key={j}>{processInlineFormatting(item.replace(/^\d+\.\s*/, '').trim())}</li>
              ))}
            </ol>
          );
        }
        
        // Handle horizontal rules
        if (paragraph.trim().match(/^[-*_]{3,}$/)) {
          return <hr key={i} className="message-divider" />;
        }
        
        // Regular paragraph with inline formatting
        return (
          <p key={i} className="message-paragraph">
            {paragraph.split('\n').map((line, j) => (
              <React.Fragment key={j}>
                {processInlineFormatting(line)}
                {j < paragraph.split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      });
  };

  // Save state when it changes
  useEffect(() => {
    updateSectionState('text', {
      chatSessions,
      activeSessionId,
      selectedModel,
      parameters
    });
  }, [chatSessions, activeSessionId, selectedModel, parameters]);

  const toolbarActions = [
    {
      icon: '➕',
      label: 'New Session',
      onClick: () => {
        createNewSession();
      },
      tooltip: 'Create new chat session'
    },
    {
      icon: '📜',
      label: 'History',
      onClick: () => {
        loadPreviousChats();
        setShowChatList(!showChatList);
      },
      variant: showChatList ? 'active' : '',
      tooltip: 'View chat history'
    },
    {
      icon: '💾',
      label: 'Export',
      onClick: async () => {
        if (!currentChatId) {
          alert('No active chat to export');
          return;
        }
        try {
          const PORT = 3000;
          window.open(`http://localhost:${PORT}/api/chat/sessions/${currentChatId}/export?format=markdown`, '_blank');
        } catch (error) {
          alert('Failed to export chat');
        }
      },
      tooltip: 'Export conversation'
    },
    {
      icon: '🦙',
      label: 'Ollama',
      onClick: () => setShowOllamaModels(!showOllamaModels),
      variant: showOllamaModels ? 'active' : '',
      tooltip: 'Manage Ollama models'
    },
    {
      icon: '⚙️',
      label: 'Parameters',
      onClick: () => setShowParameters(!showParameters),
      variant: showParameters ? 'active' : '',
      tooltip: 'Toggle parameters'
    }
  ];

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim() || isGenerating) return;

    if (!selectedModel) {
      const errorMessage = {
        id: Date.now(),
        role: 'error',
        content: 'Please select a model before sending a message.',
        timestamp: new Date().toISOString()
      };
      updateActiveSession({ messages: [...conversation, errorMessage] });
      return;
    }

    // Ensure we have an active session
    if (!activeSession) {
      createNewSession();
      return; // Will retry after session is created
    }

    // Create backend chat if needed
    let chatId = currentChatId;
    if (!chatId) {
      chatId = await createNewChat();
      if (!chatId) {
        alert('Failed to create chat session');
        return;
      }
      updateActiveSession({ backendChatId: chatId });
    }

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString()
    };

    setInputMessage('');
    setIsGenerating(true);

    try {
      // Prepare messages for chat API (includes conversation history)
      const messagesForAPI = [...conversation, userMessage].map(msg => ({
        role: msg.role === 'error' ? 'user' : msg.role,
        content: msg.content
      })).filter(msg => msg.role !== 'error');

      // Update session with user message
      updateActiveSession({ messages: [...conversation, userMessage] });

      // Call backend API for chat with conversation history
      const PORT = 3000; // Backend server port
      const response = await fetch(`http://localhost:${PORT}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: messagesForAPI,
          chatId: chatId,
          options: {
            temperature: parameters.temperature,
            max_tokens: parameters.maxTokens,
            maxTokens: parameters.maxTokens,
            top_p: parameters.topP,
            topP: parameters.topP,
            top_k: parameters.topK,
            topK: parameters.topK
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // No limit check - unlimited messages
        
        const errorMessage = errorData.error || `HTTP error! status: ${response.status}`;
        throw new Error(errorMessage);
      }

      // Parse non-streaming response
      const result = await response.json();
      
      if (!result.success) {
        // No limit check - unlimited messages
        throw new Error(result.error || 'Chat request failed');
      }

      // Add assistant response to session
      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: result.message.content,
        timestamp: new Date().toISOString(),
        usage: result.usage,
        cost: result.cost
      };
      
      updateActiveSession({ messages: [...conversation, userMessage, assistantMessage] });

    } catch (error) {
      console.error('Text generation failed:', error);
      const errorMessage = {
        id: Date.now() + 1,
        role: 'error',
        content: `Error: ${error.message}`,
        timestamp: new Date().toISOString()
      };
      updateActiveSession({ messages: [...conversation, userMessage, errorMessage] });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfigureAPIKeys = () => {
    // Open settings to API Keys tab
    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.send('open-settings', 'api-keys');
    }
  };

  const apiModels = availableModels.filter(m => m.source === 'api');
  const localModels = availableModels.filter(m => m.source === 'local').length + ollamaModels.length;

  return (
    <div className="text-generation-section">
      <SectionToolbar section="text" actions={toolbarActions} />
      
      <div className="text-section-content">
        {/* API Key Status */}
        {!apiKeyStatus.loading && !apiKeyStatus.hasAnyAPIKey && (
          <APIKeyWarning 
            missingProviders={apiKeyStatus.missingProviders}
            onConfigureClick={handleConfigureAPIKeys}
          />
        )}
        
        {!apiKeyStatus.loading && (apiKeyStatus.hasAnyAPIKey || localModels > 0) && (
          <ModelProviderInfo
            configuredProviders={apiKeyStatus.configuredProviders}
            totalModels={allModels.length}
            apiModels={apiModels.length}
            localModels={localModels}
          />
        )}
        
        {/* Model Selector */}
        <div className="model-selector-panel">
          <label className="model-selector-label">
            Model
            {modelsLoading && <span className="loading-indicator"> (Loading...)</span>}
          </label>
          {allModels.length === 0 && !modelsLoading ? (
            <div className="no-models-warning">
              <p>⚠️ No text models available</p>
              <p className="help-text">
                Please install Ollama/HuggingFace models or configure API keys in Settings
              </p>
            </div>
          ) : (
            <select
              className="model-selector"
              value={selectedModel || ''}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={modelsLoading}
            >
              <option key="placeholder" value="">Select a model...</option>
              {/* Ollama Models */}
              {ollamaModels.length > 0 && (
                <optgroup key="ollama-models" label="🦙 Ollama Models">
                  {ollamaModels.map((model, index) => (
                    <option key={`ollama-${model.id || index}`} value={model.id}>
                      {model.name} ({model.size})
                    </option>
                  ))}
                </optgroup>
              )}
              {/* Local Models */}
              {availableModels.filter(m => m.source === 'local').length > 0 && (
                <optgroup key="local-models" label="Local Models">
                  {availableModels
                    .filter(m => m.source === 'local')
                    .map((model, index) => (
                      <option key={`local-${model.id || index}`} value={model.id}>
                        {model.name}
                      </option>
                    ))}
                </optgroup>
              )}
              {/* API Models */}
              {availableModels.filter(m => m.source === 'api').length > 0 && (
                <optgroup key="api-models" label="API Models">
                  {availableModels
                    .filter(m => m.source === 'api')
                    .map((model, index) => (
                      <option key={`api-${model.id || index}`} value={model.id}>
                        {model.name} ({model.provider})
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
          )}
        </div>

        {/* Session Tabs */}
        {chatSessions.length > 0 && (
          <div className="session-tabs">
            <div className="tabs-container">
              {chatSessions.map((session) => (
                <div
                  key={session.id}
                  className={`session-tab ${session.id === activeSessionId ? 'active' : ''}`}
                  onClick={() => switchSession(session.id)}
                >
                  <span className="tab-title" title={session.title}>
                    {session.title}
                  </span>
                  <span className="tab-model" title={session.model}>
                    {session.model?.split('-')[0] || 'No model'}
                  </span>
                  <span className="tab-count">{session.messages.length}</span>
                  <button
                    className="tab-close"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (chatSessions.length > 1 || confirm('Delete this session?')) {
                        deleteSession(session.id);
                      }
                    }}
                    title="Close session"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat History Panel */}
        {showChatList && (
          <div className="chat-history-panel">
            <div className="panel-header">
              <h3>📜 Chat History</h3>
              <button onClick={() => setShowChatList(false)} className="close-button">✕</button>
            </div>
            <div className="chat-list">
              {previousChats.length === 0 ? (
                <p className="no-chats">No previous chats</p>
              ) : (
                previousChats.map(chat => (
                  <div key={chat.id} className="chat-item">
                    <div className="chat-info">
                      <div className="chat-title">{chat.title}</div>
                      <div className="chat-meta">
                        {chat.messageCount} messages • {new Date(chat.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="chat-actions">
                      <button
                        onClick={() => loadPreviousChat(chat.id)}
                        className="action-button load"
                        title="Load chat"
                      >
                        📂 Load
                      </button>
                      <button
                        onClick={() => continueFromPreviousChat(chat.id)}
                        className="action-button continue"
                        title="Continue with summary"
                        disabled={isSummarizing}
                      >
                        {isSummarizing ? '⏳' : '➡️'} Continue
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Ollama Models Panel */}
        {showOllamaModels && (
          <div className="ollama-panel">
            <OllamaModelList 
              onModelSelect={(model) => {
                console.log('[TextGeneration] Selected Ollama model:', model);
                setSelectedModel(model.id); // model.id already has 'ollama-' prefix
                loadOllamaModels(); // Reload to update dropdown
                setShowOllamaModels(false);
              }}
            />
          </div>
        )}

        {/* Parameters Panel */}
        {showParameters && (
          <div className="parameters-panel">
            <h3>Generation Parameters</h3>
            <div className="parameter-grid">
              <div className="parameter-item">
                <label>Temperature: {parameters.temperature}</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={parameters.temperature}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    temperature: parseFloat(e.target.value)
                  }))}
                />
              </div>
              <div className="parameter-item">
                <label>Max Tokens: {parameters.maxTokens}</label>
                <input
                  type="number"
                  min="1"
                  max="8192"
                  value={parameters.maxTokens}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    maxTokens: parseInt(e.target.value) || 2048
                  }))}
                />
              </div>
              <div className="parameter-item">
                <label>Top P: {parameters.topP}</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={parameters.topP}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    topP: parseFloat(e.target.value)
                  }))}
                />
              </div>
              <div className="parameter-item">
                <label>Top K: {parameters.topK}</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={parameters.topK}
                  onChange={(e) => setParameters(prev => ({
                    ...prev,
                    topK: parseInt(e.target.value) || 40
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        {/* Conversation Display */}
        <div className="conversation-container">
          {conversation.length === 0 ? (
            <div className="empty-state">
              <p>Start a conversation by typing a message below.</p>
              <p className="empty-state-hint">Select a model to begin generating text.</p>
            </div>
          ) : (
            <div className="conversation-messages">
              {conversation.map(message => (
                <div
                  key={message.id}
                  className={`message message-${message.role}`}
                >
                  <div className="message-header">
                    <span className="message-role">
                      {message.role === 'user' ? '👤 You' : 
                       message.role === 'assistant' ? '🤖 Assistant' : '⚠️ Error'}
                    </span>
                    <span className="message-timestamp">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="message-content">
                    {formatText(message.content)}
                  </div>
                </div>
              ))}
              {isGenerating && (
                <div className="message message-assistant generating">
                  <div className="message-header">
                    <span className="message-role">🤖 Assistant</span>
                  </div>
                  <div className="message-content">
                    <span className="typing-indicator">●●●</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Input Form - Inside Chat Container */}
          <form onSubmit={handleSendMessage} className="message-input-form">
            <textarea
              className="message-input"
              placeholder="Type your message..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              rows={2}
              disabled={isGenerating || !selectedModel}
            />
            <button
              type="submit"
              className="send-button"
              disabled={isGenerating || !inputMessage.trim() || !selectedModel}
              title="Send message"
            >
              {isGenerating ? '⏳' : '📤'} 
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default TextGenerationSection;

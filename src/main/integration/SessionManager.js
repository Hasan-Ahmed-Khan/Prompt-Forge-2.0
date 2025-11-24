/**
 * Session Manager
 * Manages chat sessions with workflow integration
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const { v4: uuidv4 } = require('uuid');

class SessionManager {
  constructor(services, options = {}) {
    this.workflowService = services.workflowService;
    this.backwardCompatibility = services.backwardCompatibility;
    const userDataPath = options.userDataPath || (app && app.getPath ? app.getPath('userData') : './test-data');
    this.sessionsPath = options.sessionsPath || path.join(userDataPath, 'sessions');
    this.sessions = new Map();
    this.activeSessionId = null;
    
    this.ensureSessionsDirectory();
    this.loadSessions();
  }

  /**
   * Ensure sessions directory exists
   */
  ensureSessionsDirectory() {
    if (!fs.existsSync(this.sessionsPath)) {
      fs.mkdirSync(this.sessionsPath, { recursive: true });
    }
  }

  /**
   * Load all sessions
   */
  loadSessions() {
    try {
      const files = fs.readdirSync(this.sessionsPath);
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(this.sessionsPath, file);
          const data = fs.readFileSync(filePath, 'utf8');
          const session = JSON.parse(data);
          
          // Migrate legacy sessions
          if (!session.version || session.version < '2.0') {
            const migrated = this.backwardCompatibility.migrateSessionData(session);
            this.sessions.set(migrated.id, migrated);
            this.saveSession(migrated.id);
          } else {
            this.sessions.set(session.id, session);
          }
        }
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  }

  /**
   * Create new session
   */
  createSession(name = 'New Session') {
    const session = {
      id: uuidv4(),
      name,
      messages: [],
      workflows: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      version: '2.0',
      metadata: {
        totalGenerations: 0,
        totalTokens: 0,
        mode: 'simple',
      },
    };

    this.sessions.set(session.id, session);
    this.saveSession(session.id);
    this.activeSessionId = session.id;
    
    return session;
  }

  /**
   * Get session by ID
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Get all sessions
   */
  getAllSessions() {
    return Array.from(this.sessions.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Get active session
   */
  getActiveSession() {
    if (!this.activeSessionId) {
      const sessions = this.getAllSessions();
      if (sessions.length > 0) {
        this.activeSessionId = sessions[0].id;
      } else {
        return this.createSession();
      }
    }
    return this.getSession(this.activeSessionId);
  }

  /**
   * Set active session
   */
  setActiveSession(sessionId) {
    if (this.sessions.has(sessionId)) {
      this.activeSessionId = sessionId;
      return true;
    }
    return false;
  }

  /**
   * Add message to session
   */
  addMessage(sessionId, message) {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const messageWithId = {
      id: uuidv4(),
      timestamp: Date.now(),
      ...message,
    };

    session.messages.push(messageWithId);
    session.updatedAt = Date.now();
    
    // Update metadata
    if (message.type === 'generation') {
      session.metadata.totalGenerations++;
    }

    this.saveSession(sessionId);
    return messageWithId;
  }

  /**
   * Add workflow execution to session
   */
  addWorkflowExecution(sessionId, workflowExecution) {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!session.workflows) {
      session.workflows = [];
    }

    session.workflows.push({
      id: workflowExecution.prompt_id,
      workflow: workflowExecution.workflow,
      status: workflowExecution.status,
      results: workflowExecution.results,
      timestamp: Date.now(),
    });

    session.updatedAt = Date.now();
    this.saveSession(sessionId);
  }

  /**
   * Update session name
   */
  updateSessionName(sessionId, name) {
    const session = this.getSession(sessionId);
    if (!session) {
      return false;
    }

    session.name = name;
    session.updatedAt = Date.now();
    this.saveSession(sessionId);
    return true;
  }

  /**
   * Delete session
   */
  deleteSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) {
      return false;
    }

    this.sessions.delete(sessionId);
    
    // Delete session file
    const filePath = path.join(this.sessionsPath, `${sessionId}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // If this was the active session, switch to another
    if (this.activeSessionId === sessionId) {
      const sessions = this.getAllSessions();
      this.activeSessionId = sessions.length > 0 ? sessions[0].id : null;
    }

    return true;
  }

  /**
   * Clear session messages
   */
  clearSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) {
      return false;
    }

    session.messages = [];
    session.workflows = [];
    session.updatedAt = Date.now();
    session.metadata.totalGenerations = 0;
    session.metadata.totalTokens = 0;
    
    this.saveSession(sessionId);
    return true;
  }

  /**
   * Save session to disk
   */
  saveSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) {
      return false;
    }

    try {
      const filePath = path.join(this.sessionsPath, `${sessionId}.json`);
      fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error saving session:', error);
      return false;
    }
  }

  /**
   * Export session
   */
  exportSession(sessionId, exportPath) {
    const session = this.getSession(sessionId);
    if (!session) {
      return false;
    }

    try {
      const exportData = {
        ...session,
        exportedAt: Date.now(),
        version: '2.0',
      };
      
      fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error exporting session:', error);
      return false;
    }
  }

  /**
   * Import session
   */
  importSession(importPath) {
    try {
      const data = fs.readFileSync(importPath, 'utf8');
      const importedSession = JSON.parse(data);
      
      // Generate new ID to avoid conflicts
      const newId = uuidv4();
      const session = {
        ...importedSession,
        id: newId,
        importedAt: Date.now(),
      };

      // Migrate if needed
      if (!session.version || session.version < '2.0') {
        const migrated = this.backwardCompatibility.migrateSessionData(session);
        this.sessions.set(migrated.id, migrated);
        this.saveSession(migrated.id);
        return migrated;
      }

      this.sessions.set(newId, session);
      this.saveSession(newId);
      return session;
    } catch (error) {
      console.error('Error importing session:', error);
      return null;
    }
  }

  /**
   * Get session statistics
   */
  getSessionStatistics(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) {
      return null;
    }

    return {
      id: session.id,
      name: session.name,
      messageCount: session.messages.length,
      workflowCount: session.workflows?.length || 0,
      totalGenerations: session.metadata.totalGenerations,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      duration: Date.now() - session.createdAt,
    };
  }

  /**
   * Search sessions
   */
  searchSessions(query) {
    const results = [];
    const lowerQuery = query.toLowerCase();

    for (const session of this.sessions.values()) {
      if (session.name.toLowerCase().includes(lowerQuery)) {
        results.push(session);
        continue;
      }

      // Search in messages
      const hasMatchingMessage = session.messages.some(msg => 
        msg.content?.toLowerCase().includes(lowerQuery) ||
        msg.prompt?.toLowerCase().includes(lowerQuery)
      );

      if (hasMatchingMessage) {
        results.push(session);
      }
    }

    return results.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Auto-save all sessions
   */
  autoSaveAll() {
    for (const sessionId of this.sessions.keys()) {
      this.saveSession(sessionId);
    }
  }
}

module.exports = SessionManager;

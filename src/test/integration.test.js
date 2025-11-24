/**
 * Integration Tests
 * Tests for backward compatibility and integration services
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import BackwardCompatibility from '../main/integration/BackwardCompatibility';
import ConfigurationManager from '../main/integration/ConfigurationManager';
import SessionManager from '../main/integration/SessionManager';
import fs from 'fs';
import path from 'path';
// Mock electron app
vi.mock('electron', () => ({
  app: {
    getPath: () => path.join(__dirname, 'test-data'),
  },
}));

describe('BackwardCompatibility', () => {
  let backwardCompatibility;
  let mockServices;

  beforeEach(() => {
    mockServices = {
      modelRegistry: {
        getAllModels: () => [],
      },
      workflowService: {},
      resourceManager: {},
    };
    backwardCompatibility = new BackwardCompatibility(mockServices);
  });

  it('should convert chat message to workflow', () => {
    const message = {
      prompt: 'a beautiful landscape',
      negativePrompt: 'blurry, low quality',
      options: {
        width: 512,
        height: 512,
        steps: 20,
      },
    };

    const workflow = backwardCompatibility.convertChatMessageToWorkflow(message);
    
    expect(workflow).toBeDefined();
    expect(workflow['1'].class_type).toBe('CheckpointLoaderSimple');
    expect(workflow['2'].class_type).toBe('CLIPTextEncode');
    expect(workflow['2'].inputs.text).toBe('a beautiful landscape');
    expect(workflow['3'].inputs.text).toBe('blurry, low quality');
    expect(workflow['5'].class_type).toBe('KSampler');
    expect(workflow['5'].inputs.steps).toBe(20);
  });

  it('should convert workflow result to chat format', () => {
    const workflowResult = {
      outputs: {
        '7': {
          images: ['image1.png', 'image2.png'],
        },
      },
      workflow: {
        '2': {
          inputs: {
            text: 'test prompt',
          },
        },
        '5': {
          inputs: {
            seed: 12345,
          },
        },
        '1': {
          inputs: {
            ckpt_name: 'test-model.safetensors',
          },
        },
      },
    };

    const chatResult = backwardCompatibility.convertWorkflowResultToChat(workflowResult);
    
    expect(chatResult.type).toBe('image');
    expect(chatResult.images).toEqual(['image1.png', 'image2.png']);
    expect(chatResult.metadata.prompt).toBe('test prompt');
    expect(chatResult.metadata.seed).toBe(12345);
    expect(chatResult.metadata.model).toBe('test-model.safetensors');
  });

  it('should migrate legacy session data', () => {
    const legacySession = {
      id: 'test-session',
      messages: [
        {
          prompt: 'test',
          type: 'generation',
        },
      ],
      createdAt: Date.now(),
    };

    const migrated = backwardCompatibility.migrateSessionData(legacySession);
    
    expect(migrated.id).toBe('test-session');
    expect(migrated.metadata.version).toBe('2.0');
    expect(migrated.metadata.migrated).toBe(true);
    expect(migrated.messages[0].workflow).toBeDefined();
  });

  it('should normalize model paths', () => {
    const oldPath = 'model.safetensors';
    const normalized = backwardCompatibility.normalizeModelPath(oldPath);
    expect(normalized).toBe('models/checkpoints/model.safetensors');

    const newPath = 'models/checkpoints/model.safetensors';
    const alreadyNormalized = backwardCompatibility.normalizeModelPath(newPath);
    expect(alreadyNormalized).toBe('models/checkpoints/model.safetensors');
  });

  it('should check feature availability', () => {
    expect(backwardCompatibility.isFeatureAvailable('workflow_editor')).toBe(true);
    expect(backwardCompatibility.isFeatureAvailable('simple_mode')).toBe(true);
    expect(backwardCompatibility.isFeatureAvailable('nonexistent_feature')).toBe(false);
  });

  it('should provide compatibility info', () => {
    const info = backwardCompatibility.getCompatibilityInfo();
    
    expect(info.version).toBe('2.0.0');
    expect(info.legacySupport).toBe(true);
    expect(info.supportedFormats).toContain('.safetensors');
    expect(info.supportedBackends).toContain('diffusers');
  });
});

describe('ConfigurationManager', () => {
  let configManager;
  let testConfigPath;

  beforeEach(() => {
    testConfigPath = path.join(__dirname, 'test-data', 'test-config.json');
    configManager = new ConfigurationManager({
      configPath: testConfigPath,
      userDataPath: path.join(__dirname, 'test-data')
    });
  });

  afterEach(() => {
    if (fs.existsSync(testConfigPath)) {
      fs.unlinkSync(testConfigPath);
    }
  });

  it('should load default configuration', () => {
    const config = configManager.getDefaultConfiguration();
    
    expect(config.version).toBe('2.0.0');
    expect(config.general).toBeDefined();
    expect(config.ui).toBeDefined();
    expect(config.workflow).toBeDefined();
  });

  it('should get and set configuration values', () => {
    configManager.set('ui.theme', 'light');
    expect(configManager.get('ui.theme')).toBe('light');

    configManager.set('workflow.maxConcurrentExecutions', 2);
    expect(configManager.get('workflow.maxConcurrentExecutions')).toBe(2);
  });

  it('should get nested configuration with default', () => {
    const value = configManager.get('nonexistent.key', 'default');
    expect(value).toBe('default');
  });

  it('should save and load configuration', () => {
    configManager.set('ui.theme', 'dark');
    configManager.saveConfiguration();

    const newManager = new ConfigurationManager();
    newManager.configPath = testConfigPath;
    newManager.config = newManager.loadConfiguration();

    expect(newManager.get('ui.theme')).toBe('dark');
  });

  it('should reset to defaults', () => {
    configManager.set('ui.theme', 'light');
    expect(configManager.get('ui.theme')).toBe('light');
    
    configManager.reset();
    
    // After reset, config should be back to defaults
    const defaultConfig = configManager.getDefaultConfiguration();
    // The config object should be reset
    expect(configManager.config.ui.theme).toBe(defaultConfig.ui.theme);
  });

  it('should merge configurations deeply', () => {
    const target = {
      a: { b: 1, c: 2 },
      d: 3,
    };
    const source = {
      a: { b: 10, e: 4 },
      f: 5,
    };

    const merged = configManager.mergeDeep(target, source);
    
    expect(merged.a.b).toBe(10);
    expect(merged.a.c).toBe(2);
    expect(merged.a.e).toBe(4);
    expect(merged.d).toBe(3);
    expect(merged.f).toBe(5);
  });
});

describe('SessionManager', () => {
  let sessionManager;
  let mockServices;
  let testSessionsPath;

  beforeEach(() => {
    testSessionsPath = path.join(__dirname, 'test-data', 'sessions');
    
    mockServices = {
      workflowService: {},
      backwardCompatibility: {
        migrateSessionData: (session) => ({
          ...session,
          version: '2.0',
          metadata: { migrated: true },
        }),
      },
    };

    sessionManager = new SessionManager(mockServices, {
      sessionsPath: testSessionsPath,
      userDataPath: path.join(__dirname, 'test-data')
    });
    sessionManager.sessions.clear();
  });

  afterEach(() => {
    if (fs.existsSync(testSessionsPath)) {
      const files = fs.readdirSync(testSessionsPath);
      for (const file of files) {
        fs.unlinkSync(path.join(testSessionsPath, file));
      }
      fs.rmdirSync(testSessionsPath);
    }
  });

  it('should create new session', () => {
    const session = sessionManager.createSession('Test Session');
    
    expect(session.id).toBeDefined();
    expect(session.name).toBe('Test Session');
    expect(session.messages).toEqual([]);
    expect(session.version).toBe('2.0');
  });

  it('should get session by ID', () => {
    const session = sessionManager.createSession('Test');
    const retrieved = sessionManager.getSession(session.id);
    
    expect(retrieved).toEqual(session);
  });

  it('should get all sessions sorted by update time', () => {
    const session1 = sessionManager.createSession('Session 1');
    const session2 = sessionManager.createSession('Session 2');
    
    const sessions = sessionManager.getAllSessions();
    
    expect(sessions.length).toBe(2);
    expect(sessions[0].id).toBe(session2.id); // Most recent first
  });

  it('should set and get active session', () => {
    const session = sessionManager.createSession('Active');
    sessionManager.setActiveSession(session.id);
    
    const active = sessionManager.getActiveSession();
    expect(active.id).toBe(session.id);
  });

  it('should add message to session', () => {
    const session = sessionManager.createSession('Test');
    const message = {
      type: 'user',
      content: 'Hello',
    };

    const added = sessionManager.addMessage(session.id, message);
    
    expect(added.id).toBeDefined();
    expect(added.content).toBe('Hello');
    expect(added.timestamp).toBeDefined();

    const updated = sessionManager.getSession(session.id);
    expect(updated.messages.length).toBe(1);
  });

  it('should update session name', () => {
    const session = sessionManager.createSession('Old Name');
    sessionManager.updateSessionName(session.id, 'New Name');
    
    const updated = sessionManager.getSession(session.id);
    expect(updated.name).toBe('New Name');
  });

  it('should delete session', () => {
    const session = sessionManager.createSession('To Delete');
    const deleted = sessionManager.deleteSession(session.id);
    
    expect(deleted).toBe(true);
    expect(sessionManager.getSession(session.id)).toBeUndefined();
  });

  it('should clear session messages', () => {
    const session = sessionManager.createSession('Test');
    sessionManager.addMessage(session.id, { type: 'user', content: 'Test' });
    
    sessionManager.clearSession(session.id);
    
    const cleared = sessionManager.getSession(session.id);
    expect(cleared.messages.length).toBe(0);
  });

  it('should get session statistics', () => {
    const session = sessionManager.createSession('Stats Test');
    sessionManager.addMessage(session.id, { type: 'user', content: 'Test 1' });
    sessionManager.addMessage(session.id, { type: 'user', content: 'Test 2' });
    
    const stats = sessionManager.getSessionStatistics(session.id);
    
    expect(stats.messageCount).toBe(2);
    expect(stats.name).toBe('Stats Test');
    expect(stats.duration).toBeGreaterThan(0);
  });

  it('should search sessions', () => {
    sessionManager.createSession('Test Session 1');
    sessionManager.createSession('Another Session');
    sessionManager.createSession('Test Session 2');
    
    const results = sessionManager.searchSessions('test');
    
    expect(results.length).toBe(2);
    expect(results.every(s => s.name.toLowerCase().includes('test'))).toBe(true);
  });
});

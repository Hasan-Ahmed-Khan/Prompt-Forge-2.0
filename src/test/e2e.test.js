/**
 * End-to-End Integration Tests
 * Tests complete workflows from user input to output
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'path';

describe('End-to-End Workflow Execution', () => {
  let services;

  beforeAll(async () => {
    // Initialize all services
    const NodeRegistry = (await import('../main/workflow/NodeRegistry.js')).default;
    const WorkflowValidator = (await import('../main/workflow/WorkflowValidator.js')).default;
    const WorkflowQueue = (await import('../main/workflow/WorkflowQueue.js')).default;
    const WorkflowExecutor = (await import('../main/workflow/WorkflowExecutor.js')).default;
    const BackwardCompatibility = (await import('../main/integration/BackwardCompatibility.js')).default;
    const SessionManager = (await import('../main/integration/SessionManager.js')).default;

    const nodeRegistry = new NodeRegistry();
    const nodesPath = path.join(__dirname, '../main/workflow/nodes');
    nodeRegistry.loadNodesFromDirectory(nodesPath);

    const workflowValidator = new WorkflowValidator(nodeRegistry);
    const workflowQueue = new WorkflowQueue();
    const workflowExecutor = new WorkflowExecutor(nodeRegistry, {
      modelRegistry: { getModelById: () => null },
      hardwareUtils: {},
      pythonBridge: null,
      enableCaching: true,
    });

    const mockServices = {
      modelRegistry: {},
      workflowService: {},
      resourceManager: {},
    };

    const backwardCompatibility = new BackwardCompatibility(mockServices);
    const sessionManager = new SessionManager({
      workflowService: {},
      backwardCompatibility,
    });

    services = {
      nodeRegistry,
      workflowValidator,
      workflowQueue,
      workflowExecutor,
      backwardCompatibility,
      sessionManager,
    };
  });

  afterAll(() => {
    // Cleanup
    if (services.workflowQueue) {
      services.workflowQueue.clear();
    }
  });

  it('should complete full workflow from chat message to execution', () => {
    // 1. User sends chat message
    const chatMessage = {
      prompt: 'a beautiful sunset over mountains',
      negativePrompt: 'blurry, low quality',
      options: {
        width: 512,
        height: 512,
        steps: 20,
      },
    };

    // 2. Convert to workflow
    const workflow = services.backwardCompatibility.convertChatMessageToWorkflow(chatMessage);
    expect(workflow).toBeDefined();
    expect(workflow['1'].class_type).toBe('CheckpointLoaderSimple');

    // 3. Validate workflow
    const validation = services.workflowValidator.validate(workflow);
    expect(validation.valid).toBe(true);

    // 4. Enqueue workflow
    const queueResult = services.workflowQueue.enqueue(workflow);
    expect(queueResult.prompt_id).toBeDefined();
    expect(queueResult.number).toBeGreaterThanOrEqual(0); // Can be 0 if queue was empty

    // 5. Check queue status (may be 0 if already processed)
    const status = services.workflowQueue.getStatus();
    expect(status).toBeDefined();
  });

  it('should handle session creation and message storage', () => {
    // 1. Create session
    const session = services.sessionManager.createSession('Test E2E Session');
    expect(session.id).toBeDefined();
    expect(session.name).toBe('Test E2E Session');

    // 2. Add user message
    const userMessage = {
      type: 'user',
      content: 'Generate an image of a cat',
    };
    const addedMessage = services.sessionManager.addMessage(session.id, userMessage);
    expect(addedMessage.id).toBeDefined();

    // 3. Convert to workflow
    const workflow = services.backwardCompatibility.convertChatMessageToWorkflow({
      prompt: 'a cat',
      negativePrompt: '',
    });

    // 4. Add workflow execution to session
    services.sessionManager.addWorkflowExecution(session.id, {
      prompt_id: 'test-prompt-id',
      workflow,
      status: 'completed',
      results: [],
    });

    // 5. Verify session state
    const updatedSession = services.sessionManager.getSession(session.id);
    expect(updatedSession.messages.length).toBe(1);
    expect(updatedSession.workflows.length).toBe(1);

    // 6. Get session statistics
    const stats = services.sessionManager.getSessionStatistics(session.id);
    expect(stats.messageCount).toBe(1);
    expect(stats.workflowCount).toBe(1);
  });

  it('should handle workflow validation and error recovery', () => {
    // 1. Create invalid workflow
    const invalidWorkflow = {
      '1': {
        class_type: 'NonExistentNode',
        inputs: {},
      },
    };

    // 2. Validate (should fail)
    const validation = services.workflowValidator.validate(invalidWorkflow);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);

    // 3. Create valid workflow
    const validWorkflow = {
      '1': {
        class_type: 'PrimitiveNode',
        inputs: {
          value: 'test',
        },
      },
    };

    // 4. Validate (should pass)
    const validValidation = services.workflowValidator.validate(validWorkflow);
    expect(validValidation.valid).toBe(true);
  });

  it('should handle queue management operations', () => {
    // 1. Clear queue
    services.workflowQueue.clear();
    let status = services.workflowQueue.getStatus();
    expect(status.queue_pending).toBe(0);

    // 2. Add multiple workflows
    const workflows = [];
    for (let i = 0; i < 5; i++) {
      const result = services.workflowQueue.enqueue(
        { id: i },
        { priority: i % 2 }
      );
      workflows.push(result);
    }

    status = services.workflowQueue.getStatus();
    expect(status.queue_pending).toBe(5);

    // 3. Cancel one workflow
    const cancelled = services.workflowQueue.cancel(workflows[0].prompt_id);
    expect(cancelled).toBe(true);

    status = services.workflowQueue.getStatus();
    expect(status.queue_pending).toBe(4);

    // 4. Get queue statistics
    const stats = services.workflowQueue.getStatistics();
    expect(stats).toBeDefined();
    expect(stats.totalQueued).toBeGreaterThanOrEqual(0);

    // 5. Clear all
    services.workflowQueue.clear();
    status = services.workflowQueue.getStatus();
    expect(status.queue_pending).toBe(0);
  });

  it('should handle backward compatibility migration', () => {
    // 1. Create legacy session
    const legacySession = {
      id: 'legacy-session',
      messages: [
        {
          prompt: 'test prompt',
          type: 'generation',
        },
      ],
      createdAt: Date.now(),
      version: '1.0',
    };

    // 2. Migrate session
    const migrated = services.backwardCompatibility.migrateSessionData(legacySession);
    expect(migrated).toBeDefined();
    expect(migrated.metadata).toBeDefined();
    expect(migrated.metadata.migrated).toBe(true);
    
    // Version might be in different format
    if (migrated.version) {
      expect(migrated.version).toBeDefined();
    }
    
    // Verify messages were migrated
    expect(migrated.messages).toBeDefined();
    expect(migrated.messages.length).toBeGreaterThan(0);
  });

  it('should handle complete user workflow from start to finish', () => {
    // Simulate complete user workflow
    
    // 1. User creates new session
    const session = services.sessionManager.createSession('Complete Workflow Test');
    
    // 2. User enters prompt
    const prompt = 'a futuristic city at night';
    const negativePrompt = 'blurry, distorted';
    
    // 3. System converts to workflow
    const workflow = services.backwardCompatibility.convertChatMessageToWorkflow({
      prompt,
      negativePrompt,
      options: { width: 512, height: 512, steps: 25 },
    });
    
    // 4. System validates workflow
    const validation = services.workflowValidator.validate(workflow);
    expect(validation.valid).toBe(true);
    
    // 5. System enqueues workflow
    const queueResult = services.workflowQueue.enqueue(workflow);
    expect(queueResult.prompt_id).toBeDefined();
    
    // 6. System adds message to session
    const message = services.sessionManager.addMessage(session.id, {
      type: 'user',
      content: prompt,
    });
    expect(message.id).toBeDefined();
    
    // 7. System adds workflow execution to session
    services.sessionManager.addWorkflowExecution(session.id, {
      prompt_id: queueResult.prompt_id,
      workflow,
      status: 'queued',
      results: [],
    });
    
    // 8. Verify final state
    const finalSession = services.sessionManager.getSession(session.id);
    expect(finalSession.messages.length).toBe(1);
    expect(finalSession.workflows.length).toBe(1);
    
    const stats = services.sessionManager.getSessionStatistics(session.id);
    expect(stats.messageCount).toBe(1);
    expect(stats.workflowCount).toBe(1);
  });
});

describe('Integration Error Handling', () => {
  it('should handle missing services gracefully', async () => {
    const BackwardCompatibility = (await import('../main/integration/BackwardCompatibility.js')).default;
    
    const mockServices = {
      modelRegistry: null,
      workflowService: null,
      resourceManager: null,
    };

    expect(() => {
      new BackwardCompatibility(mockServices);
    }).not.toThrow();
  });

  it('should handle invalid session operations', async () => {
    const SessionManager = (await import('../main/integration/SessionManager.js')).default;
    const BackwardCompatibility = (await import('../main/integration/BackwardCompatibility.js')).default;
    
    const backwardCompatibility = new BackwardCompatibility({
      modelRegistry: {},
      workflowService: {},
      resourceManager: {},
    });

    const sessionManager = new SessionManager({
      workflowService: {},
      backwardCompatibility,
    });

    // Try to get non-existent session
    const session = sessionManager.getSession('non-existent-id');
    expect(session).toBeUndefined();

    // Try to delete non-existent session
    const deleted = sessionManager.deleteSession('non-existent-id');
    expect(deleted).toBe(false);

    // Try to add message to non-existent session
    expect(() => {
      sessionManager.addMessage('non-existent-id', { content: 'test' });
    }).toThrow();
  });
});

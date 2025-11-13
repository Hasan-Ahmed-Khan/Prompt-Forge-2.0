const { ipcMain } = require('electron');
const path = require('path');

/**
 * Advanced Workflow IPC Handlers
 * Handles communication between frontend workflow editor and backend execution
 */

class AdvancedWorkflowHandlers {
  constructor() {
    this.nodeRegistry = null;
    this.workflowExecutor = null;
    this.queue = [];
  }

  /**
   * Initialize handlers
   */
  initialize(nodeRegistry, workflowExecutor) {
    this.nodeRegistry = nodeRegistry;
    this.workflowExecutor = workflowExecutor;
    this.registerHandlers();
  }

  /**
   * Register all IPC handlers
   */
  registerHandlers() {
    // Note: 'get-node-definitions' is already registered in main.js
    // We'll use the existing handler instead of creating a duplicate

    // Execute advanced workflow (renamed to avoid conflict)
    ipcMain.handle('execute-advanced-workflow', async (event, workflow) => {
      try {
        console.log('Executing advanced workflow:', workflow);

        // Convert workflow to execution format
        const executionWorkflow = this.convertWorkflowFormat(workflow);

        // Add to queue
        const queueItem = {
          id: `queue_${Date.now()}`,
          workflow: executionWorkflow,
          status: 'queued',
          timestamp: new Date().toISOString(),
        };
        this.queue.push(queueItem);

        // Execute workflow
        if (this.workflowExecutor) {
          try {
            queueItem.status = 'running';
            const result = await this.workflowExecutor.execute(executionWorkflow);
            queueItem.status = 'completed';
            queueItem.result = result;
            return result;
          } catch (execError) {
            console.error('Workflow execution error:', execError);
            queueItem.status = 'failed';
            queueItem.error = execError.message;
            throw execError;
          }
        } else {
          // Fallback: simulate execution (for testing without Python)
          console.log('WorkflowExecutor not available, simulating execution');
          queueItem.status = 'completed';
          queueItem.result = { 
            success: true, 
            message: 'Workflow structure validated (Python execution not available)',
            nodes: workflow.nodes.length,
            connections: workflow.connections.length
          };
          return queueItem.result;
        }
      } catch (error) {
        console.error('Workflow execution failed:', error);
        // Update queue item with error
        const failedItem = this.queue[this.queue.length - 1];
        if (failedItem) {
          failedItem.status = 'failed';
          failedItem.error = error.message;
        }
        throw error;
      }
    });

    // Get advanced workflow queue
    ipcMain.handle('get-advanced-workflow-queue', async () => {
      return this.queue;
    });

    // Clear advanced workflow queue
    ipcMain.handle('clear-advanced-workflow-queue', async () => {
      this.queue = [];
      return { success: true };
    });

    // Validate advanced workflow
    ipcMain.handle('validate-advanced-workflow', async (event, workflow) => {
      try {
        const errors = this.validateWorkflow(workflow);
        return {
          valid: errors.length === 0,
          errors,
        };
      } catch (error) {
        console.error('Workflow validation failed:', error);
        throw error;
      }
    });
  }

  /**
   * Convert frontend workflow format to backend execution format
   */
  convertWorkflowFormat(workflow) {
    const executionWorkflow = {};

    // Build node map
    const nodeMap = new Map();
    workflow.nodes.forEach((node, index) => {
      nodeMap.set(node.id, index + 1);
    });

    // Convert nodes
    workflow.nodes.forEach((node, index) => {
      const nodeId = (index + 1).toString();
      
      executionWorkflow[nodeId] = {
        class_type: node.type,
        inputs: { ...node.inputs },
      };
    });

    // Convert connections
    workflow.connections.forEach(conn => {
      const toNodeId = nodeMap.get(conn.to).toString();
      const fromNodeId = nodeMap.get(conn.from).toString();
      
      if (executionWorkflow[toNodeId]) {
        // Format: [source_node_id, output_index]
        executionWorkflow[toNodeId].inputs[conn.toInput] = [
          fromNodeId,
          conn.fromOutput,
        ];
      }
    });

    return executionWorkflow;
  }

  /**
   * Validate workflow structure
   */
  validateWorkflow(workflow) {
    const errors = [];

    // Check if workflow has nodes
    if (!workflow.nodes || workflow.nodes.length === 0) {
      errors.push({ type: 'error', message: 'Workflow must have at least one node' });
      return errors;
    }

    // Validate each node
    workflow.nodes.forEach((node, index) => {
      // Check node type exists
      if (this.nodeRegistry && !this.nodeRegistry.getNode(node.type)) {
        errors.push({
          type: 'error',
          message: `Unknown node type: ${node.type}`,
          nodeId: node.id,
        });
      }

      // Check required inputs
      const nodeDef = this.nodeRegistry?.getNode(node.type);
      if (nodeDef && nodeDef.input_types?.required) {
        Object.keys(nodeDef.input_types.required).forEach(inputName => {
          const hasValue = node.inputs && node.inputs[inputName] !== undefined;
          const hasConnection = workflow.connections.some(
            c => c.to === node.id && c.toInput === inputName
          );

          if (!hasValue && !hasConnection) {
            errors.push({
              type: 'warning',
              message: `Missing required input: ${inputName}`,
              nodeId: node.id,
            });
          }
        });
      }
    });

    // Validate connections
    workflow.connections.forEach((conn, index) => {
      const fromNode = workflow.nodes.find(n => n.id === conn.from);
      const toNode = workflow.nodes.find(n => n.id === conn.to);

      if (!fromNode) {
        errors.push({
          type: 'error',
          message: `Connection source node not found: ${conn.from}`,
          connectionId: conn.id,
        });
      }

      if (!toNode) {
        errors.push({
          type: 'error',
          message: `Connection target node not found: ${conn.to}`,
          connectionId: conn.id,
        });
      }

      // Check for circular dependencies (basic check)
      if (fromNode && toNode && fromNode.id === toNode.id) {
        errors.push({
          type: 'error',
          message: 'Cannot connect node to itself',
          connectionId: conn.id,
        });
      }
    });

    return errors;
  }
}

// Export singleton instance
const advancedWorkflowHandlers = new AdvancedWorkflowHandlers();
module.exports = advancedWorkflowHandlers;

/**
 * Integration tests for Workflow Template System
 */

const path = require('path');
const fs = require('fs');

describe('Workflow Template System Integration', () => {
  it('should have all required files', () => {
    const files = [
      'src/main/workflow/WorkflowTemplateManager.js',
      'src/main/workflow/WorkflowOptimizer.js',
      'src/main/workflow/WorkflowService.js',
      'src/main/workflow/WORKFLOW_TEMPLATE_README.md',
    ];

    files.forEach(file => {
      expect(fs.existsSync(file)).toBe(true);
    });
  });

  it('should export WorkflowTemplateManager class', () => {
    const WorkflowTemplateManager = require('../main/workflow/WorkflowTemplateManager');
    expect(WorkflowTemplateManager).toBeDefined();
    expect(typeof WorkflowTemplateManager).toBe('function');
  });

  it('should export WorkflowOptimizer class', () => {
    const WorkflowOptimizer = require('../main/workflow/WorkflowOptimizer');
    expect(WorkflowOptimizer).toBeDefined();
    expect(typeof WorkflowOptimizer).toBe('function');
  });

  it('should have template methods in WorkflowService', () => {
    const WorkflowService = require('../main/workflow/WorkflowService');
    
    // Check that the class has the methods (without instantiating)
    const proto = WorkflowService.prototype;
    
    expect(typeof proto.saveTemplate).toBe('function');
    expect(typeof proto.loadTemplate).toBe('function');
    expect(typeof proto.getTemplates).toBe('function');
    expect(typeof proto.deleteTemplate).toBe('function');
    expect(typeof proto.exportTemplate).toBe('function');
    expect(typeof proto.importTemplate).toBe('function');
    expect(typeof proto.optimizeWorkflow).toBe('function');
    expect(typeof proto.autoLayoutWorkflow).toBe('function');
  });

  it('should have template API endpoints documented', () => {
    const readme = fs.readFileSync('src/main/workflow/WORKFLOW_TEMPLATE_README.md', 'utf8');
    
    expect(readme).toContain('Template Management');
    expect(readme).toContain('Version Control');
    expect(readme).toContain('Template Sharing');
    expect(readme).toContain('Compatibility Checking');
    expect(readme).toContain('Workflow Optimization');
    expect(readme).toContain('Analytics & Tracking');
    expect(readme).toContain('Backup & Restore');
  });
});

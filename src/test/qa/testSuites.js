/**
 * Comprehensive Test Suite Registry
 * Organizes all test suites by functionality area
 */

export const testSuites = {
  // Core functionality tests
  core: {
    name: 'Core Functionality',
    tests: [
      'src/test/workflow.test.js',
      'src/test/workflowExecution.test.js',
      'src/test/workflowUtils.test.js',
      'src/test/nodeLibrary.test.js',
      'src/test/nodeOperations.test.js'
    ],
    critical: true
  },

  // Model management tests
  models: {
    name: 'Model Management',
    tests: [
      'src/test/modelManagement.test.js',
      'src/test/loraControlNet.test.js',
      'src/test/localLLM.test.js'
    ],
    critical: true
  },

  // Generation tests
  generation: {
    name: 'Content Generation',
    tests: [
      'src/test/imageProcessing.test.js',
      'src/test/videoGeneration.test.js',
      'src/test/promptToWorkflow.test.js',
      'src/test/visionModels.test.js'
    ],
    critical: true
  },

  // Workflow features
  workflowFeatures: {
    name: 'Workflow Features',
    tests: [
      'src/test/workflowFeatures.test.js',
      'src/test/workflowTemplate.test.js',
      'src/test/workflowTemplateIntegration.test.js',
      'src/test/workflowDebugger.test.js',
      'src/test/workflowOptimizer.test.js'
    ],
    critical: false
  },

  // Cross-modal workflows
  crossModal: {
    name: 'Cross-Modal Workflows',
    tests: [
      'src/test/crossModalWorkflows.test.js'
    ],
    critical: false
  },

  // User experience
  ux: {
    name: 'User Experience',
    tests: [
      'src/test/onboarding.test.js',
      'src/test/presetManagement.test.js',
      'src/test/components.test.jsx'
    ],
    critical: false
  },

  // System tests
  system: {
    name: 'System Integration',
    tests: [
      'src/test/database.test.js',
      'src/test/integration.test.js',
      'src/test/errorHandling.test.js'
    ],
    critical: true
  },

  // Performance tests
  performance: {
    name: 'Performance',
    tests: [
      'src/test/performance.test.js'
    ],
    critical: false
  },

  // E2E tests
  e2e: {
    name: 'End-to-End',
    tests: [
      'src/test/e2e.test.js',
      'src/test/e2e/app.spec.js'
    ],
    critical: true
  }
};

/**
 * Get all critical tests
 */
export function getCriticalTests() {
  return Object.values(testSuites)
    .filter(suite => suite.critical)
    .flatMap(suite => suite.tests);
}

/**
 * Get all tests
 */
export function getAllTests() {
  return Object.values(testSuites)
    .flatMap(suite => suite.tests);
}

/**
 * Get tests by suite name
 */
export function getTestsBySuite(suiteName) {
  return testSuites[suiteName]?.tests || [];
}

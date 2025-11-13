/**
 * IPC Handler Registry
 * Central documentation of all IPC handlers in the application
 * 
 * This file serves as a reference for all available IPC channels
 * and helps prevent missing handler errors.
 */

/**
 * All registered IPC handlers
 * Format: 'channel-name': 'description'
 */
const REGISTERED_HANDLERS = {
  // Configuration Handlers
  'get-config': 'Get a configuration value by key',
  'set-config': 'Set a configuration value',
  'get-all-config': 'Get all configuration values',
  'reset-config': 'Reset configuration to defaults',
  'export-config': 'Export configuration to file',
  'import-config': 'Import configuration from file',
  
  // Session Handlers
  'create-session': 'Create a new session',
  'get-session': 'Get session by ID',
  'get-all-sessions': 'Get all sessions',
  'get-active-session': 'Get the active session',
  'set-active-session': 'Set the active session',
  'add-message': 'Add a message to a session',
  'update-session-name': 'Update session name',
  'delete-session': 'Delete a session',
  'clear-session': 'Clear session messages',
  'export-session': 'Export session to file',
  'import-session': 'Import session from file',
  'get-session-statistics': 'Get session statistics',
  'search-sessions': 'Search sessions by query',
  
  // Backward Compatibility Handlers
  'convert-chat-to-workflow': 'Convert chat message to workflow',
  'get-compatibility-info': 'Get compatibility information',
  'is-feature-available': 'Check if feature is available',
  
  // Setup Handlers
  'get-setup-status': 'Get setup wizard status',
  'save-setup-status': 'Save setup wizard status',
  'update-setup-status': 'Update setup wizard status',
  'reset-setup': 'Reset setup wizard',
  'detect-hardware': 'Detect hardware capabilities',
  
  // Settings Handlers
  'get-settings': 'Get application settings',
  'save-settings': 'Save application settings',
  'save-api-key': 'Save API key for provider',
  'get-api-key': 'Get API key for provider',
  'get-api-config': 'Get all API configurations',
  
  // Workflow Handlers
  'execute-workflow': 'Execute a workflow',
  'save-workflow': 'Save a workflow',
  'load-workflow': 'Load a workflow by ID',
  'get-saved-workflows': 'Get all saved workflows',
  'export-workflow': 'Export workflow to file',
  'import-workflow': 'Import workflow from file',
  'get-queue-status': 'Get workflow queue status',
  'cancel-workflow': 'Cancel workflow execution',
  'get-node-definitions': 'Get node definitions for workflow editor',
  
  // Model Registry Handlers
  'scan-models': 'Scan for available models',
  'get-all-models': 'Get all registered models',
  'get-models-by-type': 'Get models by type',
  'get-model-by-id': 'Get model by ID',
  'search-models': 'Search models by query',
  'get-model-statistics': 'Get model statistics',
  'update-model': 'Update model metadata',
  'remove-model': 'Remove model from registry',
  'validate-model-compatibility': 'Validate model compatibility with hardware',
  'select-best-backend': 'Select best backend for model',
  'load-model': 'Load a model into memory',
  'unload-model': 'Unload a model from memory',
  
  // Model Management Handlers (Namespaced)
  'model:getAll': 'Get all models (namespaced)',
  'model:getById': 'Get model by ID (namespaced)',
  'model:getByType': 'Get models by type (namespaced)',
  'model:search': 'Search models (namespaced)',
  'model:getStatistics': 'Get model statistics (namespaced)',
  'model:scan': 'Scan for models (namespaced)',
  'model:updateMetadata': 'Update model metadata (namespaced)',
  'model:delete': 'Delete model (namespaced)',
  'model:downloadFromHuggingFace': 'Download from HuggingFace (namespaced)',
  'model:downloadFromCivitAI': 'Download from CivitAI (namespaced)',
  'model:downloadFromURL': 'Download from URL (namespaced)',
  'model:installFromOllama': 'Install from Ollama (namespaced)',
  'model:cancelDownload': 'Cancel download (namespaced)',
  'model:getActiveDownloads': 'Get active downloads (namespaced)',
  'model:searchHuggingFace': 'Search HuggingFace (namespaced)',
  'model:searchCivitAI': 'Search CivitAI (namespaced)',
  'model:benchmark': 'Benchmark model (namespaced)',
  'model:checkCompatibility': 'Check model compatibility (namespaced)',
  'model:selectBestBackend': 'Select best backend (namespaced)',
  
  // Model Downloader Handlers
  'download-from-huggingface': 'Download model from HuggingFace',
  'download-from-civitai': 'Download model from CivitAI',
  'download-from-url': 'Download model from URL',
  'install-from-ollama': 'Install model from Ollama',
  'cancel-download': 'Cancel a download',
  'get-active-downloads': 'Get active downloads',
  'search-huggingface': 'Search HuggingFace models',
  'search-civitai': 'Search CivitAI models',
  'get-trending-huggingface': 'Get trending HuggingFace models',
  'get-popular-civitai': 'Get popular CivitAI models',
  'get-huggingface-model-details': 'Get HuggingFace model details',
  'get-civitai-model-details': 'Get CivitAI model details',
  'download-huggingface-model': 'Download HuggingFace model (alias)',
  
  // Hardware Handlers
  'get-hardware-info': 'Get hardware information',
  'can-run-model': 'Check if hardware can run model',
  'get-system-info': 'Get system information',
  'get-system-resources': 'Get system resources',
  
  // Hardware Handlers (Namespaced)
  'hardware:getInfo': 'Get hardware info (namespaced)',
  'hardware:startMonitoring': 'Start hardware monitoring (namespaced)',
  'hardware:stopMonitoring': 'Stop hardware monitoring (namespaced)',
  
  // Ollama Handlers
  'is-ollama-installed': 'Check if Ollama is installed',
  'get-ollama-models': 'Get installed Ollama models',
  'install-ollama-model': 'Install Ollama model',
  'uninstall-ollama-model': 'Uninstall Ollama model',
  'ollama-inference': 'Run Ollama inference',
  'get-ollama-install-progress': 'Get Ollama installation progress',
  'cancel-ollama-install': 'Cancel Ollama installation',
  
  // Update Handlers
  'update:check': 'Check for updates',
  'update:download': 'Download update',
  'update:install': 'Install update',
  'update:status': 'Get update status',
  'update:start-auto-check': 'Start automatic update checks',
  'update:stop-auto-check': 'Stop automatic update checks',
  'update:skip-version': 'Skip a version',
  'update:create-backup': 'Create backup before update',
  'update:restore-backup': 'Restore from backup',
  'update:cleanup-backups': 'Cleanup old backups',
  
  // Preset Handlers
  'get-presets': 'Get all presets',
  'get-preset': 'Get preset by name',
  'save-preset': 'Save a preset',
  'delete-preset': 'Delete a preset',
  
  // Contextual Help Handlers
  'get-recent-errors': 'Get recent errors',
  'get-installed-models': 'Get installed models',
  'get-saved-workflows': 'Get saved workflows',
  'get-node-definitions': 'Get node definitions',
  'get-local-llm-models': 'Get local LLM models',
  'open-feature': 'Open a feature',
  
  // Navigation Handlers
  'navigate-to-section': 'Navigate to a section',
  'open-url': 'Open external URL',
  
  // App Control Handlers
  'restart-app': 'Restart the application',
  'open-logs': 'Open logs directory',
  
  // LLM Response Handlers
  'generate-llm-response': 'Generate LLM response',
  'generate-api-response': 'Generate API response',
  
  // Feedback Handlers
  'submit-chatbot-feedback': 'Submit chatbot feedback',
  
  // UI Control Handlers
  'open-settings': 'Open settings page with optional tab',
};

/**
 * Handler categories for organization
 */
const HANDLER_CATEGORIES = {
  configuration: [
    'get-config',
    'set-config',
    'get-all-config',
    'reset-config',
    'export-config',
    'import-config',
  ],
  session: [
    'create-session',
    'get-session',
    'get-all-sessions',
    'get-active-session',
    'set-active-session',
    'add-message',
    'update-session-name',
    'delete-session',
    'clear-session',
    'export-session',
    'import-session',
    'get-session-statistics',
    'search-sessions',
  ],
  workflow: [
    'execute-workflow',
    'save-workflow',
    'load-workflow',
    'get-saved-workflows',
    'export-workflow',
    'import-workflow',
    'get-queue-status',
    'cancel-workflow',
    'get-node-definitions',
  ],
  model: [
    'scan-models',
    'get-all-models',
    'get-models-by-type',
    'get-model-by-id',
    'search-models',
    'get-model-statistics',
    'update-model',
    'remove-model',
    'validate-model-compatibility',
    'select-best-backend',
    'load-model',
    'unload-model',
  ],
  download: [
    'download-from-huggingface',
    'download-from-civitai',
    'download-from-url',
    'install-from-ollama',
    'cancel-download',
    'get-active-downloads',
    'search-huggingface',
    'search-civitai',
    'get-trending-huggingface',
    'get-popular-civitai',
    'get-huggingface-model-details',
    'get-civitai-model-details',
  ],
  hardware: [
    'get-hardware-info',
    'can-run-model',
    'get-system-info',
    'get-system-resources',
  ],
  ollama: [
    'is-ollama-installed',
    'get-ollama-models',
    'install-ollama-model',
    'uninstall-ollama-model',
    'ollama-inference',
    'get-ollama-install-progress',
    'cancel-ollama-install',
  ],
  update: [
    'update:check',
    'update:download',
    'update:install',
    'update:status',
    'update:start-auto-check',
    'update:stop-auto-check',
    'update:skip-version',
    'update:create-backup',
    'update:restore-backup',
    'update:cleanup-backups',
  ],
  preset: [
    'get-presets',
    'get-preset',
    'save-preset',
    'delete-preset',
  ],
  help: [
    'get-recent-errors',
    'get-installed-models',
    'get-saved-workflows',
    'get-node-definitions',
    'get-local-llm-models',
    'open-feature',
    'generate-llm-response',
    'generate-api-response',
    'submit-chatbot-feedback',
  ],
  navigation: [
    'navigate-to-section',
    'open-url',
    'restart-app',
    'open-logs',
  ],
};

/**
 * Validate that a handler is registered
 * @param {string} channel - The IPC channel name
 * @returns {boolean} - Whether the handler is registered
 */
function isHandlerRegistered(channel) {
  return channel in REGISTERED_HANDLERS;
}

/**
 * Get handler description
 * @param {string} channel - The IPC channel name
 * @returns {string|null} - Handler description or null if not found
 */
function getHandlerDescription(channel) {
  return REGISTERED_HANDLERS[channel] || null;
}

/**
 * Get all handlers in a category
 * @param {string} category - The category name
 * @returns {string[]} - Array of handler channel names
 */
function getHandlersByCategory(category) {
  return HANDLER_CATEGORIES[category] || [];
}

/**
 * Get all registered handler names
 * @returns {string[]} - Array of all handler channel names
 */
function getAllHandlers() {
  return Object.keys(REGISTERED_HANDLERS);
}

/**
 * Get all categories
 * @returns {string[]} - Array of category names
 */
function getAllCategories() {
  return Object.keys(HANDLER_CATEGORIES);
}

module.exports = {
  REGISTERED_HANDLERS,
  HANDLER_CATEGORIES,
  isHandlerRegistered,
  getHandlerDescription,
  getHandlersByCategory,
  getAllHandlers,
  getAllCategories,
};

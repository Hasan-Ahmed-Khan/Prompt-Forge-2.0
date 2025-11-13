/**
 * Error Types and Categories
 * Comprehensive error classification system for PromptForge
 */

/**
 * Base Error Class
 */
class PromptForgeError extends Error {
  constructor(message, code, category, details = {}) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.category = category;
    this.details = details;
    this.timestamp = Date.now();
    this.recoverable = true;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      category: this.category,
      details: this.details,
      timestamp: this.timestamp,
      recoverable: this.recoverable,
      stack: this.stack,
    };
  }
}

/**
 * Resource Errors
 */
class ResourceError extends PromptForgeError {
  constructor(message, resourceType, required, available, details = {}) {
    super(message, `RESOURCE_${resourceType.toUpperCase()}`, 'resource', {
      ...details,
      resourceType,
      required,
      available,
      deficit: required - available,
    });
    this.resourceType = resourceType;
    this.required = required;
    this.available = available;
  }
}

class GPUMemoryError extends ResourceError {
  constructor(required, available, details = {}) {
    super(
      `Insufficient GPU memory: ${required}GB required, ${available}GB available`,
      'gpu',
      required,
      available,
      details
    );
  }
}

class SystemMemoryError extends ResourceError {
  constructor(required, available, details = {}) {
    super(
      `Insufficient system memory: ${required}GB required, ${available}GB available`,
      'memory',
      required,
      available,
      details
    );
  }
}

class DiskSpaceError extends ResourceError {
  constructor(required, available, details = {}) {
    super(
      `Insufficient disk space: ${required}GB required, ${available}GB available`,
      'disk',
      required,
      available,
      details
    );
  }
}

/**
 * Model Errors
 */
class ModelError extends PromptForgeError {
  constructor(message, errorType, modelPath, details = {}) {
    super(message, `MODEL_${errorType.toUpperCase()}`, 'model', {
      ...details,
      modelPath,
      errorType,
    });
    this.errorType = errorType;
    this.modelPath = modelPath;
  }
}

class ModelNotFoundError extends ModelError {
  constructor(modelPath, details = {}) {
    super(
      `Model not found: ${modelPath}`,
      'not_found',
      modelPath,
      details
    );
  }
}

class ModelCorruptedError extends ModelError {
  constructor(modelPath, details = {}) {
    super(
      `Model file is corrupted or invalid: ${modelPath}`,
      'corrupted',
      modelPath,
      details
    );
  }
}

class ModelIncompatibleError extends ModelError {
  constructor(modelPath, reason, details = {}) {
    super(
      `Model is incompatible: ${modelPath}. Reason: ${reason}`,
      'incompatible',
      modelPath,
      { ...details, reason }
    );
  }
}

class ModelLoadingError extends ModelError {
  constructor(modelPath, reason, details = {}) {
    super(
      `Failed to load model: ${modelPath}. Reason: ${reason}`,
      'loading_failed',
      modelPath,
      { ...details, reason }
    );
  }
}

/**
 * Workflow Errors
 */
class WorkflowError extends PromptForgeError {
  constructor(message, nodeId, nodeType, stage, details = {}) {
    super(message, `WORKFLOW_${stage.toUpperCase()}`, 'workflow', {
      ...details,
      nodeId,
      nodeType,
      stage,
    });
    this.nodeId = nodeId;
    this.nodeType = nodeType;
    this.stage = stage;
  }
}

class WorkflowValidationError extends WorkflowError {
  constructor(message, nodeId, nodeType, details = {}) {
    super(message, nodeId, nodeType, 'validation', details);
  }
}

class WorkflowExecutionError extends WorkflowError {
  constructor(message, nodeId, nodeType, details = {}) {
    super(message, nodeId, nodeType, 'execution', details);
  }
}

class WorkflowOutputError extends WorkflowError {
  constructor(message, nodeId, nodeType, details = {}) {
    super(message, nodeId, nodeType, 'output', details);
  }
}

/**
 * Network Errors
 */
class NetworkError extends PromptForgeError {
  constructor(message, url, statusCode, details = {}) {
    super(message, `NETWORK_${statusCode || 'UNKNOWN'}`, 'network', {
      ...details,
      url,
      statusCode,
    });
    this.url = url;
    this.statusCode = statusCode;
  }
}

class APIError extends NetworkError {
  constructor(message, provider, statusCode, details = {}) {
    super(message, provider, statusCode, { ...details, provider });
    this.provider = provider;
  }
}

class DownloadError extends NetworkError {
  constructor(message, url, details = {}) {
    super(message, url, null, details);
  }
}

/**
 * Python Bridge Errors
 */
class PythonBridgeError extends PromptForgeError {
  constructor(message, operation, details = {}) {
    super(message, `PYTHON_${operation.toUpperCase()}`, 'python', {
      ...details,
      operation,
    });
    this.operation = operation;
  }
}

/**
 * Configuration Errors
 */
class ConfigurationError extends PromptForgeError {
  constructor(message, configKey, details = {}) {
    super(message, 'CONFIG_INVALID', 'configuration', {
      ...details,
      configKey,
    });
    this.configKey = configKey;
  }
}

/**
 * Cloud GPU Errors
 */
class CloudGPUError extends PromptForgeError {
  constructor(message, provider, operation, details = {}) {
    super(message, `CLOUD_${operation.toUpperCase()}`, 'cloud', {
      ...details,
      provider,
      operation,
    });
    this.provider = provider;
    this.operation = operation;
  }
}

module.exports = {
  PromptForgeError,
  ResourceError,
  GPUMemoryError,
  SystemMemoryError,
  DiskSpaceError,
  ModelError,
  ModelNotFoundError,
  ModelCorruptedError,
  ModelIncompatibleError,
  ModelLoadingError,
  WorkflowError,
  WorkflowValidationError,
  WorkflowExecutionError,
  WorkflowOutputError,
  NetworkError,
  APIError,
  DownloadError,
  PythonBridgeError,
  ConfigurationError,
  CloudGPUError,
};
